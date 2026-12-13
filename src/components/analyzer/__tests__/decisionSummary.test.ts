import { describe, expect, it } from 'vitest'
import type { AnalysisResult } from '../../../services/deckAnalyzer'
import { decisionSummary, displayOdds } from '../decisionSummary'

const a = { name: 'A', quantity: 1, manaCost: '{X}{U}', resolved: true }
const b = { name: 'B', quantity: 2, manaCost: '{B}{B}', resolved: true }
const result = {
  cards: [
    a,
    a,
    b,
    { ...b, isCommander: true, name: 'Commander' },
    { ...a, isSideboard: true, name: 'Sideboard' },
  ],
  spellAnalysisModel: 'physical-v1',
  spellAnalysis: { A: { percentage: 0 } },
  unsupportedSpellAnalysis: { B: 'Unavailable' },
} as unknown as AnalysisResult

describe('Decision summary', () => {
  it('distinguishes zero from absent and uses snapshot X=2 for the turn', () => {
    expect(decisionSummary(result)).toMatchObject({
      measured: [{ name: 'A', percentage: 0, turn: 3 }],
      unavailable: [{ name: 'B', turn: 2, reason: 'Unavailable' }],
      total: 2,
    })
  })
  it('refuses legacy and incomplete snapshots', () => {
    expect(decisionSummary({ ...result, spellAnalysisModel: undefined }).measured).toHaveLength(0)
    expect(decisionSummary({ ...result, resolutionIncomplete: true }).measured).toHaveLength(0)
  })
  it('avoids rounding rare events to impossibility or certainty', () => {
    expect([0, 0.001, 73.132, 99.999, 100].map(displayOdds)).toEqual([
      '0%',
      '<0.1%',
      '73.1%',
      '>99.9%',
      '100%',
    ])
  })
})
