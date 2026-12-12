import { expect, it } from 'vitest'
import { landService } from '../landService'
import { analyzeWithArchetype } from '../mulliganSimulatorAdvanced'
import type { DeckCard } from '../deckAnalyzer'

const greenSpell = {
  name: 'Green spell',
  quantity: 28,
  isLand: false,
  manaCost: '{G}',
  cmc: 1,
  colors: ['G'],
  resolved: true,
} as DeckCard
const forest = {
  name: 'Forest',
  quantity: 32,
  isLand: true,
  manaCost: '',
  cmc: 0,
  colors: [],
  producedMana: ['G'],
  resolved: true,
  landMetadata: landService.getLandSync('Forest')!,
} as DeckCard

it('uses the same displayed policy value for the multiplayer score and band', () => {
  const single = analyzeWithArchetype([forest, greenSpell], 'aggro', 5000, { seed: 1 })
  const multi = analyzeWithArchetype([forest, greenSpell], 'aggro', 5000, {
    seed: 1,
    multiplayer: true,
  })
  expect(multi.qualityScore).toBe(multi.expectedScores.hand7)
  expect(multi.thresholds.keep7).toBe(single.qualityScore)
  expect(multi.paidSevenThreshold).toBe(single.thresholds.keep7)
  expect(multi.qualityScore).toBeGreaterThanOrEqual(single.qualityScore)
  expect(multi.deckQuality).toBe(multi.qualityScore >= 65 ? 'good' : 'average')
})

it('omits unsupported mana efficiency and renormalizes the other criteria', () => {
  const fetchLand = {
    ...forest,
    name: 'Misty Rainforest',
    landMetadata: landService.getLandSync('Misty Rainforest')!,
  }
  const result = analyzeWithArchetype([fetchLand, greenSpell], 'aggro', 200, { seed: 1 })
  const samples = Object.values(result.sampleHands)
    .flat()
    .filter((hand) => hand.cards.some((card) => card.name === fetchLand.name))
  expect(samples.length).toBeGreaterThan(0)
  for (const { breakdown, reasoning } of samples) {
    expect(breakdown.manaEfficiency).toBeNull()
    expect(reasoning.join(' ')).toContain('score uses the remaining criteria')
    const weights = result.archetypeConfig.weights
    const weighted =
      breakdown.colorAccess * weights.colorAccess +
      breakdown.curvePlayability * weights.curvePlayability +
      breakdown.earlyGame * weights.earlyGame +
      breakdown.landBalance * weights.landCount
    expect(Math.abs(breakdown.total - weighted / (1 - weights.manaEfficiency))).toBeLessThanOrEqual(
      1
    )
  }
})
