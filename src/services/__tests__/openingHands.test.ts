import { expect, it } from 'vitest'
import { exactPmf } from '../../../tests/math-audit/oracle'
import type { DeckCard } from '../deckAnalyzer'
import { analyzeWithArchetype, getScoreCategory } from '../mulliganSimulatorAdvanced'

const deck = [
  { name: 'Mountain', quantity: 24, isLand: true, producedMana: ['R'], manaCost: '', cmc: 0 },
  { name: 'Bear', quantity: 36, isLand: false, manaCost: '{1}{R}', cmc: 2 },
] as unknown as DeckCard[]

it('describes seven random cards: land counts match the hypergeometric law', () => {
  const { openingHands } = analyzeWithArchetype(deck, 'midrange', 20000, { seed: 7 })
  openingHands.lands.forEach((share, lands) =>
    expect(Math.abs(share - exactPmf(60, 24, 7, lands))).toBeLessThan(0.012)
  )
  const total = (shares: number[]) => shares.reduce((sum, share) => sum + share, 0)
  expect(total(openingHands.lands)).toBeCloseTo(1, 9)
  expect(total(Object.values(openingHands.bands))).toBeCloseTo(1, 9)
})

it('sorts hand scores into four descriptive bands', () => {
  expect([85, 84, 70, 69, 55, 54, 0].map(getScoreCategory)).toEqual([
    'excellent',
    'good',
    'good',
    'marginal',
    'marginal',
    'poor',
    'poor',
  ])
})
