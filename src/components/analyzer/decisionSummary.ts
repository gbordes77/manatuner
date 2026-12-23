import type { AnalysisResult } from '../../services/deckAnalyzer'
import { aggregateDeckCards, isLibraryCard } from '../../services/deckCardAggregation'
import { parsePhysicalCost } from '../../services/castability/parsePhysicalCost'
import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { msg } from '../../i18n/message'

/** One payment per distinct library spell, under the initial physical-v1 contract. */
export function decisionSummary(result: AnalysisResult) {
  const valid = result.spellAnalysisModel === 'physical-v1' && !hasIncompleteLibrary(result)
  const spells = aggregateDeckCards(result.cards).filter((c) => isLibraryCard(c) && !c.isLand)
  const measured: { name: string; turn: number; percentage: number }[] = []
  const unavailable: { name: string; turn?: number; reason: string; pips: number }[] = []
  for (const { name, manaCost } of spells) {
    const cost = parsePhysicalCost(manaCost || '')
    const turn = cost.unsupportedSymbols ? undefined : Math.max(1, cost.mv)
    const percentage = result.spellAnalysis?.[name]?.percentage
    if (valid && turn && Number.isFinite(percentage) && percentage >= 0 && percentage <= 100) {
      measured.push({ name, turn, percentage })
    } else {
      unavailable.push({
        name,
        turn,
        pips: Object.values(cost.pips).reduce((sum, count) => sum + (count ?? 0), 0),
        reason: result.unsupportedSpellAnalysis?.[name] || msg('No supported snapshot result'),
      })
    }
  }
  measured.sort((a, b) => a.percentage - b.percentage)
  unavailable.sort((a, b) => b.pips - a.pips || (a.turn ?? Infinity) - (b.turn ?? Infinity))
  return { measured, unavailable, total: spells.length }
}

export function displayOdds(percent: number) {
  if (percent > 0 && percent < 0.05) return '<0.1%'
  if (percent < 100 && percent >= 99.95) return '>99.9%'
  return percent.toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%'
}
