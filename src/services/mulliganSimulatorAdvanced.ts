import { isLibraryCard } from './deckCardAggregation'
import type { LandMetadata } from '../types/lands'
import { parsePhysicalCost } from './castability/parsePhysicalCost'
/**
 * Mulligan Simulator — London Mulligan (official since 2019)
 *
 * Single source of truth for all mulligan simulation logic:
 * - London Mulligan: draw 7, keep best k, bottom rest
 * - Archetype-specific scoring (Aggro, Midrange, Control, Combo)
 * - Monte Carlo + Dynamic Programming (Bellman equation)
 * - Score breakdown, sample hands, turn-by-turn plans
 */

import type { DeckCard } from './deckAnalyzer'
import { mulliganStoppingValues, freeMulliganValue } from './mulliganStopping'

// =============================================================================
// SHARED TYPES
// =============================================================================

export interface SimulatedCard {
  name: string
  cmc: number
  isLand: boolean
  manaCost: {
    colorless: number
    symbols: Record<string, number>
    hybrid?: number[]
    unsupported?: boolean
  }
  quantity: number
  /** Colors this land can produce (e.g. ['U', 'R'] for Steam Vents) */
  producedMana?: string[]
  /** True if this land always enters tapped (e.g. Wind-Scarred Crag) */
  etbTapped?: boolean
  landMetadata?: LandMetadata
}

export interface SimulatedHand {
  cards: SimulatedCard[]
  lands: SimulatedCard[]
  spells: SimulatedCard[]
  landCount: number
  totalCMC: number
}

// =============================================================================
// DECK PREPARATION
// =============================================================================

/**
 * Ensure the payload is structured-clone safe for Worker postMessage.
 *
 * Since v2.7.6, `DeckCard.etbTapped` is a boolean (not a function). This still
 * JSON-round-trips to drop any accidental non-cloneable fields on cards.
 *
 * @see AGENT_PLAN P0-1 — DataCloneError `()=>!0 could not be cloned`
 */
export function toCloneableDeckCards(cards: DeckCard[]): DeckCard[] {
  return JSON.parse(JSON.stringify(cards)) as DeckCard[]
}

// =============================================================================
// SEEDED RNG (stable Monte Carlo for tests)
// =============================================================================

/** 0–1 uniform RNG. */
export type RngFn = () => number

import { createSeededRng } from './seededRng'
import { msg, msgf } from '../i18n/message'
export { createSeededRng }

export interface AnalyzeArchetypeOptions {
  /** When set, Monte Carlo shuffles use a deterministic PRNG (tests / repro). */
  seed?: number
  /** Explicit multiplayer rules: first mulligan free and draw on turn one. */
  multiplayer?: boolean
}

/**
 * Convert DeckCards to SimulatedCards for the simulation
 */
export function prepareDeckForSimulation(cards: DeckCard[]): SimulatedCard[] {
  const simulatedDeck: SimulatedCard[] = []

  for (const card of cards) {
    if (card.isSideboard || card.isCommander) continue
    for (let i = 0; i < card.quantity; i++) {
      let parsedManaCost: SimulatedCard['manaCost']

      if (typeof card.manaCost === 'string') {
        parsedManaCost = parseManaCostString(card.manaCost)
      } else if (card.manaCost && typeof card.manaCost === 'object') {
        parsedManaCost = card.manaCost as { colorless: number; symbols: Record<string, number> }
      } else {
        parsedManaCost = { colorless: 0, symbols: {} }
      }

      // Prefer landMetadata; fall back to clone-safe DeckCard.etbTapped boolean
      let etbTapped: boolean | undefined
      if (card.isLand) {
        if (card.landMetadata?.etbBehavior) {
          etbTapped = card.landMetadata.etbBehavior.type === 'always_tapped'
        } else if (typeof card.etbTapped === 'boolean') {
          etbTapped = card.etbTapped
        }
      }

      simulatedDeck.push({
        name: card.name,
        cmc:
          !card.isLand && typeof card.manaCost === 'string' && !parsedManaCost.unsupported
            ? parsePhysicalCost(card.manaCost).mv
            : card.cmc,
        isLand: card.isLand,
        manaCost: parsedManaCost,
        quantity: 1,
        producedMana: card.isLand ? card.producedMana : undefined,
        etbTapped,
        landMetadata: card.landMetadata,
      })
    }
  }

  return simulatedDeck
}

function parseManaCostString(cost: string): SimulatedCard['manaCost'] {
  const parsed = parsePhysicalCost(cost)
  return {
    colorless: parsed.generic,
    symbols: parsed.pips as Record<string, number>,
    hybrid: parsed.hybrid,
    unsupported: parsed.unsupportedSymbols,
  }
}

/**
 * London Mulligan: choose which cards to put on the bottom of the library.
 * Returns { kept, bottomed } — bottomed cards go to bottom of library in order.
 */
export function chooseBottom(
  hand: SimulatedCard[],
  bottomCount: number
): { kept: SimulatedCard[]; bottomed: SimulatedCard[] } {
  if (bottomCount <= 0) return { kept: [...hand], bottomed: [] }
  if (bottomCount >= hand.length) return { kept: [], bottomed: [...hand] }

  const targetKeep = hand.length - bottomCount
  const landCount = hand.filter((c) => c.isLand).length
  const idealLands = Math.round(targetKeep * 0.4)

  const scored = hand.map((card) => {
    let score = 0
    if (card.isLand) {
      if (landCount <= idealLands) score = 80
      else score = landCount > idealLands + 1 ? 20 : 50
    } else {
      if (card.cmc === 1) score = 95
      else if (card.cmc === 2) score = 90
      else if (card.cmc === 3) score = 70
      else if (card.cmc === 4) score = 50
      else score = 25
    }
    return { card, score }
  })

  scored.sort((a, b) => a.score - b.score)
  const bottomed = scored.slice(0, bottomCount).map((s) => s.card)
  const kept = scored.slice(bottomCount).map((s) => s.card)
  return { kept, bottomed }
}

