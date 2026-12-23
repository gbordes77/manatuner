import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { clearCardResolverCache, getResolvedCard } from '../cardResolver'
import { DeckAnalyzer } from '../deckAnalyzer'
import { parseDecklist } from '../deckParser'
import { landService } from '../landService'
import { buildBoard, englishPlan } from '../../utils/compareControls'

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
const ponder = card('Ponder', 'sta', '19', { printed_name: 'Contemplation', edhrec_rank: 60 })
const french = [
  { ...wolf, printed_name: 'Loup embusqué' },
  { ...crypt, printed_name: 'Crypte de sang' },
  card('Shock', 'fdn', '88', { printed_name: 'Choc' }),
  card('Fable of the Mirror-Breaker // Reflection of Kiki-Jiki', 'neo', '141', {
    layout: 'transform',
    card_faces: [
      { name: 'Fable of the Mirror-Breaker', printed_name: 'Fable du brise-miroir' },
      { name: 'Reflection of Kiki-Jiki', printed_name: 'Reflet de Kiki-Jiki' },
    ],
  }),
  card('Summon: Bahamut', 'fin', '1', { printed_name: 'Invocation\u00a0: Bahamut' }),
  card('Contemplation', 'sth', '28', { printed_name: 'Contemplation', edhrec_rank: 9000 }),
  ponder,
]
/** The English card called Contemplation, as a collection returns it. */
const contemplation = card('Contemplation', 'sth', '28')

type Identifier = { name?: string; set?: string; collector_number?: string }
const requests: { path: string; identifiers?: Identifier[] }[] = []

/** Like Scryfall: a collection matches English names or a printing, never a French name. */
beforeEach(() => {
  requests.length = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input))
      if (url.pathname === '/cards/search') {
        requests.push({ path: url.pathname })
        const plain = (text: string) =>
          text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
        const q = url.searchParams.get('q')!
        const exact = [...q.matchAll(/!"([^"]+)"/g)].map((m) => plain(m[1]))
        const words = [...q.matchAll(/\((name:[^)]+)\)/g)].map((group) =>
          [...group[1].matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase())
        )
        const data = french.filter((c) => {
          const { printed_name, card_faces } = c as {
            printed_name?: string
            card_faces?: { printed_name: string }[]
          }
          const printed = printed_name ?? card_faces![0].printed_name
          return (
            exact.includes(plain(printed)) ||
            words.some((group) => group.every((word) => printed.toLowerCase().includes(word)))
          )
        })
        return Response.json({ data }, { status: data.length ? 200 : 404 })
      }
      if (url.pathname !== '/cards/collection') {
        requests.push({ path: url.pathname })
        return Response.json({}, { status: 404 })
      }
      const { identifiers } = JSON.parse(String(init?.body)) as { identifiers: Identifier[] }
      requests.push({ path: url.pathname, identifiers })
      return Response.json({
        data: identifiers.flatMap(
          (id) =>
            [...printings, contemplation, ponder].find((c) =>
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

it('reads a French list without card numbers in two requests', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck(
    '20 Forêt\n4 Crypte de sang\n4 Choc\n4 choc\n4 x loup embusque\n24 Fable du brise-miroir'
  )
  expect(analysis.resolutionIncomplete).toBeFalsy()
  expect(analysis.totalLands).toBe(24)
  expect(analysis.cards.map((c) => [c.name, c.quantity])).toEqual([
    ['Forest', 20],
    ['Blood Crypt', 4],
    ['Shock', 8],
    ['Ambush Wolf', 4],
    ['Fable of the Mirror-Breaker', 24],
  ])
  expect(requests.map((r) => r.path)).toEqual(['/cards/collection', '/cards/search'])
})

it('reads a name shared by both languages in the language of the list', async () => {
  const names = async (list: string) => {
    clearCardResolverCache()
    const analysis = await DeckAnalyzer.analyzeDeck(list)
    return { names: analysis.cards.map((c) => c.name), warnings: analysis.inputWarnings }
  }
  const typed = await names('20 Île\n4 Contemplation\n4 Choc\n32 Loup embusqué')
  expect(typed.names).toEqual(['Island', 'Ponder', 'Shock', 'Ambush Wolf'])
  expect(typed.warnings).toHaveLength(1)
  expect(typed.warnings![0]).toContain('read as Ponder')

  // A card number leaves no doubt, so there is nothing to say.
  const arena = await names(
    '20 Île\n4 Contemplation (STA) 19\n4 Loup embusqué (FDN) 98\n32 Elfes de Llanowar (DAR) 168'
  )
  expect(arena.names).toContain('Ponder')
  expect(arena.warnings).toEqual([])

  const english = await names('20 Island\n4 Contemplation\n36 Ambush Wolf')
  expect(english.names).toContain('Contemplation')
  expect(english.warnings).toEqual([])
})

it('accepts French categories and section names', () => {
  const { entries } = parseDecklist(
    'Deck principal\nCréatures (4)\n4 Loup embusqué\nÉphémères :\n4 Choc\nRituels\nEnchantements\nArtefacts (0)\nTerrains (20)\n20 Forêt\nSide\n2 Contrainte'
  )
  expect(entries.map((entry) => [entry.name, entry.section])).toEqual([
    ['Loup embusqué', 'main'],
    ['Choc', 'main'],
    ['Forest', 'main'],
    ['Contrainte', 'sideboard'],
  ])
})

it('names the cards of a comparison file in English, sideboard swaps included', async () => {
  const plan = {
    originalDeck: 'Deck\n24 Forest\n36 Loup embusqué\n\nSideboard\n4 Choc',
    swaps: [{ cardIn: 'Choc', cardOut: 'Loup embusqué', quantity: 4 }],
  }
  const { deck } = buildBoard(plan)
  const { cards } = await DeckAnalyzer.analyzeDeck(deck)
  const english = englishPlan(plan, cards)
  expect(english.swaps).toEqual([{ cardIn: 'Shock', cardOut: 'Ambush Wolf', quantity: 4 }])
  expect(buildBoard(english).deck).toBe(
    'Deck\n24 Forest\n32 Ambush Wolf\n4 Shock\n\nSideboard\n4 Ambush Wolf'
  )
})

it('finds a name printed with a no-break space, and only that card', async () => {
  const analysis = await DeckAnalyzer.analyzeDeck('24 Forêt\n4 Invocation : Bahamut\n32 Choc')
  expect(analysis.cards.map((c) => c.name)).toEqual(['Forest', 'Summon: Bahamut', 'Shock'])
  expect(requests.map((r) => r.path)).toEqual([
    '/cards/collection',
    '/cards/search',
    '/cards/search',
  ])
})
