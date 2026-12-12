import { afterEach, expect, it, vi } from 'vitest'
import { clearCardResolverCache, DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { clearLandDataCache } from '../../src/services/scryfall'
import { analysisTextReport } from '../../src/utils/analysisText'

afterEach(() => {
  vi.unstubAllGlobals()
  clearCardResolverCache()
  clearLandDataCache()
})

function metadata(name: string, mana_cost: string) {
  const card = { name, mana_cost, cmc: 1, type_line: 'Instant', layout: 'normal' }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      const entry = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy')
      if (url.pathname === '/cards/collection') return Response.json({ data: [card] })
      return Response.json(entry === name ? card : {}, { status: entry === name ? 200 : 404 })
    })
  )
}

it('F08 shows blue demand without a source and never shows white or green as 100% access', async () => {
  metadata('Opt', '{U}')
  const analysis = await DeckAnalyzer.analyzeDeck('1 Plains\n55 Forest\n4 Opt')
  const txt = analysisTextReport(analysis, 'Missing Blue')
  expect(txt).toContain('U (Required, 0 sources): T1 0.00%')
  expect(txt).toContain('W (Not required, 1 source): T1 —')
  expect(txt).toContain('G (Not required, 55 sources): T1 —')
})

it('F08 counts a source of either hybrid color once and keeps fixed pips separate', async () => {
  metadata('Test Spell', '{W}{W/U}')
  const analysis = await DeckAnalyzer.analyzeDeck(
    '12 Plains\n12 Hallowed Fountain\n32 Forest\n4 Test Spell'
  )
  const probability =
    1 -
    Array.from({ length: 7 }, (_, index) => (36 - index) / (60 - index)).reduce((a, b) => a * b, 1)
  const txt = analysisTextReport(analysis, 'Hybrid')
  expect(txt).toContain(`W/U (Either color, 24 sources): T1 ${(probability * 100).toFixed(2)}%`)
  expect(txt).toContain(`W (Required, 24 sources): T1 ${(probability * 100).toFixed(2)}%`)
  expect(txt).toContain('U (Alternative only, 12 sources): T1 —')
})