// =============================================================================
// ARCHETYPE TYPES
// =============================================================================

export type Archetype = 'aggro' | 'midrange' | 'control' | 'combo'

export interface ArchetypeConfig {
  name: string
  description: string
  icon: string
  weights: {
    manaEfficiency: number // How important is spending mana each turn
    curvePlayability: number // How important is playing on curve
    colorAccess: number // How important is having right colors
    earlyGame: number // How important is T1-T2 plays
    landCount: number // Ideal land count preferences
  }
  idealLands: {
    min: number
    optimal: number
    max: number
  }
  priorities: string[] // Key priorities for this archetype
}

export interface ScoreBreakdown {
  manaEfficiency: number | null // 0–100 when the opening plan is modeled
  curvePlayability: number // 0-100: How well curve was followed
  colorAccess: number // 0-100: Access to required colors
  earlyGame: number // 0-100: T1-T2 play availability
  landBalance: number // 0-100: Land count appropriateness
  total: number // 0-100: Weighted total
}

export interface SampleHand {
  cards: SimulatedCard[]
  lands: SimulatedCard[]
  spells: SimulatedCard[]
  score: number
  breakdown: ScoreBreakdown
  recommendation: 'SNAP_KEEP' | 'KEEP' | 'MARGINAL' | 'MULLIGAN' | 'SNAP_MULL'
  reasoning: string[]
  turnByTurn: TurnPlan[]
}

export interface TurnPlan {
  turn: number
  landDrop: string | null
  plays: string[]
  manaUsed: number
  manaAvailable: number
}

export interface OpeningHands {
  /** Mean score of random seven-card hands, before any mulligan. */
  average: number
  /** Share of those hands in each descriptive band. */
  bands: Record<ScoreCategory, number>
  /** Share of those hands with exactly 0 to 7 lands. */
  lands: number[]
}

/**
 * `expectedScores`, `thresholds`, `policyValues`, `deckQuality` and `qualityScore`
 * come from a stopping model whose reward does not charge the card lost by a
 * mulligan. It rejects about half of all seven-card hands, so none of them may
 * be shown as advice. They stay available to study and calibrate that model.
 */
export interface AdvancedMulliganResult {
  openingHands: OpeningHands
  archetype: Archetype
  archetypeConfig: ArchetypeConfig
  multiplayer?: boolean
  paidSevenThreshold?: number
  /** Unrounded empirical Bellman values. Preserve the legacy display fields. */
  policyValues?: {
    firstSeven: number
    paidSeven: number
    six: number
    five: number
    four: number
    keepSeven: number
  }
  expectedScores: {
    hand7: number
    hand6: number
    hand5: number
    hand4: number
  }
  thresholds: {
    keep7: number
    keep6: number
    keep5: number
  }
  distributions: {
    hand7: { score: number; frequency: number }[]
    hand6: { score: number; frequency: number }[]
    hand5: { score: number; frequency: number }[]
  }
  sampleHands: {
    excellent: SampleHand[]
    good: SampleHand[]
    marginal: SampleHand[]
    poor: SampleHand[]
  }
  deckQuality: 'excellent' | 'good' | 'average' | 'poor'
  qualityScore: number
  recommendations: string[]
  iterations: number
}

// =============================================================================
// ARCHETYPE CONFIGURATIONS
// =============================================================================

export const ARCHETYPE_CONFIGS: Record<Archetype, ArchetypeConfig> = {
  aggro: {
    name: msg('Aggro'),
    description: msg('Low curve, kill fast — keep hands with early action'),
    icon: '⚡',
    weights: {
      manaEfficiency: 0.2,
      curvePlayability: 0.3,
      colorAccess: 0.15,
      earlyGame: 0.25,
      landCount: 0.1,
    },
    idealLands: { min: 1, optimal: 2, max: 3 },
    priorities: [
      msg('1-drop on T1 is critical'),
      msg('Curve out T1-T2-T3'),
      msg('2-3 lands is ideal, 4+ is flood'),
      msg('Early plays matter more than late power'),
    ],
  },
  midrange: {
    name: msg('Midrange'),
    description: msg('Threats + interaction — balanced 2–4 land openers'),
    icon: '⚖️',
    weights: {
      manaEfficiency: 0.25,
      curvePlayability: 0.25,
      colorAccess: 0.2,
      earlyGame: 0.15,
      landCount: 0.15,
    },
    idealLands: { min: 2, optimal: 3, max: 4 },
    priorities: [
      msg('Smooth curve T2-T3-T4'),
      msg('3-4 lands is ideal'),
      msg('Balance threats and interaction'),
      msg('Keep hands with good mana'),
    ],
  },
  control: {
    name: msg('Control'),
    description: msg('Go long — more lands, interaction, late payoffs'),
    icon: '🛡️',
    weights: {
      manaEfficiency: 0.15,
      curvePlayability: 0.15,
      colorAccess: 0.3,
      earlyGame: 0.1,
      landCount: 0.3,
    },
    idealLands: { min: 3, optimal: 4, max: 5 },
    priorities: [
      msg('Hit land drops every turn'),
      msg('Have answers for early threats'),
      msg('4+ lands is ideal'),
      msg('Color access is critical'),
    ],
  },
  combo: {
    name: msg('Combo'),
    description: msg('Decks looking to assemble specific pieces'),
    icon: '🔮',
    weights: {
      manaEfficiency: 0.15,
      curvePlayability: 0.1,
      colorAccess: 0.25,
      earlyGame: 0.2,
      landCount: 0.3,
    },
    idealLands: { min: 2, optimal: 3, max: 4 },
    priorities: [
      msg('Find combo pieces'),
      msg('Have mana to combo off'),
      msg('Cantrips and draw are premium'),
      msg('Can keep slower hands'),
    ],
  },
}

