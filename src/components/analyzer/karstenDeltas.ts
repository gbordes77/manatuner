import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { KARSTEN_PUBLISHED_TABLES, KARSTEN_TABLES } from '../../types/maths'
import {
  detectDeckFormatFamily,
  KARSTEN_REFERENCE_DECK_SIZE,
  scaleKarstenSources,
} from '../../utils/deckFormat'
import { parseManaPayment, type KarstenColor } from '../../utils/manaCostParser'
import { msgf } from '../../i18n/message'

const COLORS: readonly KarstenColor[] = ['W', 'U', 'B', 'R', 'G']

export interface ColorDelta {
  color: KarstenColor
  /** The spell that sets the target. */
  pivotCard: string
  maxPips: number
  pivotTurn: number
  /** Sources needed after deck-size scaling (P1-9). */
  required: number
  /** Raw Karsten-2022 value for 60-card before scaling. */
  requiredUnscaled: number
  actual: number
  delta: number
  verdict: 'ok' | 'warn' | 'short'
  /**
   * True when the raw (pips, pivotTurn) pair fell outside Karsten's published
   * table and had to be clamped. Consumers can flag these entries explicitly
   * — Emrakul ({U}{U}{U}{U} = 4 pips) and some EDH Commanders exceed the
   * 1-3 pip range, and legendary cascade shells can blow past turn 10.
   */
  wasClamped: boolean
  /** True when required ≠ requiredUnscaled (Limited / EDH deck sizes). */
  wasScaled: boolean
}

/**
 * For each color used by non-land spells, compute:
 *   - maxPips: max count of this color in a single spell's cost
 *   - pivotTurn: CMC of the spell that set maxPips (proxy for when you need it)
 *   - requiredUnscaled: KARSTEN_TABLES[maxPips][pivotTurn] (60-card)
 *   - required: scaleKarstenSources(..., totalCards)  // P1-9
 *   - actual: analysisResult.colorDistribution[color]
 *   - delta = actual - required
 *   - verdict: ok | warn | short
 *
 * Exported so `AnalyzerPage` can surface a compact "N colors short"
 * badge on the Manabase tab label without duplicating the logic.
 */
export function computeColorDeltas(analysisResult: AnalysisResult): ColorDelta[] {
  if (hasIncompleteLibrary(analysisResult)) return []
  const result: ColorDelta[] = []
  const spells = analysisResult.cards.filter((c) => !c.isLand && !c.isSideboard && !c.isCommander)
  const deckSize = analysisResult.totalCards || KARSTEN_REFERENCE_DECK_SIZE

  // A card outside the commander's identity is a mistake to fix, not a color to support.
  const allowed = analysisResult.commanderIdentity?.allowed

  for (const color of COLORS) {
    if (allowed && !allowed.includes(color)) continue
    let maxPips = 0
    let pivotCard = ''
    let pivotTurn = 0
    let requiredUnscaled = 0
    let wasClamped = false
    let required = 0
    let wasScaled = false
    for (const card of spells) {
      const payment = parseManaPayment(card.manaCost)
      // Published per-color tables do not represent alternatives. Never turn OR into AND.
      if (payment.unsupportedSymbols || payment.hybrid?.length) continue
      const pips = payment.pips[color] ?? 0
      if (pips === 0) continue
      const turn = Math.max(1, card.cmc)
      const tablePips = Math.min(pips, 4)
      const tableTurn = Math.min(Math.max(turn, tablePips), 10)
      const target = KARSTEN_TABLES[tablePips]?.[tableTurn] ?? 0
      const published = KARSTEN_PUBLISHED_TABLES[deckSize]?.[pips]?.[turn]
      const candidate = published ?? scaleKarstenSources(target, deckSize)
      if (candidate > required || (candidate === required && turn < pivotTurn)) {
        required = candidate
        wasScaled = published === undefined && deckSize !== 60
        maxPips = pips
        pivotCard = card.name
        pivotTurn = turn
        requiredUnscaled = target
        wasClamped = published === undefined
      }
    }
    if (maxPips === 0) continue

    const actual = analysisResult.colorDistribution[color] || 0
    const delta = actual - required
    // EDH/Limited: wider "warn" band (±3) because scaled targets are approximate
    const family = detectDeckFormatFamily(deckSize)
    const warnSlack = family === 'constructed' ? -2 : -3
    const verdict: ColorDelta['verdict'] = delta >= 0 ? 'ok' : delta >= warnSlack ? 'warn' : 'short'

    result.push({
      color,
      pivotCard,
      maxPips,
      pivotTurn,
      required,
      requiredUnscaled,
      actual,
      delta,
      verdict,
      wasClamped,
      wasScaled,
    })
  }

  return result
}

/**
 * Rollup of per-color deltas into a single verdict for the Manabase tab
 * badge. Worst verdict wins (short > warn > ok).
 */
