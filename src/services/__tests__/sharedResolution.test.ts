import { afterEach, expect, it, vi } from 'vitest'
import {
  batchFetchFromScryfall,
  clearCardResolverCache,
  fetchCardFromScryfall,
  fetchCardFromScryfallWithMeta,
} from '../cardResolver'
import { DeckAnalyzer } from '../deckAnalyzer'
import { manaProducerService } from '../manaProducerService'
import { fetchLandData, searchCardByName } from '../scryfall'

const lions = {
  id: 'lions',
  name: 'Savannah Lions',
  type_line: 'Creature — Cat',
  layout: 'normal',
  cmc: 1,
  mana_cost: '{W}',
  colors: ['W'],
  color_identity: ['W'],
}

afterEach(() => {
  clearCardResolverCache()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('shares a case-insensitive collection across analysis, land, card and producer consumers', async () => {
  const mock = vi.fn(async (_url: string) => new Response(JSON.stringify({ data: [lions] })))
  vi.stubGlobal('fetch', mock)
  const analysis = await DeckAnalyzer.analyzeDeck('24 Plains\n36 savannah lions')
  expect(analysis.cards.find((card) => card.name === lions.name)?.resolved).toBe(true)
  expect(await fetchLandData('Savannah Lions')).toBeNull()
  expect(await searchCardByName('SAVANNAH LIONS')).toMatchObject({ name: lions.name })
  expect(await manaProducerService.getProducer(lions.name)).toBeNull()
  await batchFetchFromScryfall(['Savannah Lions', 'SAVANNAH LIONS'])
  expect(mock).toHaveBeenCalledOnce()
  expect(String(mock.mock.calls[0]?.[0])).toContain('/cards/collection')
})

it('coalesces overlapping collections and keeps a live consumer after another cancels', async () => {
  let release!: (response: Response) => void
  const mock = vi.fn(
    () =>
      new Promise<Response>((resolve) => {
        release = resolve
      })
  )
  vi.stubGlobal('fetch', mock)
  const controller = new AbortController()
  const aborting = batchFetchFromScryfall([lions.name], controller.signal)
  const rejection = expect(aborting).rejects.toMatchObject({ name: 'AbortError' })
  const waiting = fetchCardFromScryfall(lions.name.toLowerCase())
  await vi.waitFor(() => expect(mock).toHaveBeenCalledOnce())
  controller.abort()
  const secondBatch = batchFetchFromScryfall([lions.name.toUpperCase()])
  release(new Response(JSON.stringify({ data: [lions] })))
  await rejection
  expect(await waiting).toEqual(lions)
  await secondBatch
  expect(mock).toHaveBeenCalledOnce()
})

it('treats a local named timeout as retryable even if fuzzy returns 404', async () => {
  vi.useFakeTimers({ now: Date.UTC(2031, 0, 1) })
  const mock = vi
    .fn<(url: string) => Promise<Response>>()
    .mockImplementationOnce(() => new Promise<Response>(() => {}))
    .mockResolvedValueOnce(new Response('{}', { status: 404 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(lions)))
  vi.stubGlobal('fetch', mock)
  const timedOut = fetchCardFromScryfallWithMeta(lions.name)
  await vi.runAllTimersAsync()
  expect(await timedOut).toEqual({ data: null, notFound: false })
  const recovered = fetchCardFromScryfallWithMeta(lions.name)
  await vi.runAllTimersAsync()
  expect(await recovered).toEqual({ data: lions, notFound: false })
  expect(mock.mock.calls.map(([url]) => new URL(url).search)).toEqual([
    '?exact=Savannah%20Lions',
    '?fuzzy=Savannah%20Lions',
    '?exact=Savannah%20Lions',
  ])
})
