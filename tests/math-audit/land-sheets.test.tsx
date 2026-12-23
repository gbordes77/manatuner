/**
 * Lands read from their cards, from the pasted list to the number on screen (2.11.0).
 * Expected values are closed forms or plain counts, written without the engine.
 */
import { cleanup, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { computeColorDeltas } from '../../src/components/analyzer/karstenDeltas'
import texts from '../../src/services/__tests__/fixtures/landTexts.json'
import { DeckAnalyzer, type DeckCard } from '../../src/services/deckAnalyzer'
import { landsOnlyOdds } from '../../src/services/payableSpells'
import { decision } from '../../src/utils/decision'
import { sameCards } from '../../src/utils/spellCost'
import { stubScryfall } from '../fixtures/offline-scryfall'
import { renderWithProviders } from '../test-utils'
import { choose, exactTail } from './oracle'

vi.mock('../../src/components/CardImageTooltip', () => ({
  CardImageTooltip: ({ children }: { children: React.ReactNode }) => children,
}))

const spell = (name: string, mana_cost: string, type_line: string, more = {}) => {
  const generic = Number(mana_cost.match(/\{(\d+)\}/)?.[1] ?? 0)
  const pips = mana_cost.match(/\{[WUBRG]\}/g) ?? []
  const colors = [...new Set(pips.map((pip) => pip[1]))]
  return {
    name,
    mana_cost,
    type_line,
    cmc: generic + pips.length,
    colors,
    layout: 'normal',
    ...more,
  }
}
const cards = [
  ...texts.map((face) => ({ ...face, layout: 'normal' })),
  // Two faces: Scryfall leaves the main text empty and keeps it on each face.
  {
    name: 'Midgar, City of Mako // Reactor Raid',
    layout: 'adventure',
    type_line: 'Land — Town // Sorcery — Adventure',
    produced_mana: ['B'],
    card_faces: [
      texts.find((face) => face.name === 'Midgar, City of Mako')!,
      { name: 'Reactor Raid', type_line: 'Sorcery — Adventure', oracle_text: '' },
    ],
  },
  {
    name: 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time',
    layout: 'transform',
    cmc: 4,
    type_line: 'Legendary Creature — God // Land',
    produced_mana: ['U'],
    card_faces: [
      {
        name: 'Ojer Pakpatiq, Deepest Epoch',
        mana_cost: '{2}{U}{U}',
        type_line: 'Legendary Creature — God',
      },
      { name: 'Temple of Cyclical Time', type_line: 'Land', oracle_text: '{T}: Add {U}.' },
    ],
  },
  {
    name: 'Growing Rites of Itlimoc // Itlimoc, Cradle of the Sun',
    layout: 'transform',
    cmc: 3,
    type_line: 'Legendary Enchantment // Legendary Land',
    card_faces: [
      {
        name: 'Growing Rites of Itlimoc',
        mana_cost: '{2}{G}',
        type_line: 'Legendary Enchantment',
      },
      { name: 'Itlimoc, Cradle of the Sun', type_line: 'Legendary Land' },
    ],
  },
  spell('The One Ring', '{4}', 'Legendary Artifact'),
  spell('Counterspell', '{U}{U}', 'Instant'),
  spell('Requiting Hex', '{B}', 'Instant'),
  spell('Lightning Bolt', '{R}', 'Instant'),
  spell('Goblin Guide', '{R}', 'Creature — Goblin Scout'),
  spell('Seasoned Cryomancer', '{1}{U}{U}', 'Creature — Human Wizard'),
]
beforeEach(() => {
  stubScryfall(cards)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const analyze = (list: string) => DeckAnalyzer.analyzeDeck(list)
/** Odds of a printed cost with these lands in 60 cards. The rest never matters. */
async function odds(lands: string, manaCost: string, more: Partial<DeckCard> = {}) {
  const count = lands.split('\n').reduce((sum, line) => sum + parseInt(line), 0)
  const { cards } = await analyze(`${lands}\n${60 - count} Lightning Bolt`)
  return landsOnlyOdds(cards)({ manaCost, ...more })!.probability
}
const none = (count: number, seen: number) =>
  Number(choose(60 - count, seen)) / Number(choose(60, seen))

describe('odds that can be checked by hand', () => {
  it('keeps the reference: Counterspell with 20 Islands', async () => {
    expect(await odds('20 Island', '{U}{U}')).toBeCloseTo(0.8242, 4)
  })

  it.each([
    ['24 Azorius Chancery', '{W}', 'enters tapped'],
    ['24 Evolving Wilds', '{W}', 'finds nothing without a basic land'],
    ['24 Maze of Ith', '{1}', 'makes no mana'],
    ['24 Mystic Gate', '{W}', 'needs mana from another land'],
    ['24 Cabal Coffers', '{B}', 'needs mana from another land'],
    ['24 Thriving Isle', '{U}', 'enters tapped'],
    ['24 Grand Coliseum', '{1}', 'enters tapped'],
    ['24 Treetop Village', '{G}', 'enters tapped'],
    ['24 Sandstone Needle', '{R}', 'enters tapped, even with two mana'],
    ['24 Haven of the Spirit Dragon', '{U}', 'only pays for Dragons'],
    ['24 Midgar, City of Mako', '{B}', 'enters tapped'],
  ])('%s never pay %s on turn one: %s', async (lands, cost) => {
    expect(await odds(lands, cost)).toBe(0)
  })

  it('counts a slow search land from the next turn, for the basics of the deck', async () => {
    const lands = '12 Evolving Wilds\n12 Plains'
    expect(await odds(lands, '{W}')).toBeCloseTo(1 - none(12, 7), 12)
    expect(await odds(lands, '{U}')).toBe(0)
  })

  it('gives Multiversal Passage any color at once', async () => {
    expect(await odds('24 Multiversal Passage', '{G}')).toBeCloseTo(1 - none(24, 7), 12)
  })

  it('lets a search land make every color of the lands it can find', async () => {
    const lands = '4 Polluted Delta\n4 Steam Vents\n12 Swamp'
    expect(await odds(lands, '{R}')).toBeCloseTo(1 - none(8, 7), 12)
    expect(await odds(lands, '{B}')).toBeCloseTo(1 - none(16, 7), 12)
    // No Plains and no land with that type: Marsh Flats only finds the Swamps.
    expect(await odds('4 Marsh Flats\n12 Swamp', '{W}')).toBe(0)
  })

  it('keeps reserved mana for the right spells', async () => {
    const lands = '4 Rockface Village\n16 Mountain'
    const creature = { typeLine: 'Creature — Goblin Scout', isCreature: true }
    expect(await odds(lands, '{R}', { typeLine: 'Instant' })).toBeCloseTo(1 - none(16, 7), 12)
    expect(await odds(lands, '{R}', creature)).toBeCloseTo(1 - none(20, 7), 12)
  })

  it('takes one land per color, even with two mana each', async () => {
    // Needle on turn one, then two red. The Woodlot of the second color would arrive tapped.
    expect(await odds('12 Sandstone Needle', '{1}{R}')).toBeCloseTo(1 - none(12, 7), 12)
    expect(await odds('12 Sandstone Needle\n12 Thriving Isle', '{R}{U}')).toBe(0)
  })

  it('makes a bounce land cost one more land drop', async () => {
    // Turn 1 Archive, turn 2 Chancery and the Archive comes back, turn 3 Archive, tapped again.
    const tapped = '12 Azorius Chancery\n12 Meticulous Archive'
    expect(await odds(tapped, '{1}{W}{U}')).toBe(0)
    expect(await odds('12 Azorius Chancery\n12 Island', '{1}{U}')).toBeCloseTo(
      exactTail(60, 12, 8, 2),
      12
    )
  })

  it('unlocks the colors of Tainted Isle with a Swamp, as for a Verge', async () => {
    expect(await odds('4 Tainted Isle\n10 Swamp', '{U}')).toBe(0)
    const both = 1 - none(4, 8) - none(10, 8) + none(14, 8)
    expect(await odds('4 Tainted Isle\n10 Swamp', '{1}{U}')).toBeCloseTo(both, 12)
  })
})

describe('the card you put in your deck decides', () => {
  const list = `20 Island
4 The One Ring
4 Ojer Pakpatiq, Deepest Epoch
4 Growing Rites of Itlimoc
4 Counterspell
24 Lightning Bolt`

  it('reads an artifact and transforming cards as spells', async () => {
    const analysis = await analyze(list)
    expect(analysis.totalLands).toBe(20)
    const read = (name: string) => analysis.cards.find((card) => card.name === name)
    expect(read('The One Ring')).toMatchObject({ isLand: false, manaCost: '{4}' })
    expect(read('Ojer Pakpatiq, Deepest Epoch')).toMatchObject({
      isLand: false,
      manaCost: '{2}{U}{U}',
      isCreature: true,
    })
    expect(read('Growing Rites of Itlimoc')).toMatchObject({ isLand: false, manaCost: '{2}{G}' })
    const counterspell = landsOnlyOdds(analysis.cards)({ manaCost: '{U}{U}' })!.probability
    expect(counterspell).toBeCloseTo(exactTail(60, 20, 8, 2), 12)
  })

  it('still opens a file saved when they were lands', async () => {
    const { cards } = await analyze(list)
    const older = cards.map(({ typeLine, ...card }) =>
      card.name === 'Ojer Pakpatiq, Deepest Epoch'
        ? {
            ...card,
            name: 'Ojer Pakpatiq, Deepest Epoch // Temple of Cyclical Time',
            isLand: true,
            isCreature: undefined,
            manaCost: '',
            cmc: 0,
            colors: [],
            producedMana: ['U'],
          }
        : card.isLand
          ? { ...card, producedMana: [], landMetadata: { name: card.name } }
          : card
    )
    expect(sameCards(JSON.parse(JSON.stringify(older)), cards)).toBe(true)
    const other = older.map((card, i) => (i ? card : { ...card, quantity: 21 }))
    expect(sameCards(other, cards)).toBe(false)
  })
})

describe('advice built on the same sheets', () => {
  // The lands of a list from the MTGO Standard Challenge of 2026-12-22.
  const dimir = `4 Gloomlake Verge
3 Swamp
2 Restless Reef
2 Shipwreck Marsh
4 Multiversal Passage
4 Watery Grave
3 Undercity Sewers
1 Island
2 Marsh Flats
4 Requiting Hex
4 Seasoned Cryomancer
27 Counterspell`

  it('counts any land that can make a color, search lands included', async () => {
    const { colorDistribution } = await analyze(dimir)
    // Marsh Flats finds a Swamp, a Watery Grave or an Undercity Sewers, all of them black or blue.
    expect(colorDistribution).toMatchObject({ U: 22, B: 24, W: 4 })
  })

  it('no longer asks for blue sources that are already there', async () => {
    const analysis = await analyze(dimir.replace('2 Marsh Flats\n', '2 Swamp\n'))
    const blue = computeColorDeltas(analysis).find((delta) => delta.color === 'U')!
    expect(blue.actual).toBe(20)
  })

  it('refuses to compare an analysis saved with the older sheets', async () => {
    const analysis = await analyze(dimir)
    const record = { id: 'a', timestamp: 0, deckName: '', deckList: dimir, analysis }
    const saved = { ...record, analysis: { ...analysis, healthModel: 'payable-spells-v2' } }
    expect(decision(record, record, 'joint-lands-v1').coverage).toBe(3)
    const report = decision(saved, record, 'joint-lands-v1')
    expect(report.coverage).toBe(0)
    expect(report.rows[0].A.reason).toMatch(/analyze it again/)
  })
})

describe('what the player is told', () => {
  const show = async (list: string) => {
    renderWithProviders(
      <CastabilityTab
        analysisResult={await analyze(list)}
        multiplayer={false}
        setMultiplayer={vi.fn()}
      />
    )
    await waitFor(() => expect(screen.getByTestId('castability-method')).toBeTruthy())
  }

  it('names each land it simplifies, and why', async () => {
    await show('4 Exotic Orchard\n4 Dedicated Commons\n16 Mountain\n36 Lightning Bolt')
    expect(screen.getAllByTestId('land-limit').map((line) => line.textContent)).toEqual([
      "Exotic Orchard · Assumes that an opponent's land makes the color you need.",
      'Dedicated Commons · Counts as tapped: it needs a planeswalker in play.',
    ])
  })

  it('stays silent when every land is fully read', async () => {
    await show('4 Steam Vents\n4 Evolving Wilds\n16 Mountain\n36 Lightning Bolt')
    expect(screen.queryAllByTestId('land-limit')).toEqual([])
  })
})