export function summarizeColorDeltas(deltas: ColorDelta[]): {
  verdict: 'ok' | 'warn' | 'short'
  shortCount: number
  warnCount: number
} {
  let shortCount = 0
  let warnCount = 0
  for (const d of deltas) {
    if (d.verdict === 'short') shortCount++
    else if (d.verdict === 'warn') warnCount++
  }
  const verdict: 'ok' | 'warn' | 'short' = shortCount > 0 ? 'short' : warnCount > 0 ? 'warn' : 'ok'
  return { verdict, shortCount, warnCount }
}

/** Up to 4 sources in 60 cards: the deck does not mean to cast that color from its lands. */
const LIGHT_SOURCES = 4
/** Fewer copies than this in 60 cards ask for a light color. More means a real shortage. */
const LIGHT_COPIES = 8

export type ColorAdvice =
  /** Adding sources is possible, and would help. */
  | { kind: 'add'; delta: ColorDelta; short: boolean }
  /**
   * Several colors lack sources. Feeding one from the lands of another only moves the problem,
   * so they are counted together. `delta` is the largest shortage.
   */
  | {
      kind: 'together'
      delta: ColorDelta
      colors: KarstenColor[]
      missing: number
      /** Sources asked for, and made today, by the colors that can reach their target. */
      required: number
      actual: number
      /** Lands that make at most one color of the deck. */
      singleLands: number
      /** False when a two-color land in place of each of them would still not be enough. */
      reachable: boolean
    }
  /** The target asks for more sources than the lands of this deck can give. */
  | { kind: 'outOfReach'; delta: ColorDelta }
  /** A few cards of a color the lands hardly make. A fact, not a mistake. */
  | { kind: 'light'; delta: ColorDelta; cards: string[] }

/**
 * The one sentence about colors in the verdict. It must be possible to follow:
 * on 229 tournament lists of December 2026, half of the raw deficits were not.
 */
export function colorAdvice(analysisResult: AnalysisResult): ColorAdvice | null {
  const all = computeColorDeltas(analysisResult)
  const share = (analysisResult.totalCards || KARSTEN_REFERENCE_DECK_SIZE) / 60
  const asking = (color: KarstenColor) =>
    analysisResult.cards.filter(
      (card) =>
        !card.isLand &&
        !card.isSideboard &&
        !card.isCommander &&
        (parseManaPayment(card.manaCost).pips[color] ?? 0) > 0
    )
  const isLight = (delta: ColorDelta) =>
    delta.actual <= Math.round(LIGHT_SOURCES * share) &&
    asking(delta.color).reduce((sum, card) => sum + card.quantity, 0) < LIGHT_COPIES * share

  const played = all.filter((delta) => !isLight(delta))
  // One color can use every land. Two colors cannot both have them all.
  const room = analysisResult.totalLands - (played.length > 1 ? 1 : 0)
  const worst = (deltas: ColorDelta[]) =>
    deltas.filter((d) => d.delta < 0).sort((a, b) => a.delta - b.delta)[0]

  const reachable = played.filter((delta) => delta.required <= room)
  const add = worst(reachable)
  const lacking = reachable.filter((delta) => delta.delta < 0)
  if (lacking.length > 1) {
    const colors = played.map((delta) => delta.color)
    const singleLands = analysisResult.cards
      .filter((card) => card.isLand && !card.isSideboard)
      .filter((card) => colors.filter((c) => card.producedMana?.includes(c)).length < 2)
      .reduce((sum, card) => sum + card.quantity, 0)
    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
    const missing = -sum(lacking.map((d) => d.delta))
    const spare = sum(reachable.map((d) => Math.max(0, d.delta)))
    return {
      kind: 'together',
      delta: add,
      colors: lacking.map((d) => d.color),
      missing,
      required: sum(reachable.map((d) => d.required)),
      actual: sum(reachable.map((d) => d.actual)),
      singleLands,
      reachable: missing <= singleLands + spare,
    }
  }
  if (add) return { kind: 'add', delta: add, short: add.verdict === 'short' }
  const outOfReach = worst(played)
  if (outOfReach) return { kind: 'outOfReach', delta: outOfReach }
  const light = worst(all)
  return light
    ? { kind: 'light', delta: light, cards: asking(light.color).map((card) => card.name) }
    : null
}

/** Explain omissions rather than presenting absence of a target as a passed check. */
export function colorTargetLimitations(analysis: AnalysisResult): string[] {
  return analysis.cards
    .filter((c) => !c.isLand && !c.isSideboard && !c.isCommander)
    .flatMap((card) => {
      const cost = parseManaPayment(card.manaCost)
      if (cost.unsupportedSymbols)
        return [
          msgf(
            '{name}: per-color target unavailable for this payment (including phyrexian, snow or other unsupported symbols).',
            { name: card.name }
          ),
        ]
      if (cost.hybrid?.length)
        return [
          msgf(
            '{name}: hybrid alternatives have no independent per-color Karsten target; see castability for physical payment.',
            { name: card.name }
          ),
        ]
      return []
    })
}