/**
 * Heuristic deck → mulligan archetype from average CMC of non-lands.
 * Used to pre-select Aggro / Midrange / Control so the Mulligan tab matches
 * the sample deck the user tried (P1-4).
 */
export function suggestArchetypeFromDeck(
  cards: ReadonlyArray<{ isLand?: boolean; cmc?: number; quantity?: number }>
): Archetype {
  let spellQty = 0
  let cmcSum = 0
  for (const c of cards) {
    if (c.isLand) continue
    const q = c.quantity ?? 1
    spellQty += q
    cmcSum += (c.cmc ?? 0) * q
  }
  if (spellQty === 0) return 'midrange'
  const avg = cmcSum / spellQty
  if (avg <= 2.2) return 'aggro'
  if (avg >= 3.4) return 'control'
  return 'midrange'
}

// =============================================================================
// SCORE LEGEND
// =============================================================================

/** Descriptive bands of the hand score. They do not say whether to keep the hand. */
export const SCORE_LEGEND = {
  excellent: {
    min: 85,
    label: msg('Excellent'),
    description: msg('Smooth first turns in this model'),
  },
  good: { min: 70, label: msg('Good'), description: msg('Few wasted turns') },
  marginal: {
    min: 55,
    label: msg('Marginal'),
    description: msg('Playable, depends on the next draws'),
  },
  poor: {
    min: 0,
    label: msg('Poor'),
    description: msg('Too few or too many lands, colors or early plays'),
  },
} as const

export type ScoreCategory = keyof typeof SCORE_LEGEND

export function getScoreCategory(score: number): ScoreCategory {
  if (score >= SCORE_LEGEND.excellent.min) return 'excellent'
  if (score >= SCORE_LEGEND.good.min) return 'good'
  if (score >= SCORE_LEGEND.marginal.min) return 'marginal'
  return 'poor'
}

// =============================================================================
// ADVANCED SCORING
// =============================================================================

function calculateScoreBreakdown(
  hand: SimulatedHand,
  archetype: Archetype,
  deck: SimulatedCard[]
): ScoreBreakdown {
  const config = ARCHETYPE_CONFIGS[archetype]

  // 1. Mana Efficiency (simulated T1-T4)
  const manaEfficiency = calculateManaEfficiency(hand, deck)

  // 2. Curve Playability
  const curvePlayability = calculateCurvePlayability(hand, archetype)

  // 3. Color Access
  const colorAccess = calculateColorAccess(hand)

  // 4. Early Game
  const earlyGame = calculateEarlyGame(hand, archetype)

  // 5. Land Balance
  const landBalance = calculateLandBalance(hand, config)

  // Weighted total
  const total =
    Math.round(
      (manaEfficiency ?? 0) * config.weights.manaEfficiency +
        curvePlayability * config.weights.curvePlayability +
        colorAccess * config.weights.colorAccess +
        earlyGame * config.weights.earlyGame +
        landBalance * config.weights.landCount
    ) /
    ((manaEfficiency === null ? 0 : config.weights.manaEfficiency) +
      config.weights.curvePlayability +
      config.weights.colorAccess +
      config.weights.earlyGame +
      config.weights.landCount)

  return {
    manaEfficiency: manaEfficiency === null ? null : Math.round(manaEfficiency),
    curvePlayability: Math.round(curvePlayability),
    colorAccess: Math.round(colorAccess),
    earlyGame: Math.round(earlyGame),
    landBalance: Math.round(landBalance),
    total: Math.round(total),
  }
}

function calculateManaEfficiency(hand: SimulatedHand, _library: SimulatedCard[]): number | null {
  // A keep decision may use the visible hand, never the sampled future draws.
  // Score the opening hand's T1-T4 plan without additional draws. This is an
  // observable heuristic reward, not an estimate of winning the game.
  const turns = generateTurnPlan(hand, [])
  if (!turns.length) return null
  const available = turns.reduce((sum, turn) => sum + turn.manaAvailable, 0)
  const spent = turns.reduce((sum, turn) => sum + turn.manaUsed, 0)
  return available > 0 ? (100 * spent) / available : 0
}

function calculateCurvePlayability(hand: SimulatedHand, archetype: Archetype): number {
  const cmcCounts = [0, 0, 0, 0, 0] // CMC 1, 2, 3, 4, 5+

  for (const spell of hand.spells) {
    const idx = Math.min(spell.cmc - 1, 4)
    if (idx >= 0) cmcCounts[idx]++
  }

  let score = 0

  if (archetype === 'aggro') {
    // Aggro wants 1s and 2s
    if (cmcCounts[0] >= 1) score += 40 // Has 1-drop
    if (cmcCounts[1] >= 1) score += 30 // Has 2-drop
    if (cmcCounts[0] >= 2) score += 15 // Multiple 1-drops
    if (cmcCounts[2] >= 1) score += 15 // Has 3-drop
  } else if (archetype === 'midrange') {
    // Midrange wants 2s and 3s
    if (cmcCounts[1] >= 1) score += 35 // Has 2-drop
    if (cmcCounts[2] >= 1) score += 35 // Has 3-drop
    if (cmcCounts[3] >= 1) score += 20 // Has 4-drop
    if (cmcCounts[0] >= 1) score += 10 // Has 1-drop
  } else if (archetype === 'control') {
    // Control wants interaction and late game
    if (cmcCounts[1] >= 1) score += 30 // Has 2-drop (removal)
    if (cmcCounts[2] >= 1) score += 25 // Has 3-drop
    if (cmcCounts[3] >= 1) score += 25 // Has 4-drop
    if (hand.spells.length >= 3) score += 20 // Multiple spells
  } else {
    // Combo - flexible
    if (hand.spells.length >= 2) score += 40
    if (cmcCounts[0] >= 1 || cmcCounts[1] >= 1) score += 30 // Early plays
    if (hand.spells.some((s) => s.cmc <= 2)) score += 30
  }

  return Math.min(100, score)
}

