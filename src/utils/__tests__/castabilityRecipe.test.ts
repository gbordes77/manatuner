import { describe, expect, it } from 'vitest'
import type { DeckCard } from '../../services/deckAnalyzer'
import { applySwaps, recipeSchema, readControls } from '../castabilityRecipe'

const card = (name: string, quantity: number, isSideboard = false, isCommander = false) =>
  ({ name, quantity, isSideboard, isCommander }) as DeckCard
const cards = [
  card('Mountain', 20),
  card('Bolt', 39),
  card('Vortex', 1),
  card('Partner', 1, false, true),
  card('Vortex', 3, true),
]
const swaps = [{ cardIn: 'Vortex', cardOut: 'Bolt', quantity: 2 }]
const recipe = {
  schema: recipeSchema,
  originalCards: cards,
  swaps,
  scope: 'postboard',
  model: 'estimate',
  modelVersion: 'source-count-v1',
  producers: [],
  settings: { format: 'modern', playDraw: 'DRAW', showAcceleration: true, customRemovalRate: 0 },
  results: [{ probability: 42 }],
}

describe('Castability replay', () => {
  it('only imports controls. Preserves main, consumes exact quantities and aggregates shared names', () => {
    const restored = readControls(JSON.stringify(recipe), cards)
    expect(restored).not.toHaveProperty('results')
    expect(restored.swaps).toEqual(swaps)
    expect(applySwaps(cards, restored.swaps)).toEqual([
      card('Mountain', 20),
      card('Bolt', 37),
      card('Vortex', 3),
      card('Partner', 1, false, true),
    ])
    expect(cards[1].quantity).toBe(39)
    expect(cards[4].quantity).toBe(3)
  })
  it('conserves the drawable population over valid exchanges, including lands', () => {
    for (let i = 1; i <= 3; i++)
      for (const cardOut of ['Mountain', 'Bolt']) {
        const board = applySwaps(cards, [{ ...swaps[0], cardOut, quantity: i }])
        expect(board.filter((c) => !c.isCommander).reduce((s, c) => s + c.quantity, 0)).toBe(60)
      }
  })
  it.each([
    { scope: 'main' },
    { swaps: [...swaps, ...swaps] },
    { swaps: [{ ...swaps[0], cardOut: 'Partner' }] },
    { schema: 'v2' },
    { modelVersion: 'goldfish-v1' },
    { originalCards: cards.slice(1) },
    { settings: { ...recipe.settings, customRemovalRate: 2 } },
    ...[0, -1, 1.2, 4].map((quantity) => ({ swaps: [{ ...swaps[0], quantity }] })),
  ])('rejects invalid input %j', (patch) => {
    expect(() => readControls(JSON.stringify({ ...recipe, ...patch }), cards)).toThrow()
  })
})
