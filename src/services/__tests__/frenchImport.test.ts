import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clearCardResolverCache, getResolvedCard } from '../cardResolver'
import { DeckAnalyzer } from '../deckAnalyzer'
import { parseDecklist } from '../deckParser'
import { landService } from '../landService'

const card = (name: string, set: string, collector_number: string, extra = {}) => ({
  id: name,
  name,
  set,
  collector_number,
  type_line: 'Creature — Wolf',
  layout: 'normal',
  cmc: 3,
  mana_cost: '{2}{G}',
  colors: ['G'],
  color_identity: ['G'],
  ...extra,
})
const wolf = card('Ambush Wolf', 'fdn', '98')
const crypt = card('Blood Crypt', 'rna', '245', {
  type_line: 'Land — Swamp Mountain',
  oracle_text: '',
  mana_cost: '',
  cmc: 0,
  colors: [],
  produced_mana: ['B', 'R'],
})
const printings = [wolf, crypt, card('Llanowar Elves', 'dom', '168')]

type Identifier = { name?: string; set?: string; collector_number?: string }
const requests: { path: string; identifiers?: Identifier[] }[] = []

/** Like Scryfall: a collection matches English names or a printing, never a French name. */
beforeEach(() => {
  requests.length = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname !== '/cards/collection') {
        requests.push({ path: url.pathname })
        return Response.json({}, { status: 404 })
      }
      const { identifiers } = JSON.parse(String(init?.body)) as { identifiers: Identifier[] }
      requests.push({ path: url.pathname, identifiers })
      return Response.json({
        data: identifiers.flatMap(
          (id) =>
            printings.find((c) =>
              id.name
                ? c.name.toLowerCase() === id.name.toLowerCase()
                : c.set === id.set && c.collector_number === id.collector_number
            ) ?? []
        ),
      })
    })
  )
})
afterEach(() => {
  clearCardResolverCache()
  vi.unstubAllGlobals()
})

it('reads French basic lands, with or without accents and set codes', () => {
  const { entries } = parseDecklist(
    [
      '1 Forêt (FDN) 280',
      '1 foret',
      '1 Île',
      '1 Ile',
      '1 Plaine',
      '1 Marais',
      '1 Montagne',
      '1 Forêt'.normalize('NFD'),
      '1 Île enneigée',
      '1 Lande',
    ].join('\n')
  )
  expect(entries.map((entry) => entry.name)).toEqual([
    'Forest',
    'Forest',
    'Island',
    'Island',
    'Plains',
    'Swamp',
    'Mountain',
    'Forest',
    'Snow-Covered Island',
    'Wastes',
  ])
})

it('reads French section headers', () => {
  const { entries } = parseDecklist(
    'Commandant\n1 Ambush Wolf\n\nDeck\n4 Shock\n\nRéserve\n2 Duress\n\nCompagnon\n1 Lurrus'
  )
  expect(entries.map((entry) => entry.section)).toEqual([
    'commander',
    'main',
    'sideboard',
    'companion',
  ])
})

it('resolves a French Arena export by set and number, without one request per card', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    'Deck\n24 Forêt (FDN) 280\n4 Loup embusqué (FDN) 98\n32 Elfes de Llanowar (DAR) 168'
  )
  expect(analysis.resolutionIncomplete).toBeFalsy()
  expect(analysis.consistencyUnavailable).toBe(false)
  expect(analysis.totalLands).toBe(24)
  expect(analysis.cards.map((c) => [c.name, c.quantity])).toEqual([
    ['Forest', 24],
    ['Ambush Wolf', 4],
    ['Llanowar Elves', 32],
  ])
  expect(getResolvedCard('Ambush Wolf')?.data?.name).toBe('Ambush Wolf')
  expect(requests.map((r) => r.path)).toEqual(['/cards/collection', '/cards/collection'])
})

it('gives a French dual land its reviewed record', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '20 Montagne\n4 Crypte de sang (RNA) 245\n36 Ambush Wolf'
  )
  const land = analysis.cards.find((c) => c.name === 'Blood Crypt')
  expect(land?.landMetadata).toEqual(landService.getLandSync('Blood Crypt'))
})

it('keeps the name in charge when it is known, whatever the printing says', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck('24 Forest\n36 Ambush Wolf (DOM) 168')
  expect(analysis.cards.some((c) => c.name === 'Llanowar Elves')).toBe(false)
  expect(analysis.cards.find((c) => c.name === 'Ambush Wolf')?.quantity).toBe(36)
  expect(requests).toHaveLength(1)
})

it('still reports a card that neither its name nor its printing identifies', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '24 Forêt\n32 Ambush Wolf\n4 Carte inventée (FDN) 999'
  )
  expect(analysis.resolutionIncomplete).toBe(true)
  expect(analysis.inputWarnings?.join()).toContain('Carte inventée')
})
