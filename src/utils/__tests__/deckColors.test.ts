import { expect, it } from 'vitest'
import { deckColors } from '../deckColors'

const five = { W: 4, U: 20, B: 20, R: 4, G: 4, C: 0 }
const land = { isLand: true, colors: [] }

it('names a deck after its spells, not after lands that make every color', () => {
  const cards = [land, { colors: ['U'] }, { colors: ['B', 'U'] }]
  expect(deckColors({ cards, colorDistribution: five })).toEqual(['U', 'B'])
})

it('ignores the sideboard and colorless mana', () => {
  const cards = [{ colors: ['R', 'C'] }, { colors: ['G'], isSideboard: true }]
  expect(deckColors({ cards, colorDistribution: five })).toEqual(['R'])
})

it('falls back to the lands without colored spells, and to nothing without data', () => {
  expect(deckColors({ cards: [land], colorDistribution: { U: 20, C: 3 } })).toEqual(['U'])
  expect(deckColors(undefined)).toEqual([])
})
