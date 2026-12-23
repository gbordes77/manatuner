import { isLibraryCard } from '../services/deckCardAggregation'
import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import type { AnalysisResult } from '../services/deckAnalyzer'

export type ManaAssessmentNotApplicable = 'no-spells' | 'zero-mana-costs'

type CardResolution = Pick<AnalysisResult['cards'][number], 'resolution' | 'resolved'>

export function isUnresolvedCard(card: CardResolution): boolean {
  return (
    card.resolution === 'unavailable' || card.resolution === 'not_found' || card.resolved === false
  )
}

export function hasVerifiedZeroPayment(card: CardResolution & { manaCost?: string }): boolean {
  if (card.resolved !== true || isUnresolvedCard(card) || typeof card.manaCost !== 'string')
    return false
  const cost = parsePhysicalCost(card.manaCost)
  return !cost.unsupportedSymbols && cost.mv === 0
}

/** Old snapshots may carry the unresolved cards but lack the summary flag. */
export function hasIncompleteLibrary(
  analysis?: Partial<Pick<AnalysisResult, 'cards' | 'resolutionIncomplete'>>
): boolean {
  return Boolean(
    analysis?.resolutionIncomplete ||
    analysis?.cards?.some((card) => isLibraryCard(card) && isUnresolvedCard(card))
  )
}

type ManaAssessmentSummary = Partial<
  Pick<
    AnalysisResult,
    'totalCards' | 'totalLands' | 'cards' | 'manaAssessmentNotApplicable' | 'resolutionIncomplete'
  >
>

export function getManaAssessmentNotApplicable(
  analysis?: ManaAssessmentSummary
): ManaAssessmentNotApplicable | undefined {
  if (!analysis || hasIncompleteLibrary(analysis)) return undefined
  if (analysis.manaAssessmentNotApplicable) return analysis.manaAssessmentNotApplicable
  if (analysis.totalCards !== undefined && analysis.totalCards === analysis.totalLands) {
    return 'no-spells'
  }
  // Older history entries may lack the status. Infer it only from known payments.
  const spells = analysis.cards?.filter((card) => !card.isLand && isLibraryCard(card))
  if (
    spells?.length &&
    analysis.totalCards !== undefined &&
    analysis.totalLands !== undefined &&
    spells.reduce((count, card) => count + card.quantity, 0) ===
      analysis.totalCards - analysis.totalLands &&
    spells.every(hasVerifiedZeroPayment)
  ) {
    return 'zero-mana-costs'
  }
}