function calculateColorAccess(hand: SimulatedHand): number {
  // One physical source may pay only one pip. Use actual mana production,
  // never infer rainbow production from an unrecognized nonbasic name.
  let required = 0
  let covered = 0
  for (const spell of hand.spells) {
    const count =
      Object.values(spell.manaCost.symbols).reduce((a, b) => a + b, 0) +
      (spell.manaCost.hybrid?.length ?? 0)
    required += count
    if (findPayment(hand.lands, { ...spell, cmc: count })) covered += count
  }
  return required > 0 ? (100 * covered) / required : 100
}

function calculateEarlyGame(hand: SimulatedHand, archetype: Archetype): number {
  const has1Drop = hand.spells.some((s) => s.cmc === 1)
  const has2Drop = hand.spells.some((s) => s.cmc === 2)
  const hasEnoughLands = hand.landCount >= 2

  let score = 0

  if (archetype === 'aggro') {
    if (has1Drop && hand.landCount >= 1) score += 50
    if (has2Drop && hand.landCount >= 2) score += 30
    if (has1Drop && has2Drop) score += 20
  } else if (archetype === 'midrange') {
    if (has2Drop && hasEnoughLands) score += 50
    if (has1Drop) score += 20
    if (hand.landCount >= 3) score += 30
  } else if (archetype === 'control') {
    if (hasEnoughLands) score += 40
    if (has2Drop) score += 30 // Early interaction
    if (hand.landCount >= 3) score += 30
  } else {
    // Combo
    if (hasEnoughLands) score += 50
    if (has1Drop || has2Drop) score += 30
    if (hand.spells.length >= 3) score += 20
  }

  return Math.min(100, score)
}

function calculateLandBalance(hand: SimulatedHand, config: ArchetypeConfig): number {
  const { min, optimal, max } = config.idealLands
  const count = hand.landCount

  if (count === optimal) return 100
  if (count >= min && count <= max) {
    // Linear interpolation
    if (count < optimal) {
      return 70 + (30 * (count - min)) / (optimal - min)
    } else {
      return 70 + (30 * (max - count)) / (max - optimal)
    }
  }
  if (count === 0) return 0
  if (count > max) return Math.max(0, 50 - (count - max) * 15)
  return Math.max(0, 50 - (min - count) * 20)
}

// =============================================================================
// SAMPLE HAND GENERATION
// =============================================================================

/**
 * Check if available color pool can pay for a spell's color requirements.
 * colorPool: Record<color, count> of available colored mana
 * spell.manaCost.symbols: Record<color, pips needed>
 */
/** Find a payment using each physical land at most once. Generic costs also tap lands. */
function findPayment(sources: SimulatedCard[], spell: SimulatedCard): number[] | null {
  if (spell.manaCost.unsupported) return null
  const pips: number[] = Object.entries(spell.manaCost.symbols)
    .flatMap(([color, count]) => Array(count).fill(1 << 'WUBRGC'.indexOf(color)))
    .concat(spell.manaCost.hybrid ?? [])
  const manaNeeded = Math.max(spell.cmc, pips.length)
  if (sources.length < manaNeeded) return null
  const used = new Set<number>()
  function assign(i: number): number[] | null {
    if (i === pips.length) {
      const payment = [...used]
      // Spend the least flexible sources on generic mana first.
      const remaining = sources
        .map((s, index) => ({ s, index }))
        .filter(({ index }) => !used.has(index))
        .sort((a, b) => (a.s.producedMana?.length ?? 0) - (b.s.producedMana?.length ?? 0))
      for (const { index } of remaining) {
        if (payment.length >= manaNeeded) break
        payment.push(index)
      }
      return payment
    }
    for (let j = 0; j < sources.length; j++) {
      if (
        used.has(j) ||
        !sources[j].producedMana?.some(
          (c) => 'WUBRGC'.includes(c) && pips[i] & (1 << 'WUBRGC'.indexOf(c))
        )
      )
        continue
      used.add(j)
      const payment = assign(i + 1)
      if (payment) return payment
      used.delete(j)
    }
    return null
  }
  return assign(0)
}

/**
 * Choose which land to play this turn. Strategy:
 * - Prefer untapped lands (give mana immediately)
 * - Among untapped, prefer the one that enables the most spells in hand
 * - If only tapped lands remain, play one (it'll give mana next turn)
 */
function chooseLandDrop(
  landsInHand: SimulatedCard[],
  spellsInHand: SimulatedCard[],
  currentColorPool: Record<string, number>
): { land: SimulatedCard; index: number } | null {
  if (landsInHand.length === 0) return null

  // Separate untapped vs tapped
  const untapped: number[] = []
  const tapped: number[] = []
  for (let i = 0; i < landsInHand.length; i++) {
    if (landsInHand[i].etbTapped) tapped.push(i)
    else untapped.push(i)
  }

  // Prefer untapped. Score each by how many new spell colors it enables.
  const candidates = untapped.length > 0 ? untapped : tapped

  let bestIdx = candidates[0]
  let bestScore = -1

  for (const idx of candidates) {
    const land = landsInHand[idx]
    const colors = land.producedMana ?? []
    // Score = number of spells in hand whose unmet color needs this land helps
    let score = 0
    for (const spell of spellsInHand) {
      for (const [color, needed] of Object.entries(spell.manaCost.symbols)) {
        if ((currentColorPool[color] ?? 0) < needed && colors.includes(color)) {
          score++
        }
      }
    }
    if (score > bestScore) {
      bestScore = score
      bestIdx = idx
    }
  }

  return { land: landsInHand[bestIdx], index: bestIdx }
}

