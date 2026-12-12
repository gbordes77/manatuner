import { describe, expect, it } from 'vitest'
import type { DeckCard } from '../../src/services/deckAnalyzer'
import { getManaAssessmentNotApplicable } from '../../src/utils/manaAssessment'

const spell = (manaCost: string, extra?: Partial<DeckCard>): DeckCard => ({
  name: 'Test spell',
  quantity: 4,
  manaCost,
  cmc: 0,
  colors: [],
  isLand: false,
  resolved: true,
  ...extra,
})

describe('F09 mana assessments for existing and new analyses', () => {
  it('uses the main deck population even when a commander or sideboard contains spells', () => {
    expect(
      getManaAssessmentNotApplicable({
        totalCards: 99,
        totalLands: 99,
        cards: [spell('{G}', { isCommander: true }), spell('{R}', { isSideboard: true })],
      })
    ).toBe('no-spells')
  })

  it('recognizes explicit zero payments in a complete old snapshot', () => {
    const cards = [spell('{0}'), spell('{U}', { isSideboard: true })]
    expect(getManaAssessmentNotApplicable({ totalCards: 60, totalLands: 56, cards })).toBe(
      'zero-mana-costs'
    )
    expect(
      getManaAssessmentNotApplicable({ totalCards: 60, totalLands: 52, cards })
    ).toBeUndefined()
  })

  it.each(['{X}', '{1}', '{G/P}', ''])('does not equate %j with a zero payment', (manaCost) => {
    expect(
      getManaAssessmentNotApplicable({ totalCards: 60, totalLands: 56, cards: [spell(manaCost)] })
    ).toBeUndefined()
  })

  it('does not infer a zero payment from unresolved data', () => {
    expect(
      getManaAssessmentNotApplicable({
        totalCards: 60,
        totalLands: 56,
        cards: [spell('{0}', { resolved: false })],
      })
    ).toBeUndefined()
  })
})
