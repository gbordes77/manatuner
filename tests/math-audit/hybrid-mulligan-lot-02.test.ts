import { expect, it } from 'vitest'
import type { DeckCard } from '../../src/services/deckAnalyzer'
import {
  analyzeWithArchetype,
  prepareDeckForSimulation,
  simulateSingleGameAdvanced,
} from '../../src/services/mulliganSimulatorAdvanced'
import type { ManaColor } from '../../src/types'

const land = (name: string, quantity: number, producedMana: ManaColor[]): DeckCard => ({
  name,
  quantity,
  producedMana,
  isLand: true,
  cmc: 0,
  colors: [],
  manaCost: '',
  resolved: true,
})

function mulligan(manaCost: string, lands: DeckCard[]) {
  const spell: DeckCard = {
    name: 'Test spell',
    quantity: 40,
    manaCost,
    cmc: 1,
    colors: [],
    isLand: false,
    resolved: true,
  }
  const result = analyzeWithArchetype([...lands, spell], 'aggro', 1000, { seed: 1 })
  const hands = Object.values(result.sampleHands)
    .flat()
    .filter((hand) => hand.spells.length > 0 && hand.lands.length === 2)
  expect(hands.length).toBeGreaterThan(0)
  return { hands, thresholds: result.thresholds }
}

it('F06 gives an impossible W/U hybrid the same access and keep thresholds as impossible fixed W', () => {
  const forests = [land('Forest', 20, ['G'])]
  const hybrid = mulligan('{W/U}', forests)
  const fixed = mulligan('{W}', forests)
  expect(hybrid.thresholds).toEqual(fixed.thresholds)
  for (const hand of hybrid.hands) {
    expect(hand.breakdown.colorAccess).toBe(0)
    expect(hand.breakdown.manaEfficiency).toBe(0)
    expect(hand.score).toBe(39)
  }
})

it('F06 either color pays a single hybrid without favoring one side', () => {
  for (const sources of [
    [land('Plains', 20, ['W'])],
    [land('Island', 20, ['U'])],
    [land('Dual', 20, ['W', 'U'])],
  ]) {
    for (const hand of mulligan('{W/U}', sources).hands) {
      expect(hand.breakdown.colorAccess).toBe(100)
    }
  }
})

it('F06 mixed costs need separate sources for fixed and hybrid pips', () => {
  for (const [sources, copies, expected] of [
    [[land('Plains', 1, ['W']), land('Island', 1, ['U'])], 5, 100],
    [[land('Island', 2, ['U'])], 5, 0],
    [[land('Plains', 2, ['W'])], 5, 100],
    [[land('Dual', 1, ['W', 'U'])], 6, 0],
  ] as const) {
    const mixed = {
      ...land('Test spell', copies, []),
      isLand: false,
      manaCost: '{1}{W}{W/U}',
      cmc: 3,
    }
    const deck = prepareDeckForSimulation([...sources, mixed])
    const opening = simulateSingleGameAdvanced(deck, 'aggro', { keep7: 0, keep6: 0, keep5: 0 })
    expect(opening.breakdown.colorAccess).toBe(expected)
  }
})
