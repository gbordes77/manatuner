import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { QuickVerdict } from '../../src/components/analyzer/QuickVerdict'
import {
  computeColorDeltas,
  summarizeColorDeltas,
} from '../../src/components/analyzer/karstenDeltas'
import { DeckAnalyzer, type AnalysisResult } from '../../src/services/deckAnalyzer'
import { clearCardResolverCache } from '../../src/services/cardResolver'
import { analyzeOracleForMana, manaProducerService } from '../../src/services/manaProducerService'
import cards from '../fixtures/scryfall-personas.json'
import decks from '../fixtures/persona-decks.json'
import { stubScryfall } from '../fixtures/offline-scryfall'

let fetchMock: ReturnType<typeof stubScryfall>
beforeEach(() => {
  clearCardResolverCache()
  fetchMock = stubScryfall()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const text = (name: string) => cards.find((card) => card.name === name)!.oracle_text!
const verdict = (analysis: AnalysisResult) =>
  render(
    <MemoryRouter>
      <QuickVerdict
        analysisResult={analysis}
        manabaseVerdict={summarizeColorDeltas(computeColorDeltas(analysis))}
      />
    </MemoryRouter>
  )
const withBolt = decks.partners.replace('1 Prismatic Omen', '1 Lightning Bolt')

it('a card outside the identity is named and never drives the color advice', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(withBolt)
  expect(analysis.commanderIdentity).toEqual({
    allowed: ['W', 'U', 'B', 'G'],
    conflicts: ['Lightning Bolt'],
  })
  expect(computeColorDeltas(analysis).map((delta) => delta.color)).not.toContain('R')
  expect(analysis.recommendations.join(' ')).not.toContain('5 colors')
  verdict(analysis)
  expect(screen.getByTestId('commander-verdict').textContent).toBe(
    'Commander · 98 library cards · 2 commanders'
  )
  expect(screen.getByTestId('identity-conflicts').textContent).toBe(
    "Outside your commander's colors: Lightning Bolt"
  )
  expect(screen.getByTestId('quick-verdict').textContent).not.toContain('Red needs')
  expect(screen.getByTestId('priority-source-deficit').textContent).toMatch(
    /^Your colors ask for \d+ sources.*Your 40 lands give \d+/
  )
})

it('the identity check sends no request of its own', async () => {
  await DeckAnalyzer.analyzeDeck(withBolt)
  const urls = fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname)
  expect(new Set(urls)).toEqual(new Set(['/cards/collection']))
  expect(urls.length).toBeLessThanOrEqual(2)
})

it('a legal Commander deck shows its zones and no conflict', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks.atraxa)
  expect(analysis.commanderIdentity?.conflicts).toEqual([])
  verdict(analysis)
  expect(screen.getByTestId('commander-verdict').textContent).toBe(
    'Commander · 99 library cards · 1 commander'
  )
  expect(screen.queryByTestId('identity-conflicts')).toBeNull()
  // Three colors lack sources at once: one sentence for all of them.
  const advice = screen.getByTestId('priority-source-deficit').textContent!
  expect(advice).toContain('White, Blue, Green: 17 sources short in total (Karsten targets).')
  expect(advice).toMatch(/\d+ of your 43 lands make one color at most/)
})

it('an unverified pair keeps every color, and a deck without a commander is unchanged', async () => {
  // Atraxa has no partner ability, so the pair cannot be verified.
  const unknown = await DeckAnalyzer.analyzeDeck(
    withBolt.replace('1 Tymna the Weaver *CMDR*', "1 Atraxa, Praetors' Voice *CMDR*")
  )
  expect(unknown.commanderIdentity).toBeUndefined()
  expect(computeColorDeltas(unknown).map((delta) => delta.color)).toContain('R')
  cleanup()
  const plain = await DeckAnalyzer.analyzeDeck('20 Island\n4 Lightning Bolt\n36 Counterspell')
  expect(plain.commanderIdentity).toBeUndefined()
  expect(computeColorDeltas(plain).map((delta) => delta.color)).toContain('R')
  verdict(plain)
  expect(screen.queryByTestId('commander-verdict')).toBeNull()
})

it.each([
  ['Farseek', ['W', 'U', 'B', 'R'], 1],
  ["Nature's Lore", ['G'], 0],
  ['Three Visits', ['G'], 0],
  ['Skyshroud Claim', ['G'], 0],
  ['Wood Elves', ['G'], 0],
])('%s is ramp for the named basic types only', async (name, colors, delay) => {
  expect(analyzeOracleForMana(text(name))).toMatchObject({
    type: 'LAND_RAMP',
    producesAny: false,
    colorLetters: colors,
    delay,
  })
  const producer = await manaProducerService.getProducer(name)
  const mask = colors.reduce((bits, color) => bits | (1 << 'WUBRGC'.indexOf(color)), 0)
  expect(producer).toMatchObject({ producesMask: mask, producesAny: false, delay })
})

it.each([
  [text('Land Grant')],
  [text('Safewright Quest')],
  ['Target player searches their library for a Forest card, puts it onto the battlefield.'],
  [
    'When this creature enters, if an opponent controls more lands than you, you may search your library for a Plains card, put it onto the battlefield, then shuffle.',
  ],
  ['Search your library for a Forest card and put it into your graveyard.'],
])('is not our ramp · %s', (oracle) => {
  expect(analyzeOracleForMana(oracle).type).toBeNull()
})

it('the Atraxa example counts its three typed land searches', async () => {
  const { cards: deck } = await DeckAnalyzer.analyzeDeck(decks.atraxa)
  const producers = await Promise.all(
    deck.filter((c) => !c.isLand).map((c) => manaProducerService.getProducer(c.name))
  )
  const names = producers.map((producer) => producer?.name)
  for (const name of ['Farseek', "Nature's Lore", 'Three Visits', 'Cultivate'])
    expect(names).toContain(name)
})
