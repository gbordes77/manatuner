import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AnalysisTab } from '../../src/components/analyzer/AnalysisTab'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { QuickVerdict } from '../../src/components/analyzer/QuickVerdict'
import {
  computeColorDeltas,
  summarizeColorDeltas,
} from '../../src/components/analyzer/karstenDeltas'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { stubScryfall } from '../fixtures/offline-scryfall'
import decks from '../fixtures/persona-decks.json'
import { renderWithProviders } from '../test-utils'

beforeEach(() => {
  stubScryfall()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('an excellent score never comes with an advice to add lands', async () => {
  const leo = await DeckAnalyzer.analyzeDeck(decks.leo)
  expect(leo.rating).toBe('excellent')
  expect(leo.landRatio).toBeLessThan(0.35)
  expect(leo.recommendations.join(' ')).not.toMatch(/adding more lands/)
  const short = await DeckAnalyzer.analyzeDeck(
    decks.leo.replace('20 Mountain', '14 Mountain') + '\n6 Lightning Bolt'
  )
  expect(short.rating).not.toBe('excellent')
  expect(short.recommendations.join(' ')).toMatch(/adding more lands/)
})

it('Analysis keeps two sub-tabs and opens on Probabilities', async () => {
  render(
    <AnalysisTab analysisResult={await DeckAnalyzer.analyzeDeck(decks.sarah)} isMobile={false} />
  )
  const tabs = screen.getAllByRole('tab')
  expect(tabs.map((tab) => tab.textContent)).toEqual(['Probabilities', 'Recommendations'])
  expect(tabs[0].getAttribute('aria-selected')).toBe('true')
})

it('exact mode names its column Exact, and the method matches the order shown', async () => {
  renderWithProviders(
    <CastabilityTab
      analysisResult={await DeckAnalyzer.analyzeDeck(decks.leo)}
      multiplayer={false}
      setMultiplayer={vi.fn()}
    />
  )
  const legend = screen.getByTestId('castability-legend')
  expect(legend.textContent).toContain('Realistic')
  expect(screen.getByTestId('castability-method').textContent).not.toContain('listed first')
  fireEvent.click(screen.getByText('Settings', { selector: 'button' }))
  fireEvent.click(screen.getByText('Exact goldfish potential', { selector: 'button' }))
  expect(legend.textContent).toContain('Exact')
  expect(legend.textContent).not.toContain('Realistic')
})

it.each([
  ['sarah', 'Every color has enough lands (Karsten target).'],
  [
    'natsuki',
    'Eidolon of the Great Revel sets a Karsten target of 21 sources (Red), out of reach with 20 lands. You have 20.',
  ],
] as const)('%s can ask what a Karsten target is, on the spot', async (key, sentence) => {
  const analysis = await DeckAnalyzer.analyzeDeck(decks[key])
  render(
    <QuickVerdict
      analysisResult={analysis}
      manabaseVerdict={summarizeColorDeltas(computeColorDeltas(analysis))}
    />
  )
  expect(screen.getByTestId('quick-verdict').textContent).toContain(sentence)
  expect(screen.getByTestId('verdict-method').textContent).toContain(
    'Karsten targets count the lands'
  )
  fireEvent.click(screen.getByLabelText('What is a Karsten target?'))
  expect((await screen.findByRole('tooltip')).textContent).toContain(
    'cast your spells of that color'
  )
})
