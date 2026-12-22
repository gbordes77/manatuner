import type { AnalysisRecord } from '../lib/privacy'
import type { DeckCard } from '../services/deckAnalyzer'
import { hasCurrentHealth } from './healthScore'
import { hasIncompleteLibrary, hasVerifiedZeroPayment } from './manaAssessment'

/** Saved snapshots have one fixed contract, independent of interactive estimates. */
export const COMPARISON_MODEL =
  'Saved lands-only potential: on the play, no mulligans or ramp, X=2, target turn=max(1, mana value). Target spell draw is excluded; a legal sequence may use future draws. Interactive Castability settings are not saved here.'

export function savedSpellResult(
  record: AnalysisRecord,
  name: string
): { percentage?: number; reason?: string } {
  const analysis = record.analysis
  if (analysis?.spellAnalysisModel !== 'physical-v1') {
    return {
      reason:
        'Legacy or unknown model. Load this deck in Analyzer and analyze again under the current snapshot model.',
    }
  }
  const spell = analysis.cards?.find(
    (c: DeckCard) => c.name === name && !c.isLand && !c.isCommander && !c.isSideboard
  )
  if (spell && !spell.manaCost) return { reason: 'No verified printed payment for this spell.' }
  const value = analysis.spellAnalysis?.[name]?.percentage
  if (hasIncompleteLibrary(analysis)) {
    const card = analysis.cards?.find(
      (candidate: DeckCard) =>
        candidate.name === name &&
        !candidate.isCommander &&
        !candidate.isSideboard &&
        !candidate.isLand
    )
    if (!card || !hasVerifiedZeroPayment(card) || value !== 100) {
      return {
        reason:
          'Incomplete library card metadata. Load the deck in Analyzer and resolve the remaining cards.',
      }
    }
  }
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100)
    return { percentage: value }
  const reason = analysis.unsupportedSpellAnalysis?.[name]
  return {
    reason:
      typeof reason === 'string'
        ? `${reason}. This result is unavailable under the saved lands-only model; use Mana estimates for an approximation or the basic-land exact example.`
        : 'No saved calculation for this spell. Load the deck and analyze again; model limits may still apply.',
  }
}

/** Presentation only: persisted/exported probabilities retain full precision. */
export function formatComparisonPercentage(value: number | undefined): string {
  if (value !== undefined && value > 0 && value < 0.05) return '<0.1%'
  if (value !== undefined && value < 100 && value >= 99.95) return '>99.9%'
  return value === undefined ? 'Unavailable' : value === 0 ? '0%' : `${value.toFixed(1)}%`
}

export function formatComparisonDelta(value: number, suffix = ''): string {
  if (value === 0) return '='
  const sign = value > 0 ? '+' : '-'
  return `${sign}${Math.abs(value) < 0.05 ? '<0.1' : Math.abs(value).toFixed(1)}${suffix}`
}

export function groupComparisonReasons(a: AnalysisRecord, b: AnalysisRecord, names: string[]) {
  const groups = new Map<string, { reason: string; a: string[]; b: string[] }>()
  for (const name of names) {
    for (const [version, record] of [
      ['a', a],
      ['b', b],
    ] as const) {
      const { reason } = savedSpellResult(record, name)
      if (!reason) continue
      const group = groups.get(reason) ?? { reason, a: [], b: [] }
      group[version].push(name)
      groups.set(reason, group)
    }
  }
  return [...groups.values()]
}

/** A delta is meaningful only inside the fixed snapshot contract. */
export function comparisonBlockReason(
  a: AnalysisRecord,
  b: AnalysisRecord,
  allowDifferentSizes = false
): string | undefined {
  if (hasIncompleteLibrary(a.analysis) || hasIncompleteLibrary(b.analysis))
    return 'Some library cards could not be identified. Reanalyze before comparing mana results.'
  if (
    a.analysis?.spellAnalysisModel !== 'physical-v1' ||
    b.analysis?.spellAnalysisModel !== 'physical-v1'
  )
    return 'The saved models differ or are unavailable. Analyze both lists under the current model.'
  if (
    typeof a.analysis?.totalCards !== 'number' ||
    (!allowDifferentSizes && a.analysis.totalCards !== b.analysis?.totalCards)
  )
    return 'The library populations differ. Restore the same number of library cards to compare deltas.'
  for (const record of [a, b]) {
    const cards: DeckCard[] = record.analysis.cards ?? []
    const active = cards.filter((c) => !c.isCommander && !c.isSideboard)
    if (!active.length) continue // Commander-only records have no library spell to compare.
    if (
      active.some(
        (c) => !Number.isSafeInteger(c.quantity) || c.quantity < 1 || typeof c.isLand !== 'boolean'
      ) ||
      active.reduce((s, c) => s + c.quantity, 0) !== record.analysis.totalCards ||
      active.filter((c) => c.isLand).reduce((s, c) => s + c.quantity, 0) !==
        record.analysis.totalLands
    )
      return 'Library quantities or land metadata are incomplete. Reanalyze both lists.'
  }
  const commanders = (r: AnalysisRecord) =>
    (r.analysis?.cards || [])
      .filter(
        (c: { isCommander?: boolean; isSideboard?: boolean }) => c.isCommander && !c.isSideboard
      )
      .map((c: { name: string; quantity: number }) => `${c.quantity} ${c.name}`)
      .sort()
      .join('\n')
  if (commanders(a) !== commanders(b))
    return 'The commanders differ. Keep the original commander for this comparison.'
  const spells = (record: AnalysisRecord) =>
    new Map<string, { manaCost?: string; cmc?: number }>(
      (record.analysis?.cards || [])
        .filter(
          (card: { isLand?: boolean; isCommander?: boolean; isSideboard?: boolean }) =>
            !card.isLand && !card.isCommander && !card.isSideboard
        )
        .map((card: { name: string; manaCost?: string; cmc?: number }) => [card.name, card])
    )
  const spellsA = spells(a),
    spellsB = spells(b)
  for (const [name, card] of spellsA) {
    const other = spellsB.get(name)
    if (other && (card.manaCost !== other.manaCost || card.cmc !== other.cmc))
      return 'The saved spell costs or target turns differ. Reanalyze both lists before comparing.'
  }
  return undefined
}

/** Conservative check for the Health average: same version of the score, and the
 * same set of spell costs, so that a delta reflects the lands rather than a
 * different curve. Spell-specific potential keeps its own contract. */
export function sameHealthQuestion(a: AnalysisRecord, b: AnalysisRecord): boolean {
  if (!hasCurrentHealth(a.analysis) || !hasCurrentHealth(b.analysis)) return false
  const costs = (r: AnalysisRecord) =>
    [
      ...new Set<string>(
        (r.analysis?.cards || [])
          .filter(
            (c: { isLand?: boolean; isCommander?: boolean; isSideboard?: boolean }) =>
              !c.isLand && !c.isCommander && !c.isSideboard
          )
          .map((c: { manaCost?: string }) => c.manaCost || 'unknown')
      ),
    ]
      .sort()
      .join('|')
  return costs(a) === costs(b)
}
