import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { computeColorDeltas } from '../../src/components/analyzer/karstenDeltas'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { landsOnlyOdds } from '../../src/services/payableSpells'
import { recipeSchema, readControls } from '../../src/utils/castabilityRecipe'
import { decision, ESTIMATE_MODEL } from '../../src/utils/decision'
import { costNotes } from '../../src/utils/spellCost'
import { stubScryfall } from '../fixtures/offline-scryfall'
import decks from '../fixtures/persona-decks.json'
import { exactTail } from './oracle'

beforeEach(() => {
  stubScryfall()
})
afterEach(() => vi.unstubAllGlobals())

it.each([
  ['Bonecrusher Giant', '{2}{R}', 3, ['R'], true],
  ['Unholy Annex // Ritual Chamber', '{2}{B}', 3, ['B'], false],
  ['Fire // Ice', '{1}{R}', 2, ['R'], false],
  ['Virtue of Loyalty', '{3}{W}{W}', 5, ['W', 'W'], false],
  ['Brazen Borrower', '{1}{U}{U}', 3, ['U', 'U'], true],
])('%s is read by its first half', async (name, cost, cmc, colors, creature) => {
  const { cards } = await DeckAnalyzer.analyzeDeck(`24 Island\n1 ${name}\n35 Consider`)
  const card = cards.find((c) => c.name === name.split(' // ')[0])!
  expect(card).toMatchObject({ manaCost: cost, cmc, colors, firstHalfOnly: true })
  expect(Boolean(card.isCreature)).toBe(creature)
  expect(costNotes(card)).toEqual(['First half only'])
})

it.each(['Delver of Secrets', 'Fable of the Mirror-Breaker', 'Counterspell'])(
  '%s keeps its cost and carries no two-half note',
  async (name) => {
    const { cards } = await DeckAnalyzer.analyzeDeck(`24 Island\n36 ${name}`)
    const card = cards.find((c) => !c.isLand)!
    expect(card.firstHalfOnly).toBeUndefined()
    expect(costNotes(card)).toEqual([])
  }
)

it('curve, odds, Health Score, Karsten targets and Compare agree on the first half', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '20 Swamp\n4 Unholy Annex // Ritual Chamber\n36 Duress'
  )
  expect(analysis.manaCurve['3']).toBe(4)
  expect(analysis.manaCurve['7+']).toBe(0)
  expect(analysis.payableSpells).toMatchObject({ counted: 40, skipped: 0 })
  expect(computeColorDeltas(analysis)[0]).toMatchObject({ color: 'B', maxPips: 1 })
  const annex = analysis.cards.find((c) => c.name === 'Unholy Annex')!
  const paid = exactTail(60, 20, 9, 3)
  const library = analysis.cards.filter((c) => !c.isSideboard)
  expect(landsOnlyOdds(library)(annex)).toEqual({ turn: 3, probability: expect.closeTo(paid, 9) })
  const saved = { id: 'a', timestamp: 0, deckName: '', deckList: '', analysis }
  const row = decision(saved, saved, ESTIMATE_MODEL).rows.find((r) => r.name === 'Unholy Annex')!
  expect(row).toMatchObject({ turn: 3, cost: '{2}{B}', note: 'First half only' })
  expect(row.A.percentage).toBeCloseTo(100 * paid, 9)
})

it('gives every spell of Karim a number', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks.karim)
  const saved = { id: 'a', timestamp: 0, deckName: '', deckList: '', analysis }
  const report = decision(saved, saved, ESTIMATE_MODEL)
  expect(report.coverage).toBe(11)
  expect(analysis.payableSpells?.skipped).toBe(0)
})

it('a 2.9.1 recipe that stored both halves still opens', async () => {
  const { cards } = await DeckAnalyzer.analyzeDeck(decks.karim)
  const older = cards.map(({ firstHalfOnly, ...card }) =>
    firstHalfOnly ? { ...card, manaCost: `${card.manaCost} // {3}{B}{B}`, cmc: 8 } : card
  )
  const recipe = {
    schema: recipeSchema,
    originalCards: older,
    swaps: [],
    scope: 'main',
    model: 'estimate',
    modelVersion: 'joint-lands-v1',
    producers: [],
    settings: { format: 'modern', playDraw: 'DRAW', showAcceleration: true, customRemovalRate: 0 },
  }
  expect(readControls(JSON.stringify(recipe), cards).settings.playDraw).toBe('DRAW')
  const other = older.map((card, i) => (i ? card : { ...card, quantity: card.quantity + 1 }))
  expect(() => readControls(JSON.stringify({ ...recipe, originalCards: other }), cards)).toThrow()
})
