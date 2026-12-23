import { act, cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { useAcceleration } from '../../src/contexts/accelerationState'
import { clearCardResolverCache } from '../../src/services/cardResolver'
import { DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { suggestedFormatPreset } from '../../src/utils/deckFormat'
import { stubScryfall } from '../fixtures/offline-scryfall'
import { renderWithProviders } from '../test-utils'

const card = (name: string, standard?: string) => ({
  name,
  mana_cost: '{G}',
  cmc: 1,
  type_line: 'Sorcery',
  layout: 'normal',
  colors: ['G'],
  color_identity: ['G'],
  ...(standard && { legalities: { standard } }),
})
beforeEach(() => {
  clearCardResolverCache()
  stubScryfall([
    card('Legal One', 'legal'),
    card('Legal Two', 'legal'),
    card('Rotated', 'not_legal'),
    card('Banned', 'banned'),
    card('No Data'),
  ])
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it.each([
  ['24 Forest\n36 Legal One', true],
  ['24 Forest\n20 Legal One\n16 Legal Two\n\nSideboard\n15 Legal Two', true],
  ['24 Forest\n35 Legal One\n1 Rotated', false],
  ['24 Forest\n35 Legal One\n1 Banned', false],
  ['24 Forest\n36 Legal One\n\nSideboard\n1 Rotated', false],
  ['24 Forest\n35 Legal One\n1 No Data', false],
  // A two-color fetch land is a Modern land, even with legal spells.
  ['20 Forest\n4 Wooded Foothills\n36 Legal One', false],
  ['60 Forest', false],
])('%s · Standard: %s', async (deck, expected) => {
  expect((await DeckAnalyzer.analyzeDeck(deck)).standardLegal).toBe(expected)
})

it('only a constructed deck size can become Standard', () => {
  expect(suggestedFormatPreset('constructed', true)).toBe('standard')
  expect(suggestedFormatPreset('constructed')).toBe('modern')
  expect(suggestedFormatPreset('limited', true)).toBe('limited')
  expect(suggestedFormatPreset('edh', true)).toBe('casual_edh')
})

it('a Standard deck selects Standard, and a format picked by hand stays', async () => {
  let settings: ReturnType<typeof useAcceleration>
  const Probe = () => {
    settings = useAcceleration()
    return null
  }
  const show = async (deck: string) => (
    <>
      <Probe />
      <CastabilityTab
        analysisResult={await DeckAnalyzer.analyzeDeck(deck)}
        multiplayer={false}
        setMultiplayer={vi.fn()}
      />
    </>
  )
  const { rerender } = renderWithProviders(await show('24 Forest\n36 Legal One'))
  await screen.findByTestId('spell-odds')
  expect(settings!.settings.format).toBe('standard')
  expect(settings!.removalRate).toBe(0.2)
  // Same deck size: the format must still follow the cards.
  rerender(await show('24 Forest\n36 Rotated'))
  expect(settings!.settings.format).toBe('modern')
  act(() => settings!.setFormat('legacy'))
  rerender(await show('24 Forest\n36 Legal One'))
  expect(settings!.settings.format).toBe('legacy')
})