function generateTurnPlan(
  hand: SimulatedHand,
  library: SimulatedCard[],
  drawOnTurnOne = false
): TurnPlan[] {
  // An illustrative plan must not spend a fetchland as a direct mana source
  // or invent life/restriction payments. Decline histories outside this model.
  if (
    [...hand.cards, ...library.slice(0, drawOnTurnOne ? 4 : 3)].some((c) => {
      const m = c.landMetadata
      return (
        c.isLand &&
        m &&
        (m.isFetch ||
          m.isMDFC ||
          m.producesAnyForCreaturesOnly ||
          (m.producesAmount ?? 1) !== 1 ||
          (m.category &&
            !['basic', 'dual', 'triome', 'fast', 'slow', 'check', 'battle'].includes(m.category)))
      )
    })
  )
    return []
  const plans: TurnPlan[] = []
  const landsInHand = [...hand.lands]
  const spellsInHand = [...hand.spells]

  // Track lands in play with their colors and tapped state
  const landsInPlayUntapped: SimulatedCard[] = [] // available this turn
  const landsInPlayTapped: SimulatedCard[] = [] // will untap next turn

  let deckIndex = 0
  const remainingDeck = library

  for (let turn = 1; turn <= 4; turn++) {
    // Untap step: all previously tapped lands become available
    landsInPlayUntapped.push(...landsInPlayTapped.splice(0))

    // Draw (except T1)
    if ((turn > 1 || drawOnTurnOne) && deckIndex < remainingDeck.length) {
      const drawn = remainingDeck[deckIndex++]
      if (drawn.isLand) landsInHand.push(drawn)
      else spellsInHand.push(drawn)
    }

    // Build current color pool from untapped lands
    const colorPool: Record<string, number> = {}
    for (const land of landsInPlayUntapped) {
      const colors = land.producedMana ?? []
      for (const c of colors) {
        colorPool[c] = (colorPool[c] ?? 0) + 1
      }
    }

    // Land drop — choose best land
    let landDrop: string | null = null
    const landChoice = chooseLandDrop(landsInHand, spellsInHand, colorPool)
    if (landChoice) {
      const land = landChoice.land
      landDrop = land.name
      landsInHand.splice(landChoice.index, 1)

      const condition = land.landMetadata?.etbBehavior.condition
      let tapped = !!land.etbTapped
      const previous = [...landsInPlayUntapped, ...landsInPlayTapped]
      if (land.landMetadata?.etbBehavior.type === 'conditional') {
        switch (condition?.type) {
          case 'control_lands_max':
            tapped = previous.length > condition.threshold!
            break
          case 'control_lands_min':
            tapped = previous.length < condition.threshold!
            break
          case 'control_basics_min':
            tapped =
              previous.filter((l) => l.landMetadata?.category === 'basic').length <
              condition.threshold!
            break
          case 'control_basic':
            tapped = !previous.some((l) =>
              l.landMetadata?.basicLandTypes?.some((t) => condition.basicTypes?.includes(t))
            )
            break
          default:
            return []
        }
      }
      if (tapped) {
        // Enters tapped — won't provide mana this turn
        landsInPlayTapped.push(land)
      } else {
        // Enters untapped — add to available pool immediately
        landsInPlayUntapped.push(land)
        const colors = land.producedMana ?? []
        for (const c of colors) {
          colorPool[c] = (colorPool[c] ?? 0) + 1
        }
      }
    }

    const usableLands = landsInPlayUntapped.filter((l) => (l.producedMana?.length ?? 0) > 0)
    const manaAvailable = usableLands.length

    // Cast spells — prefer curve-out (highest CMC that fits) over greedy packing
    const plays: string[] = []
    let manaLeft = manaAvailable
    let availableSources = [...usableLands]

    // Sort descending by CMC: prefer playing the biggest spell that fits on curve
    spellsInHand.sort((a, b) => b.cmc - a.cmc)

    const toRemove: number[] = []
    for (let i = 0; i < spellsInHand.length; i++) {
      const spell = spellsInHand[i]
      if (spell.cmc > manaLeft) continue
      const payment = findPayment(availableSources, spell)
      if (!payment) continue
      availableSources = availableSources.filter((_, index) => !payment.includes(index))

      manaLeft -= spell.cmc
      plays.push(spell.name)
      toRemove.push(i)

      // Consume colored mana from pool for this spell
      for (const [color, needed] of Object.entries(spell.manaCost.symbols)) {
        colorPool[color] = (colorPool[color] ?? 0) - needed
      }
    }

    // After playing biggest spell, try to fill remaining mana with smaller spells (ascending)
    if (manaLeft > 0) {
      const remaining = spellsInHand
        .map((s, i) => ({ s, i }))
        .filter(({ i }) => !toRemove.includes(i))
        .sort((a, b) => a.s.cmc - b.s.cmc)

      for (const { s: spell, i } of remaining) {
        if (spell.cmc > manaLeft) continue
        const payment = findPayment(availableSources, spell)
        if (!payment) continue
        availableSources = availableSources.filter((_, index) => !payment.includes(index))

        manaLeft -= spell.cmc
        plays.push(spell.name)
        toRemove.push(i)

        for (const [color, needed] of Object.entries(spell.manaCost.symbols)) {
          colorPool[color] = (colorPool[color] ?? 0) - needed
        }
      }
    }

    // Remove played spells (reverse order to keep indices valid)
    toRemove.sort((a, b) => b - a)
    for (const i of toRemove) {
      spellsInHand.splice(i, 1)
    }

    plans.push({
      turn,
      landDrop,
      plays,
      manaUsed: manaAvailable - manaLeft,
      manaAvailable,
    })
  }

  return plans
}

