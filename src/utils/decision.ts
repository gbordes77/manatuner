import type { AnalysisRecord } from '../lib/privacy'
import type { DeckCard } from '../services/deckAnalyzer'
import { hasCurrentHealth } from './healthScore'
import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import { DECKLIST_MAX_CARDS } from '../services/deckParser'
import { landsOnlyOdds } from '../services/payableSpells'
import { costNotes } from './spellCost'
import { recipeModels } from './castabilityRecipe'
import { comparisonBlockReason, savedSpellResult, COMPARISON_MODEL } from './comparison'
import { msg, msgf } from '../i18n/message'

// A pair contributes 0.05 or 0.01 points. Round only the bound outwards,
// and use the same displayed interval for the verdict in the UI and PNG.
export function tempoInterval(delta: number, margin: number) {
  const hundredths = Math.round(delta * 100)
  const bound = Math.ceil(margin * 100)
  return {
    delta: (hundredths > 0 ? '+' : '') + (hundredths / 100).toFixed(2),
    margin: (bound / 100).toFixed(2),
    inconclusive: Math.abs(hundredths) <= bound,
  }
}

/** Compare answers the lands-only question of the Castability list, with the same function. */
export const ESTIMATE_MODEL = recipeModels.estimate
export const estimateContract = msg(
  'Lands-only estimate, the same calculation as the Castability list. Every colored symbol is paid at once, each with a different land, and lands that enter tapped count as tapped. Active library, duel, on the play, seven cards, no ramp or mulligans. Printed payment only, X=2. Does not require drawing the spell. With ramp on, Compare matches the "lands only" number of the list, not its main number.'
)
export type Model = typeof ESTIMATE_MODEL | 'physical-v1'
type Value = { percentage?: number; reason?: string }
const library = (r: AnalysisRecord): DeckCard[] =>
  (r.analysis.cards ?? []).filter((c: DeckCard) => !c.isCommander && !c.isSideboard)

/** Refuse the whole library rather than count a card that could not be identified. */
function libraryProblem(r: AnalysisRecord, cards: DeckCard[]): string | undefined {
  const count = (list: DeckCard[]) => list.reduce((sum, card) => sum + card.quantity, 0)
  // A saved analysis keeps the land sheets of its time. Two readings cannot be compared.
  if (cards.some((card) => card.isLand) && !hasCurrentHealth(r.analysis))
    return msg('Saved with an older reading of lands. Load this deck and analyze it again.')
  for (const card of cards) {
    if (card.resolved !== true || !Number.isSafeInteger(card.quantity) || card.quantity < 1)
      return msg('Missing card data or invalid quantity.')
    if (card.isLand && !card.landMetadata)
      return msgf('Incomplete land data: {name}', { name: card.name })
  }
  if (
    count(cards) !== r.analysis.totalCards ||
    count(cards.filter((card) => card.isLand)) !== r.analysis.totalLands
  )
    return msg('Inconsistent library quantities.')
}

function estimator(r: AnalysisRecord, cards: DeckCard[]): (spell: DeckCard) => Value {
  const reason = libraryProblem(r, cards)
  if (reason) return () => ({ reason })
  const odds = landsOnlyOdds(cards)
  return (spell) => {
    const result = odds(spell)
    return result
      ? { percentage: result.probability * 100 }
      : {
          reason: msg(
            'Printed payment missing or outside the model, such as Phyrexian or snow mana.'
          ),
        }
  }
}

/** Two orders of the same lands add up differently in the last digits. That is not a change. */
const withoutNoise = (delta: number) => (Math.abs(delta) < 1e-9 ? 0 : delta)

export function decision(a: AnalysisRecord, b: AnalysisRecord, model: Model) {
  const estimated = model === ESTIMATE_MODEL
  const left = library(a),
    right = library(b)
  const spells = (cards: DeckCard[]) =>
    new Map(cards.filter((c) => !c.isLand).map((c) => [c.name, c]))
  const other = spells(right)
  const blocked = comparisonBlockReason(a, b, estimated)
  const estimateA = estimator(a, left)
  const estimateB = estimator(b, right)
  const rows = Array.from(spells(left)).flatMap(([name, spell]) => {
    const target = other.get(name)
    if (!target) return []
    const cost = parsePhysicalCost(spell.manaCost || '')
    const A = estimated ? estimateA(spell) : savedSpellResult(a, name)
    const B = estimated ? estimateB(target) : savedSpellResult(b, name)
    const delta =
      blocked || A.percentage === undefined || B.percentage === undefined
        ? undefined
        : withoutNoise(B.percentage - A.percentage)
    return [
      {
        name,
        cost: spell.manaCost,
        turn: cost.unsupportedSymbols ? null : Math.max(1, cost.mv),
        A,
        B,
        delta,
        note: costNotes(spell).join(' · ') || undefined,
        // The printed cost is rarely paid, so these rows never lead the list or the image.
        lowPriority: Boolean(spell.realCost) || undefined,
      },
    ]
  })
  return {
    schema: 'manatuner.compare/1',
    model,
    parameters: {
      event: estimated ? 'joint-land-payment' : 'legal-sequence-with-foresight',
      scope: 'main',
      playDraw: 'PLAY',
      multiplayer: false,
      openingHand: 7,
      mulligans: 0,
      ramp: false,
      requireTarget: false,
      x: 2,
      // i18n-ignore: formula of the JSON recipe
      turnRule: 'max(1, payment MV)',
      budget: estimated ? { maxCards: DECKLIST_MAX_CARDS } : { maxStates: 50000 },
    },
    assumptions: estimated ? estimateContract : COMPARISON_MODEL,
    blocked,
    coverage: rows.filter((r) => r.delta !== undefined).length,
    rows,
  }
}

export function snapshotChanges(a: AnalysisRecord, b: AnalysisRecord) {
  const changes = new Map<string, { name: string; quantity: number; section: string }>()
  for (const [record, sign] of [
    [a, -1],
    [b, 1],
  ] as const) {
    for (const card of record.analysis.cards as DeckCard[]) {
      const section = card.isSideboard ? 'sideboard' : card.isCommander ? 'commander' : 'main'
      const key = section + ' ' + card.name
      changes.set(key, {
        section,
        name: card.name,
        quantity: (changes.get(key)?.quantity ?? 0) + sign * card.quantity,
      })
    }
  }
  return [...changes.values()].filter((item) => item.quantity !== 0)
}
