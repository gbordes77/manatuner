import { cleanup, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { decision, ESTIMATE_MODEL } from '../../src/utils/decision'
import { HEALTH_MODEL } from '../../src/utils/healthScore'
import { realCostFromText } from '../../src/utils/spellCost'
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
const text = (name: string) => cards.find((card) => card.name === name)!.oracle_text

it.each([
  ['Tolarian Terror', 'reduced'],
  ['Cryptic Serpent', 'reduced'],
  ['The Great Henge', 'reduced'],
  ['Murktide Regent', 'reduced'], // Delve
  ['Emry, Lurker of the Loch', 'reduced'], // Affinity
  ['Stoke the Flames', 'reduced'], // Convoke
  ['Kappa Cannoneer', 'reduced'], // Improvise
  ['Hogaak, Arisen Necropolis', 'reduced'], // Convoke, delve on one line
  ['Leyline Binding', 'reduced'], // Behind an ability word
  ['Rift Bolt', 'alternative'],
  ['Skewer the Critics', 'alternative'],
  ['Solitude', 'alternative'],
  ['Quantum Riddler', 'alternative'],
  ['Force of Will', 'alternative'],
  ['Daze', 'alternative'],
  ['Snuff Out', 'alternative'],
  // Cards that help other spells, and ordinary cards.
  ['Chief Engineer', undefined],
  ['Inspiring Statuary', undefined],
  ['Goblin Electromancer', undefined],
  ['Lightning Bolt', undefined],
  ['Counterspell', undefined],
])('%s · %s', (name, expected) => {
  expect(realCostFromText(text(name))).toBe(expected)
})

it.each([
  ['Kicker {4} (You may pay an additional {4} as you cast this spell.)'],
  ['Harmonize {2}{U} (You may cast this card from your graveyard for its harmonize cost.)'],
  ['Plot {1}{R} (You may pay {1}{R} and exile this card from your hand.)'],
  ['As an additional cost to cast this spell, waterbend {5}.'],
  ['Web-slinging {1}{W}'],
  ['Creature spells you cast have convoke, delve and improvise.'],
  ['Spells you cast cost {1} less to cast.'],
  ['Create a token with "This spell costs {2} less to cast."'],
  [undefined],
])('is not a sign of another cost · %s', (oracle) => {
  expect(realCostFromText(oracle)).toBeUndefined()
})

it('David: reduced spells keep their number, leave the score and go last', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks.david)
  const [t1, t2] = [exactTail(60, 20, 7, 1), exactTail(60, 20, 8, 2)]
  // 24 one-mana spells, and Counterspell and Daze at two. Terror and Serpent are out.
  expect(analysis.consistency).toBeCloseTo((24 * t1 + 8 * t2) / 32, 9)
  expect(analysis.healthModel).toBe('payable-spells-v4')
  expect(HEALTH_MODEL).toBe('payable-spells-v4')
  expect(analysis.payableSpells).toMatchObject({
    counted: 32,
    skipped: 0,
    reduced: [
      { name: 'Tolarian Terror', copies: 4 },
      { name: 'Cryptic Serpent', copies: 4 },
    ],
  })
  expect(analysis.colorAccessNotes!.join(' ')).toContain(
    '8 cards left out of the Health Score because their real cost is lower than the printed one: 4 Tolarian Terror, 4 Cryptic Serpent.'
  )
  renderWithProviders(
    <CastabilityTab analysisResult={analysis} multiplayer={false} setMultiplayer={vi.fn()} />
  )
  const rows = within(await screen.findByTestId('spell-odds')).getAllByRole('listitem')
  const names = rows.map((row) => row.querySelector('strong')!.textContent)
  expect(names.slice(-3)).toEqual(
    expect.arrayContaining(['Daze', 'Tolarian Terror', 'Cryptic Serpent'])
  )
  const terror = rows[names.indexOf('Tolarian Terror')]
  expect(terror.textContent).toContain('Real cost is lower')
  expect(terror.textContent).toContain('Realistic: 8%')
  const saved = { id: 'a', timestamp: 0, deckName: '', deckList: '', analysis }
  const row = decision(saved, saved, ESTIMATE_MODEL).rows.find((r) => r.name === 'Tolarian Terror')!
  expect(row).toMatchObject({ note: 'Real cost is lower', lowPriority: true })
})

it('Natsuki: spells with another payment still count, but no longer lead the list', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks.natsuki)
  const [t1, t2, t3] = [1, 2, 3].map((turn) => exactTail(60, 20, 6 + turn, turn))
  expect(analysis.consistency).toBeCloseTo((20 * t1 + 12 * t2 + 8 * t3) / 40, 9)
  expect(analysis.payableSpells).toMatchObject({ counted: 40, reduced: [] })
  renderWithProviders(
    <CastabilityTab analysisResult={analysis} multiplayer={false} setMultiplayer={vi.fn()} />
  )
  const rows = within(await screen.findByTestId('spell-odds')).getAllByRole('listitem')
  expect(rows.slice(-2).map((row) => row.querySelector('strong')!.textContent)).toEqual([
    'Rift Bolt',
    'Skewer the Critics',
  ])
  expect(rows.at(-1)!.textContent).toContain('Can be cast another way')
})

it('a deck of reduced spells has no score, which is not a zero', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck('20 Island\n40 Tolarian Terror')
  expect(analysis.consistencyUnavailable).toBe(true)
  expect(analysis.payableSpells?.average).toBeNull()
  expect(analysis.colorAccessNotes!.join(' ')).toContain('Health Score unavailable')
})

it('a marked commander stays first, even with a reduced cost', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '1 Emry, Lurker of the Loch *CMDR*\n40 Island\n30 Counterspell\n29 Consider'
  )
  renderWithProviders(
    <CastabilityTab analysisResult={analysis} multiplayer={false} setMultiplayer={vi.fn()} />
  )
  const [first] = within(await screen.findByTestId('spell-odds')).getAllByRole('listitem')
  expect(first.textContent).toContain('Emry')
  expect(first.textContent).toContain('Real cost is lower')
})