// Exported for testing
export { generateTurnPlan as _generateTurnPlanForTest }

function generateReasoningForHand(
  hand: SimulatedHand,
  breakdown: ScoreBreakdown,
  archetype: Archetype
): string[] {
  const reasons: string[] = []
  const config = ARCHETYPE_CONFIGS[archetype]

  // Land assessment
  if (hand.landCount === config.idealLands.optimal) {
    reasons.push(
      msgf('✅ Perfect land count ({landCount}) for {archetype}', {
        landCount: hand.landCount,
        archetype: config.name,
      })
    )
  } else if (hand.landCount < config.idealLands.min) {
    reasons.push(
      msgf('❌ Too few lands ({landCount}) - risk of mana screw', { landCount: hand.landCount })
    )
  } else if (hand.landCount > config.idealLands.max) {
    reasons.push(
      msgf('⚠️ High land count ({landCount}) - risk of flooding', { landCount: hand.landCount })
    )
  } else {
    reasons.push(msgf('👍 Acceptable land count ({landCount})', { landCount: hand.landCount }))
  }

  // Early game
  const has1Drop = hand.spells.some((s) => s.cmc === 1)
  const has2Drop = hand.spells.some((s) => s.cmc === 2)

  if (archetype === 'aggro') {
    if (has1Drop) reasons.push(msg('✅ Has T1 play - critical for aggro'))
    else reasons.push(msg('❌ No 1-drop - slow start for aggro'))
  }

  if (has2Drop) reasons.push(msg('✅ Has T2 play'))
  else if (archetype !== 'control') reasons.push(msg('⚠️ No 2-drop'))

  // Breakdown insights
  if (breakdown.manaEfficiency === null) {
    reasons.push(msg('Mana efficiency unavailable: the score uses the remaining criteria.'))
  } else if (breakdown.manaEfficiency >= 80) {
    reasons.push(msg('✅ Excellent mana efficiency'))
  } else if (breakdown.manaEfficiency < 50) {
    reasons.push(msg('❌ Poor mana efficiency - wasted mana early'))
  }

  if (breakdown.colorAccess >= 90) {
    reasons.push(msg('✅ Good color access'))
  } else if (breakdown.colorAccess < 70) {
    reasons.push(msg('⚠️ Color access concerns'))
  }

  return reasons
}

function createSampleHand(
  library: SimulatedCard[],
  hand: SimulatedHand,
  archetype: Archetype,
  threshold: number,
  drawOnTurnOne = false
): SampleHand {
  // Retain this sample's actual shuffle for the illustrative turn plan.
  const breakdown = calculateScoreBreakdown(hand, archetype, library)
  const turnByTurn = generateTurnPlan(hand, library, drawOnTurnOne)
  const reasoning = generateReasoningForHand(hand, breakdown, archetype)
  if (!turnByTurn.length)
    reasoning.unshift(
      msg(
        'Turn plan unavailable: this history contains mana mechanics outside the illustrative model.'
      )
    )

  let recommendation: SampleHand['recommendation']
  if (breakdown.total >= 90) recommendation = 'SNAP_KEEP'
  else if (breakdown.total >= threshold + 10) recommendation = 'KEEP'
  else if (breakdown.total >= threshold - 5) recommendation = 'MARGINAL'
  else if (breakdown.total >= threshold - 20) recommendation = 'MULLIGAN'
  else recommendation = 'SNAP_MULL'

  return {
    cards: hand.cards,
    lands: hand.lands,
    spells: hand.spells,
    score: breakdown.total,
    breakdown,
    recommendation,
    reasoning,
    turnByTurn,
  }
}

// =============================================================================
// LONDON MULLIGAN: FULL SEQUENTIAL SIMULATION
// =============================================================================

/**
 * Simulate a single game with full London Mulligan sequence.
 *
 * London Mulligan (official since 2019):
 * 1. Shuffle, draw 7 → evaluate → keep or mulligan?
 * 2. If mull: shuffle ALL 7 back into deck, re-shuffle, draw 7 again
 * 3. Select best 6 from 7, put 1 on bottom of library → evaluate → keep or mull?
 * 4. Repeat: draw 7, select best 5, bottom 2 → ...
 * 5. At 4 cards: forced keep (draw 7, select best 4, bottom 3)
 */
export function simulateSingleGameAdvanced(
  deck: SimulatedCard[],
  archetype: Archetype,
  thresholds: { keep7: number; keep6: number; keep5: number }
): { score: number; handSize: number; mulliganCount: number; breakdown: ScoreBreakdown } {
  const thresholdMap: Record<number, number> = {
    7: thresholds.keep7,
    6: thresholds.keep6,
    5: thresholds.keep5,
    4: 0,
  }

  for (let handSize = 7; handSize >= 4; handSize--) {
    // London: re-shuffle entire deck for each mulligan attempt
    const shuffled = shuffleDeck(deck)
    const fullHand = drawHand(shuffled, 7)
    const hand = selectBestSubset(fullHand, handSize, archetype)

    // Bottomed cards go to bottom of library
    const keptSet = new Set(hand.cards)
    const bottomedCards = fullHand.cards.filter((c) => !keptSet.has(c))
    const undrawnCards = shuffled.slice(7)
    const library = [...undrawnCards, ...bottomedCards]

    const breakdown = calculateScoreBreakdown(hand, archetype, library)

    if (breakdown.total >= thresholdMap[handSize] || handSize === 4) {
      return {
        score: breakdown.total,
        handSize,
        mulliganCount: 7 - handSize,
        breakdown,
      }
    }
  }

  return {
    score: 0,
    handSize: 4,
    mulliganCount: 3,
    breakdown: {
      manaEfficiency: 0,
      curvePlayability: 0,
      colorAccess: 0,
      earlyGame: 0,
      landBalance: 0,
      total: 0,
    },
  }
}

