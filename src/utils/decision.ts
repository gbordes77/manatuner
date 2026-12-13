import type { AnalysisRecord } from '../lib/privacy'
import type { DeckCard } from '../services/deckAnalyzer'
import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import { contracts } from '../services/tempoContracts'
import { auditedPathwayColors } from '../data/auditedPathways'
import { comparisonBlockReason, savedSpellResult, COMPARISON_MODEL } from './comparison'

const painMana = new Map(Object.entries(contracts.pain))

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

export const poolModel =
  'Estimated source pool · one mana per land, all listed colors immediately usable. Ignores tapped entry, timing and activation conditions. Active library, duel, on the play, seven cards, no ramp or mulligans. Printed payment only, X=2. Does not require drawing the spell.'
export type Model = 'pool-v1' | 'physical-v1'
type Value = { percentage?: number; reason?: string }
const library = (r: AnalysisRecord): DeckCard[] =>
  (r.analysis.cards ?? []).filter((c: DeckCard) => !c.isCommander && !c.isSideboard)

// Partition each sample into first-only, second-only, flexible, other lands and nonlands.
// The flexible group can cover the sum of both deficits, never two pips per card.
export function poolPercent(groups: number[], draws: number, mana: number, x: number, y: number) {
  const combinations = (n: number) => {
    const weights = [1]
    for (let k = 1; k <= draws; k++) weights.push(k > n ? 0 : (weights[k - 1] * (n - k + 1)) / k)
    return weights
  }
  const [a, b, f, l, s] = groups.map(combinations)
  let good = 0,
    all = 0
  for (let i = 0; i <= draws && a[i]; i++)
    for (let j = 0; j <= draws - i && b[j]; j++)
      for (let k = 0; k <= draws - i - j && f[k]; k++) {
        const colors = k >= Math.max(0, x - i) + Math.max(0, y - j)
        const rest = draws - i - j - k
        for (let h = 0; h <= rest && l[h]; h++) {
          const w = a[i] * b[j] * f[k] * l[h] * s[rest - h]
          all += w
          if (colors && draws - rest + h >= mana) good += w
        }
      }
  return (good / all) * 100
}

function estimate(r: AnalysisRecord, cards: DeckCard[], spell: DeckCard): Value {
  const cost = parsePhysicalCost(spell.manaCost || '')
  const pips = Object.entries(cost.pips)
  if (
    cost.unsupportedSymbols ||
    cost.hybrid?.length ||
    pips.length > 2 ||
    cost.mv > 8 ||
    spell.name.includes('//')
  )
    return {
      reason:
        'Requires one printed payment, up to two pip types, T1–8. Hybrid and split costs excluded.',
    }
  const draws = 6 + Math.max(1, cost.mv)
  const groups = [0, 0, 0, 0, 0]
  for (const card of cards) {
    if (card.resolved !== true || !Number.isSafeInteger(card.quantity) || card.quantity < 1)
      return { reason: 'Missing card data or invalid quantity.' }
    if (!card.isLand) {
      groups[4] += card.quantity
      continue
    }
    const m = card.landMetadata
    if (
      !m ||
      typeof m.name !== 'string' ||
      !Array.isArray(m.produces) ||
      !m.etbBehavior ||
      typeof m.producesAny !== 'boolean' ||
      m.isFetch !== false ||
      m.producesAnyForCreaturesOnly ||
      (m.producesAmount ?? 1) !== 1
    )
      return { reason: 'Unsupported or incomplete mana source: ' + card.name }
    if (m.producesAny && !['City of Brass', 'Mana Confluence'].includes(m.name))
      return { reason: 'Unverified universal or conditional source: ' + card.name }
    let colors = m.isMDFC
      ? auditedPathwayColors(m)
      : m.producesAny
        ? ['W', 'U', 'B', 'R', 'G', ...m.produces]
        : m.produces
    if (!colors?.length || colors.some((c) => !/^[WUBRGC]$/.test(c)))
      return { reason: 'Unverified colors or faces: ' + card.name }
    // Older seeds omit the colorless ability on painlands and filters.
    // Restore it only when the audited payment matches the loaded colors.
    if (cost.pips.C && !colors.includes('C')) {
      const mana = painMana.get(card.name)
      if (mana || m.category === 'pain' || m.category === 'filter') {
        if (
          !mana ||
          m.name !== card.name ||
          [...new Set([...colors, 'C'])].sort().join('') !== mana
        )
          return { reason: 'Unverified colorless production: ' + card.name }
        colors = [...colors, 'C']
      }
    }
    const first = colors.some((c) => c === pips[0]?.[0]),
      second = colors.some((c) => c === pips[1]?.[0])
    groups[first ? (second ? 2 : 0) : second ? 1 : 3] += card.quantity
  }
  const n = groups.reduce((a, b) => a + b, 0)
  if (
    n !== r.analysis.totalCards ||
    n - groups[4] !== r.analysis.totalLands ||
    n < draws ||
    n > 250
  )
    return { reason: 'Inconsistent library or outside the draw budget (up to 250 cards).' }
  return { percentage: poolPercent(groups, draws, cost.mv, pips[0]?.[1] ?? 0, pips[1]?.[1] ?? 0) }
}

export function decision(a: AnalysisRecord, b: AnalysisRecord, model: Model) {
  const estimated = model === 'pool-v1'
  const left = library(a),
    right = library(b)
  const spells = (cards: DeckCard[]) =>
    new Map(cards.filter((c) => !c.isLand).map((c) => [c.name, c]))
  const other = spells(right)
  const blocked = comparisonBlockReason(a, b, estimated)
  const rows = Array.from(spells(left)).flatMap(([name, spell]) => {
    const target = other.get(name)
    if (!target) return []
    const cost = parsePhysicalCost(spell.manaCost || '')
    const A = estimated ? estimate(a, left, spell) : savedSpellResult(a, name)
    const B = estimated ? estimate(b, right, target) : savedSpellResult(b, name)
    const delta =
      blocked || A.percentage === undefined || B.percentage === undefined
        ? undefined
        : B.percentage - A.percentage
    return [
      {
        name,
        cost: spell.manaCost,
        turn: cost.unsupportedSymbols ? null : Math.max(1, cost.mv),
        A,
        B,
        delta,
      },
    ]
  })
  return {
    schema: 'manatuner.compare/1',
    model,
    parameters: {
      event: estimated ? 'assignable-source-pool' : 'legal-sequence-with-foresight',
      scope: 'main',
      playDraw: 'PLAY',
      multiplayer: false,
      openingHand: 7,
      mulligans: 0,
      ramp: false,
      requireTarget: false,
      x: 2,
      turnRule: 'max(1, payment MV)',
      budget: estimated ? { maxTurn: 8, maxCards: 250, maxPipTypes: 2 } : { maxStates: 50000 },
    },
    assumptions: estimated ? poolModel : COMPARISON_MODEL,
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
