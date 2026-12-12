import { afterEach, expect, it, vi } from 'vitest'
import {
  clearCardResolverCache,
  DeckAnalyzer,
  type AnalysisResult,
} from '../../src/services/deckAnalyzer'
import { clearLandDataCache } from '../../src/services/scryfall'
import { comparisonBlockReason, savedSpellResult } from '../../src/utils/comparison'
import { hasIncompleteLibrary } from '../../src/utils/manaAssessment'
import { analysisTextReport } from '../../src/utils/analysisText'

afterEach(() => {
  vi.unstubAllGlobals()
  clearCardResolverCache()
  clearLandDataCache()
})

const opt = {
  name: 'Opt',
  mana_cost: '{U}',
  cmc: 1,
  type_line: 'Instant',
  layout: 'normal',
  colors: ['U'],
}

it('F02 preserves the library count and withholds guessed scores until Opt resolves', async () => {
  let status = 403
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.pathname === '/cards/collection') {
        return Response.json({ data: status === 200 ? [opt] : [] })
      }
      return Response.json(status === 200 ? opt : {}, { status })
    })
  )
  const deck = '56 Plains\n4 Opt'
  const degraded = await DeckAnalyzer.analyzeDeck(deck)
  expect(degraded.totalCards).toBe(60)
  expect(degraded.totalLands).toBe(56)
  expect(degraded.cards.find((card) => card.name === 'Opt')?.resolution).toBe('unavailable')
  expect(degraded.consistencyUnavailable).toBe(true)
  expect(degraded.rating).toBeNull()
  expect(degraded.recommendations).toEqual([])
  expect(degraded.spellAnalysis.Opt).toBeUndefined()
  expect(analysisTextReport(degraded, 'Degraded')).toContain('Average mana value: Unavailable')
  expect(degraded.inputWarnings?.join(' ')).toMatch(/Try again.*Opt/i)

  status = 404
  const notFound = await DeckAnalyzer.analyzeDeck(deck)
  expect(notFound.inputWarnings?.join(' ')).toMatch(/Check.*Opt/i)
  expect(notFound.consistencyUnavailable).toBe(true)

  status = 200
  const recovered = await DeckAnalyzer.analyzeDeck(deck)
  expect(recovered.consistencyUnavailable).toBe(false)
  expect(recovered.consistency).toBe(0)
  expect(recovered.averageCMC).toBe(1)
  expect(recovered.spellAnalysis.Opt?.percentage).toBe(0)
})

it('F02 preserves zero payment and only blocks results for the affected zone', async () => {
  const ornithopter = {
    ...opt,
    name: 'Ornithopter',
    mana_cost: '{0}',
    cmc: 0,
    type_line: 'Artifact Creature',
  }
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.pathname === '/cards/collection') return Response.json({ data: [ornithopter] })
      return Response.json({}, { status: 403 })
    })
  )
  const degraded = await DeckAnalyzer.analyzeDeck('55 Plains\n4 Ornithopter\n1 Opt')
  expect(degraded.consistencyUnavailable).toBe(true)
  expect(degraded.totalNonLands).toBe(4)
  expect(degraded.spellAnalysis.Ornithopter?.percentage).toBe(100)
  expect(analysisTextReport(degraded, 'Partial')).toContain('Ornithopter: 100.00%')
  const outsideLibrary = await DeckAnalyzer.analyzeDeck(
    '56 Plains\n4 Ornithopter\nSideboard\n1 Opt'
  )
  expect(outsideLibrary.resolutionIncomplete).toBe(false)
  expect(outsideLibrary.manaAssessmentNotApplicable).toBe('zero-mana-costs')
  expect(outsideLibrary.inputWarnings?.join(' ')).toContain('Opt (sideboard)')
})

it('F02 blocks legacy comparison of a saved fallback while preserving the original snapshot', () => {
  const analysis = {
    totalCards: 60,
    totalLands: 56,
    consistency: 1,
    spellAnalysisModel: 'physical-v1',
    cards: [{ name: 'Opt', manaCost: '{2}', quantity: 4, resolved: false }],
    spellAnalysis: { Opt: { percentage: 100 } },
  }
  const record = {
    id: 'legacy',
    deckName: 'Legacy',
    deckList: '56 Plains\n4 Opt',
    timestamp: 0,
    analysis,
  }
  expect(hasIncompleteLibrary(analysis as unknown as AnalysisResult)).toBe(true)
  expect(comparisonBlockReason(record, record)).toMatch(/could not be identified/)
  expect(savedSpellResult(record, 'Opt').percentage).toBeUndefined()
  expect(record.analysis.consistency).toBe(1)
})

it('F02 derives a land from the first collection without requerying or counting it as a spell', async () => {
  const shore = {
    name: 'Test Shore',
    type_line: 'Land',
    produced_mana: ['U'],
    cmc: 0,
    layout: 'normal',
  }
  let collections = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input))
      if (url.pathname === '/cards/collection' && ++collections === 1) {
        return Response.json({ data: [shore] })
      }
      return Response.json({}, { status: 403 })
    })
  )
  const analysis = await DeckAnalyzer.analyzeDeck('56 Plains\n4 Test Shore')
  expect(analysis.cards.find(({ name }) => name === 'Test Shore')).toMatchObject({ resolution: 'ok', isLand: true })
  expect(analysis.resolutionIncomplete).toBe(false)
  expect(analysis.totalLands).toBe(60)
  expect(collections).toBe(1)
  expect(analysis.totalNonLands).toBe(0)
})
