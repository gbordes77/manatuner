import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import type { AnalysisResult } from '../services/deckAnalyzer'

export type ManaAssessmentNotApplicable = 'no-spells' | 'zero-mana-costs'

type ManaAssessmentSummary = Partial<
  Pick<AnalysisResult, 'totalCards' | 'totalLands' | 'cards' | 'manaAssessmentNotApplicable'>
>

export function getManaAssessmentNotApplicable(
  analysis?: ManaAssessmentSummary
): ManaAssessmentNotApplicable | undefined {
  if (!analysis) return undefined
  if (analysis.manaAssessmentNotApplicable) return analysis.manaAssessmentNotApplicable
  if (analysis.totalCards !== undefined && analysis.totalCards === analysis.totalLands) {
    return 'no-spells'
  }
  // Older history entries may lack the status. Infer it only from known payments.
  const spells = analysis.cards?.filter(
    (card) => !card.isLand && !card.isSideboard && !card.isCommander
  )
  if (
    spells?.length &&
    analysis.totalCards !== undefined &&
    analysis.totalLands !== undefined &&
    spells.reduce((count, card) => count + card.quantity, 0) ===
      analysis.totalCards - analysis.totalLands &&
    spells.every((card) => {
      if (card.resolved !== true || typeof card.manaCost !== 'string') return false
      const cost = parsePhysicalCost(card.manaCost)
      return !cost.unsupportedSymbols && cost.mv === 0
    })
  ) {
    return 'zero-mana-costs'
  }
}