// =============================================================================
// MAIN ADVANCED ANALYSIS
// =============================================================================

/** Fisher–Yates shuffle. Pass `rng` for deterministic tests (default Math.random). */
function shuffleDeck(deck: SimulatedCard[], rng: RngFn = Math.random): SimulatedCard[] {
  const shuffled = [...deck]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

function drawHand(deck: SimulatedCard[], size: number = 7): SimulatedHand {
  const cards = deck.slice(0, size)
  const lands = cards.filter((c) => c.isLand)
  const spells = cards.filter((c) => !c.isLand)

  return {
    cards,
    lands,
    spells,
    landCount: lands.length,
    totalCMC: spells.reduce((sum, c) => sum + c.cmc, 0),
  }
}

function selectBestSubset(
  hand: SimulatedHand,
  targetSize: number,
  archetype: Archetype
): SimulatedHand {
  if (hand.cards.length <= targetSize) return hand

  const config = ARCHETYPE_CONFIGS[archetype]
  const cards = [...hand.cards]

  // Score each card for this archetype
  const scoredCards = cards.map((card) => {
    let priority = 0

    if (card.isLand) {
      const currentLands = cards.filter((c) => c.isLand).length
      if (currentLands <= config.idealLands.max) priority = 70
      else priority = 20
    } else {
      // Archetype-specific spell priorities
      if (archetype === 'aggro') {
        if (card.cmc === 1) priority = 100
        else if (card.cmc === 2) priority = 85
        else if (card.cmc === 3) priority = 60
        else priority = 30
      } else if (archetype === 'midrange') {
        if (card.cmc === 2) priority = 90
        else if (card.cmc === 3) priority = 95
        else if (card.cmc === 4) priority = 80
        else if (card.cmc === 1) priority = 70
        else priority = 40
      } else if (archetype === 'control') {
        if (card.cmc === 2)
          priority = 85 // Interaction
        else if (card.cmc === 3) priority = 80
        else if (card.cmc === 4) priority = 85
        else if (card.cmc >= 5) priority = 70
        else priority = 60
      } else {
        // Combo - value low CMC
        if (card.cmc <= 2) priority = 90
        else if (card.cmc <= 3) priority = 75
        else priority = 50
      }
    }

    return { card, priority }
  })

  scoredCards.sort((a, b) => b.priority - a.priority)

  // Ensure good land/spell balance
  const selected: SimulatedCard[] = []
  let landCount = 0
  const targetLands = config.idealLands.optimal

  // First pass: ensure lands
  for (const { card } of scoredCards) {
    if (card.isLand && landCount < targetLands && selected.length < targetSize) {
      selected.push(card)
      landCount++
    }
  }

  // Fill remaining
  for (const { card } of scoredCards) {
    if (selected.length >= targetSize) break
    if (!selected.includes(card)) {
      selected.push(card)
      if (card.isLand) landCount++
    }
  }

  const lands = selected.filter((c) => c.isLand)
  const spells = selected.filter((c) => !c.isLand)

  return {
    cards: selected,
    lands,
    spells,
    landCount: lands.length,
    totalCMC: spells.reduce((sum, c) => sum + c.cmc, 0),
  }
}

export function analyzeWithArchetype(
  cards: DeckCard[],
  archetype: Archetype,
  iterations: number = 5000,
  options?: AnalyzeArchetypeOptions
): AdvancedMulliganResult {
  if (!Number.isSafeInteger(iterations) || iterations <= 0) {
    throw new RangeError(msg('iterations must be a positive integer'))
  }
  const libraryCards = cards.filter(isLibraryCard)
  if (libraryCards.some((c) => c.resolved === false))
    throw new Error(msg('Mulligan analysis requires resolved card data'))
  if (libraryCards.some((c) => !Number.isSafeInteger(c.quantity) || c.quantity < 0))
    throw new RangeError(msg('Card quantities must be nonnegative integers'))
  const deck = prepareDeckForSimulation(cards)

  if (deck.length < 40) {
    throw new Error(msg('Deck must have at least 40 cards'))
  }

  const config = ARCHETYPE_CONFIGS[archetype]
  const rng: RngFn =
    options?.seed !== undefined && Number.isFinite(options.seed)
      ? createSeededRng(options.seed)
      : Math.random

  // Run simulations for each hand size
  const results: Record<number, { scores: number[]; distribution: number[] }> = {}
  const sampleHandsCollected: { hand: SimulatedHand; score: number; library: SimulatedCard[] }[] =
    []

  const openingLands = new Array(8).fill(0)
  const openingBands: OpeningHands['bands'] = { excellent: 0, good: 0, marginal: 0, poor: 0 }
  for (const handSize of [4, 5, 6, 7]) {
    const scores: number[] = []
    const distribution = new Array(11).fill(0)

    for (let i = 0; i < iterations; i++) {
      const shuffled = shuffleDeck(deck, rng)
      const fullHand = drawHand(shuffled, 7)
      const hand = selectBestSubset(fullHand, handSize, archetype)

      // London Mulligan: bottomed cards go to bottom of library
      const keptSet = new Set(hand.cards)
      const bottomedCards = fullHand.cards.filter((c) => !keptSet.has(c))
      const undrawnCards = shuffled.slice(7)
      const libraryWithBottomed = [...undrawnCards, ...bottomedCards]

      const breakdown = calculateScoreBreakdown(hand, archetype, libraryWithBottomed)
      scores.push(breakdown.total)

      const bucket = Math.min(10, Math.floor(breakdown.total / 10))
      distribution[bucket]++

      if (handSize === 7) {
        openingLands[fullHand.landCount] += 1 / iterations
        openingBands[getScoreCategory(breakdown.total)] += 1 / iterations
      }

      // Collect sample hands (only for 7-card)
      if (handSize === 7 && sampleHandsCollected.length < 100) {
        sampleHandsCollected.push({ hand, score: breakdown.total, library: libraryWithBottomed })
      }
    }

    // Normalize distribution
    for (let i = 0; i < distribution.length; i++) {
      distribution[i] = distribution[i] / iterations
    }

    results[handSize] = { scores, distribution }
  }

  // Sampling approximates the reward law; backward induction itself is exact
  // for that empirical law and the selected heuristic bottoming policy.
  const {
    4: ev4,
    5: ev5,
    6: ev6,
    7: ev7,
  } = mulliganStoppingValues({
    4: results[4].scores,
    5: results[5].scores,
    6: results[6].scores,
    7: results[7].scores,
  })

  const initialEv7 = options?.multiplayer ? freeMulliganValue(results[7].scores, ev7) : ev7
  const initialThreshold = options?.multiplayer ? ev7 : ev6

  // Categorize sample hands
  const sampleHands = {
    excellent: [] as SampleHand[],
    good: [] as SampleHand[],
    marginal: [] as SampleHand[],
    poor: [] as SampleHand[],
  }

  // Sort and pick diverse samples
  sampleHandsCollected.sort((a, b) => b.score - a.score)

  for (const { hand, score, library } of sampleHandsCollected) {
    const sample = createSampleHand(
      library,
      hand,
      archetype,
      initialThreshold,
      options?.multiplayer
    )

    if (score >= 85 && sampleHands.excellent.length < 3) {
      sampleHands.excellent.push(sample)
    } else if (score >= 70 && score < 85 && sampleHands.good.length < 3) {
      sampleHands.good.push(sample)
    } else if (score >= 55 && score < 70 && sampleHands.marginal.length < 3) {
      sampleHands.marginal.push(sample)
    } else if (score < 55 && sampleHands.poor.length < 3) {
      sampleHands.poor.push(sample)
    }
  }

  // Use the displayed value for both the quality band and its guidance.
  const qualityScore = Math.round(initialEv7)
  let deckQuality: AdvancedMulliganResult['deckQuality']
  if (qualityScore >= 80) deckQuality = 'excellent'
  else if (qualityScore >= 65) deckQuality = 'good'
  else if (qualityScore >= 50) deckQuality = 'average'
  else deckQuality = 'poor'

  // Generate recommendations
  const recommendations: string[] = []

  if (qualityScore >= 80) {
    recommendations.push(
      msgf('✅ Excellent expected opening score for the {archetype} heuristic', {
        archetype: config.name,
      })
    )
  } else if (qualityScore >= 65) {
    recommendations.push(
      msgf('👍 Good {archetype} consistency - be selective with marginal hands', {
        archetype: config.name,
      })
    )
  } else {
    recommendations.push(
      msgf('⚠️ Consider tuning your manabase for {archetype} strategy', { archetype: config.name })
    )
  }

  // Archetype-specific advice
  recommendations.push(...config.priorities.slice(0, 2))

  // Bellman gain: how much the option to mulligan improves EV over raw 7-card average
  const rawEv7 = results[7].scores.reduce((a, b) => a + b, 0) / iterations
  const mulliganValue = initialEv7 - rawEv7
  if (mulliganValue > 2) {
    recommendations.push(
      msgf('📊 The selected mulligan policy gains ~{v} points on average', {
        v: Math.round(mulliganValue),
      })
    )
  }

  return {
    openingHands: { average: rawEv7, bands: openingBands, lands: openingLands },
    archetype,
    archetypeConfig: config,
    multiplayer: options?.multiplayer ?? false,
    policyValues: {
      firstSeven: initialEv7,
      paidSeven: ev7,
      six: ev6,
      five: ev5,
      four: ev4,
      keepSeven: initialThreshold,
    },
    paidSevenThreshold: Math.round(ev6),
    expectedScores: {
      hand7: qualityScore,
      hand6: Math.round(ev6),
      hand5: Math.round(ev5),
      hand4: Math.round(ev4),
    },
    thresholds: {
      keep7: Math.round(initialThreshold),
      keep6: Math.round(ev5),
      keep5: Math.round(ev4),
    },
    distributions: {
      hand7: results[7].distribution.map((freq, i) => ({
        score: Math.min(100, i * 10 + 5),
        frequency: freq,
      })),
      hand6: results[6].distribution.map((freq, i) => ({
        score: Math.min(100, i * 10 + 5),
        frequency: freq,
      })),
      hand5: results[5].distribution.map((freq, i) => ({
        score: Math.min(100, i * 10 + 5),
        frequency: freq,
      })),
    },
    sampleHands,
    deckQuality,
    qualityScore,
    recommendations,
    iterations,
  }
}

/**
 * Quick analysis for responsive UI
 */
export function quickArchetypeAnalysis(
  cards: DeckCard[],
  archetype: Archetype
): AdvancedMulliganResult {
  return analyzeWithArchetype(cards, archetype, 2000)
}

export { shuffleDeck as _shuffleDeckForTest, calculateScoreBreakdown as _scoreHandForTest }
