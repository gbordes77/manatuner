import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { landsOnlyOdds } from '../../src/services/payableSpells'
import { cheapestModeCost, costNotes, sameCards } from '../../src/utils/spellCost'
import cards from '../fixtures/scryfall-personas.json'
import decks from '../fixtures/persona-decks.json'
import { stubScryfall } from '../fixtures/offline-scryfall'
import { renderWithProviders } from '../test-utils'
import { exactTail } from './oracle'

vi.mock('../../src/components/CardImageTooltip', () => ({
  CardImageTooltip: ({ children }: { children: React.ReactNode }) => children,
}))
beforeEach(() => {
  stubScryfall()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const spree = (...modes: string[]) =>
  ['Spree (Choose one or more additional costs.)', ...modes.map((m) => `+ ${m} — Effect.`)].join(
    '\n'
  )

// Costs read on Scryfall, 2026-12-23.
it.each([
  ['Phantom Interference', '{U}', ['{3}', '{1}'], '{1}{U}'],
  ['Three Steps Ahead, fewer colors at equal price', '{U}', ['{1}{U}', '{3}', '{2}'], '{2}{U}'],
  ['Final Showdown', '{W}', ['{1}', '{1}', '{3}{W}{W}'], '{1}{W}'],
  ['Great Train Heist', '{R}', ['{2}{R}', '{2}', '{R}'], '{R}{R}'],
  ['Insatiable Avarice', '{B}', ['{2}', '{B}{B}'], '{2}{B}'],
  ['One Last Job', '{2}{W}', ['{2}', '{1}', '{1}'], '{3}{W}'],
  ['Shifting Grift', '{U}{U}', ['{2}', '{1}', '{1}'], '{1}{U}{U}'],
])('%s', (_, printed, modes, expected) => {
  expect(cheapestModeCost(printed, spree(...modes))).toBe(expected)
})

it.each([
  // Tiered always has a free mode, and kicker or escalate can be left out.
  ['Tiered (Choose one additional cost.)\n• Fire — {0} — Deal 1 damage.\n• Fira — {2} — Deal 2.'],
  ['Kicker {4} (You may pay an additional {4} as you cast this spell.)'],
  ['Escalate {1} (Pay this cost for each mode chosen beyond the first.)'],
  ['Whenever you cast a spell with spree, draw a card.'],
  [undefined],
])('keeps the printed cost · %s', (oracle) => {
  expect(cheapestModeCost('{R}', oracle)).toBeUndefined()
})

it('a Spree spell is judged on the turn it can really be cast', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '20 Island\n4 Phantom Interference\n36 Counterspell'
  )
  const spell = analysis.cards.find((card) => card.name === 'Phantom Interference')!
  expect(spell).toMatchObject({ manaCost: '{1}{U}', cmc: 2, cheapestMode: true })
  expect(costNotes(spell)).toEqual(['Cheapest mode'])
  const odds = landsOnlyOdds(analysis.cards)(spell)!
  expect(odds.turn).toBe(2)
  // Two Islands among the eight cards seen on turn two.
  expect(odds.probability).toBeCloseTo(exactTail(60, 20, 8, 2), 9)
})

it("Sarah's row shows the cost with its mode, turn two and the reason", async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks.sarah)
  renderWithProviders(
    <CastabilityTab analysisResult={analysis} multiplayer={false} setMultiplayer={vi.fn()} />
  )
  const rows = within(await screen.findByTestId('spell-odds')).getAllByRole('listitem')
  const row = rows.find((item) => item.textContent!.includes('Phantom Interference'))!
  expect(row.textContent).toContain('Cheapest mode')
  expect(row.textContent).toContain('T2')
  // An independent simulation of this deck gives 86.9%.
  expect(within(row).getByTestId('mana-estimate').textContent).toContain('87%')
  expect(screen.getByText(/have Spree: they must pay for at least one mode/)).toBeTruthy()
})

it('a recipe saved before this change still opens, and another deck does not', async () => {
  const { cards: deck } = await DeckAnalyzer.analyzeDeck(decks.sarah)
  const saved = deck.map(({ cheapestMode, ...card }) =>
    cheapestMode ? { ...card, manaCost: '{U}', cmc: 1 } : card
  )
  expect(sameCards(saved, deck)).toBe(true)
  expect(sameCards(saved.slice(1), deck)).toBe(false)
})

it('the fixture is a real Spree card', () => {
  expect(cards.find((card) => card.name === 'Phantom Interference')!.oracle_text).toMatch(/^Spree/)
})
