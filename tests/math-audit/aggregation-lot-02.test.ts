import { afterEach, expect, it, vi } from 'vitest'
import { clearCardResolverCache, DeckAnalyzer } from '../../src/services/deckAnalyzer'
import { clearLandDataCache } from '../../src/services/scryfall'
import { computeAtRiskSpells } from '../../src/services/spellSummary'

afterEach(() => {
  vi.unstubAllGlobals()
  clearCardResolverCache()
  clearLandDataCache()
})

it('F03 preserves weighted results across duplicate lines, spellings and printings', async () => {
  const metadata = [
    ['Savannah Lions', '{W}'],
    ['Lightning Bolt', '{R}'],
    ['Opt', '{U}'],
  ].map(([name, mana_cost]) => ({
    name,
    mana_cost,
    cmc: 1,
    type_line: 'Instant',
    layout: 'normal',
  }))
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.pathname === '/cards/collection') return Response.json({ data: metadata })
      const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy')
      const card = metadata.find((card) => card.name.toLowerCase() === name?.toLowerCase())
      return Response.json(card ?? {}, { status: card ? 200 : 404 })
    })
  )
  const zones = '\n\nCommander\n1 Opt\n\nSideboard\n1 Opt\n1 Lightning Bolt'
  const combined = await DeckAnalyzer.analyzeDeck(
    '52 Plains\n4 Savannah Lions\n4 Lightning Bolt' + zones
  )
  const split = await DeckAnalyzer.analyzeDeck(
    '2 Lightning Bolt (M11) 146\n52 Plains\n4 Savannah Lions\n2 Lightning Bolt (ZEN) 126' + zones
  )
  expect(computeAtRiskSpells(combined)).toBe(0.5)
  expect(computeAtRiskSpells(split)).toBe(0.5)
  const caseVariant = await DeckAnalyzer.analyzeDeck(
    '52 plains\n4 savannah lions\n2 lightning bolt\n2 Lightning Bolt' + zones
  )
  expect(split.spellAnalysis).toEqual(combined.spellAnalysis)
  expect(caseVariant.spellAnalysis).toEqual(combined.spellAnalysis)
  expect(caseVariant.totalCards).toBe(60)
  expect(
    caseVariant.cards
      .filter(({ name }) => name === 'Opt')
      .map(({ isCommander, isSideboard }) => [Boolean(isCommander), Boolean(isSideboard)])
  ).toEqual([
    [true, false],
    [false, true],
  ])
})
