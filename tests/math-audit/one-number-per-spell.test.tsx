import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { decision } from '../../src/utils/decision'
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

const record = async (deckList: string) => {
  const analysis = await DeckAnalyzer.analyzeDeck(deckList)
  return { id: 'a', timestamp: 0, deckName: '', deckList, analysis }
}
const compare = async (deckList: string) => {
  const saved = await record(deckList)
  return { saved, report: decision(saved, saved, 'joint-lands-v1') }
}

it.each(['leo', 'sarah', 'karim', 'natsuki', 'david', 'atraxa', 'partners'] as const)(
  'the list and Compare show the same number for every spell · %s',
  async (key) => {
    const { saved, report } = await compare(decks[key])
    renderWithProviders(
      <CastabilityTab
        analysisResult={saved.analysis}
        multiplayer={false}
        setMultiplayer={vi.fn()}
      />
    )
    const list = await screen.findByTestId('spell-odds')
    // Ramp detection finishes in a second pass. "lands only" then repeats the base number.
    await waitFor(() => expect(list.textContent).not.toContain('Loading'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    const shown = new Map<string, string>()
    for (const row of within(list).getAllByRole('listitem')) {
      const name = row.querySelector('strong')!.textContent!
      const landsOnly = row.textContent!.match(/lands only (\S+%)/)?.[1]
      const main = within(row).queryByTestId('mana-estimate')
      shown.set(name, landsOnly ?? main?.textContent?.replace('Realistic: ', '') ?? 'none')
    }
    expect(report.rows.length).toBeGreaterThan(9)
    for (const { name, A } of report.rows) {
      const p = A.percentage
      const expected =
        p === undefined
          ? 'none'
          : p > 0 && p < 0.5
            ? '<1%'
            : p < 100 && p >= 99.5
              ? '>99%'
              : `${Math.round(p)}%`
      expect(`${name} ${shown.get(name)}`).toBe(`${name} ${expected}`)
    }
  },
  60_000
)

it('Compare no longer counts the late lands of Sarah and Karim', async () => {
  const sarah = (await compare(decks.sarah)).report
  const karim = (await compare(decks.karim)).report
  const odds = (report: typeof sarah, name: string) =>
    report.rows.find((row) => row.name === name)!.A.percentage!
  // Dimir: 8 Swamp are the only black sources that work on turn one.
  expect(odds(sarah, 'Cut Down')).toBeCloseTo(100 * exactTail(60, 8, 7, 1), 9)
  // Rakdos: 4 Blood Crypt, 4 Blackcleave Cliffs, 4 Blightstep Pathway and 5 Swamp.
  expect(odds(karim, 'Thoughtseize')).toBeCloseTo(100 * exactTail(60, 17, 7, 1), 9)
})

it('covers creature-only lands, hybrid costs, X costs and more than two colors', async () => {
  const { report } = await compare(decks.atraxa)
  expect(report.coverage).toBeGreaterThanOrEqual(report.rows.length - 1)
})
