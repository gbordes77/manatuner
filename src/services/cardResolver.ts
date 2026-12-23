/**
 * Scryfall card resolution for deck analysis (T08).
 * Bounded in-memory cache + batch collection + named exact→fuzzy.
 * Does NOT own land detection (landService) or analysis orchestration (DeckAnalyzer).
 */

import type { ScryfallCard } from '../types/scryfall'
import {
  abortable,
  fetchJsonWithTimeout,
  HttpTimeoutError,
  isCancellation,
  throwIfAborted,
} from './http'
import { BoundedMap } from './boundedMap'
import type { CardPrinting } from './deckParser'

// Audit fix H4 (2026-04-13): BoundedMap (LRU, cap 500) instead of unbounded Map.
const scryfallCache = new BoundedMap<string, CardResolveResult>(500)
const nameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()
export const SCRYFALL_COLLECTION_CHUNK_SIZE = 75

export function getResolvedCard(name: string): CardResolveResult | undefined {
  return scryfallCache.get(nameKey(name))
}

type SharedRequest = {
  controller: AbortController
  done: boolean
  consumers: number
  result: Promise<void>
}
const pending = new Map<string, SharedRequest>()

function startRequest(keys: string[], run: (signal: AbortSignal) => Promise<void>): SharedRequest {
  const controller = new AbortController()
  const request: SharedRequest = {
    controller,
    done: false,
    consumers: 0,
    result: Promise.resolve()
      .then(() => run(controller.signal))
      .finally(() => {
        request.done = true
        for (const key of keys) {
          if (pending.get(key) === request) pending.delete(key)
        }
      }),
  }
  for (const key of keys) pending.set(key, request)
  return request
}

async function joinRequest(request: SharedRequest, signal?: AbortSignal): Promise<void> {
  request.consumers++
  try {
    await (signal ? abortable(request.result, signal) : request.result)
  } finally {
    if (--request.consumers === 0 && !request.done) request.controller.abort()
  }
}

function activeRequest(key: string): SharedRequest | undefined {
  const request = pending.get(key)
  return request?.controller.signal.aborted ? undefined : request
}

export type CardResolveResult = {
  data: ScryfallCard | null
  /** True only on definitive 404 (exact + fuzzy). */
  notFound: boolean
}

/**
 * When the bulk request fails, one card is tried alone. If that fails too, the service is down:
 * the other names are not asked one by one. The next bulk request always gets its chance.
 */
let doubtful = false
let downUntil = 0
const SERVICE_PAUSE_MS = 10_000
const PROBE_TIMEOUT_MS = 4000
const isDown = () => Date.now() < downUntil

function setService(state: 'up' | 'doubtful' | 'down') {
  doubtful = state === 'doubtful'
  downUntil = state === 'down' ? Date.now() + SERVICE_PAUSE_MS : 0
}

type Lookup = { name: string; printing?: CardPrinting }
const printingKey = (set: string, number: string) => `${set}/${number}`.toLowerCase()

/**
 * Batch fetch up to 75 cards at once via Scryfall /cards/collection.
 * Populates the shared in-memory cache used by fetchCardFromScryfallWithMeta.
 */
export function batchFetchFromScryfall(cardNames: string[], signal?: AbortSignal): Promise<void> {
  return batchFetch(
    cardNames.map((name) => ({ name })),
    signal
  )
}

/**
 * Same, by set and collector number. Collections only know English names, so this is how
 * a translated Arena export resolves without two requests per card.
 */
export function batchFetchPrintings(
  lookups: { name: string; printing: CardPrinting }[],
  signal?: AbortSignal
): Promise<void> {
  return batchFetch(lookups, signal)
}

async function batchFetch(lookups: Lookup[], signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal)
  const unique = [...new Map(lookups.map((lookup) => [nameKey(lookup.name), lookup])).entries()]
  for (let i = 0; i < unique.length; i += SCRYFALL_COLLECTION_CHUNK_SIZE) {
    throwIfAborted(signal)
    const batch = unique.slice(i, i + SCRYFALL_COLLECTION_CHUNK_SIZE)
    const requests = new Set<SharedRequest>()
    const missing = batch.filter(([key]) => {
      if (scryfallCache.has(key)) return false
      const request = activeRequest(key)
      if (request) requests.add(request)
      return !request
    })
    if (missing.length) {
      requests.add(
        startRequest(
          missing.map(([key]) => key),
          async (requestSignal) => {
            setService('up')
            const { response, data } = await fetchJsonWithTimeout<{ data?: ScryfallCard[] }>(
              'https://api.scryfall.com/cards/collection',
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  identifiers: missing.map(([, { name, printing }]) =>
                    printing
                      ? { set: printing.set, collector_number: printing.number }
                      : { name: name.trim() }
                  ),
                }),
              },
              { timeoutMs: 8000, retries: 1, signal: requestSignal }
            )
            throwIfAborted(requestSignal)
            if (!response.ok) {
              // A 429 asks to stop. A 5xx may concern this address only.
              if (response.status === 429) setService('down')
              else if (response.status >= 500) setService('doubtful')
              return
            }
            const returned = new Map<string, ScryfallCard>()
            const printed = new Map<string, ScryfallCard>()
            for (const card of data?.data ?? []) {
              if (card.collector_number)
                printed.set(printingKey(card.set, card.collector_number), card)
              returned.set(nameKey(card.name), card)
              for (const face of card.card_faces ?? []) {
                const key = nameKey(face.name)
                if (!returned.has(key)) returned.set(key, card)
              }
            }
            for (const [key, { printing }] of missing) {
              const card = printing
                ? printed.get(printingKey(printing.set, printing.number))
                : returned.get(key)
              if (!card) continue
              scryfallCache.set(key, { data: card, notFound: false })
              // Later lookups use the English name, for legality and commander identity.
              if (printing) scryfallCache.set(nameKey(card.name), { data: card, notFound: false })
            }
          }
        )
      )
    }
    const outcomes = await Promise.allSettled([...requests].map((r) => joinRequest(r, signal)))
    throwIfAborted(signal)
    const failures = outcomes.flatMap((o) => (o.status === 'rejected' ? [o.reason] : []))
    if (failures.length) setService('doubtful')
    if (isDown() || failures.some((reason) => reason instanceof HttpTimeoutError)) return
  }
}

/** Comparable form of a printed name: accents, ligatures, apostrophes and hyphens do not count. */
const printedNameKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const frontFace = (name: string) => name.split(/\s*\/\/\s*/)[0]

/** Scryfall refuses searches above 1,000 characters or 20 groups of conditions. */
const SEARCH_MAX_CHARACTERS = 900
const SEARCH_MAX_TERMS = 18
/** `others`: cards that share this French name, such as Ponder and Contemplation. */
export type FrenchName = { name: string; others: string[] }
const frenchNames = new BoundedMap<string, FrenchName>(500)

/**
 * Read names as printed on French cards, many per request, and cache the cards they name.
 * Returns the English front name of each one. When several cards share it, the most played wins.
 */
export async function batchFetchFrenchNames(
  names: string[],
  signal?: AbortSignal
): Promise<Map<string, FrenchName>> {
  for (const toTerm of [exactName, nameWords]) {
    const unread = names.filter(
      (name) => /[\p{L}\p{N}]{2}/u.test(name) && !frenchNames.has(printedNameKey(name))
    )
    await searchFrenchNames([...new Set(unread)], toTerm, signal)
  }
  return new Map(
    names.flatMap((name) => {
      const french = frenchNames.get(printedNameKey(name))
      return french ? [[name, french] as const] : []
    })
  )
}

const exactName = (name: string) => `!"${name.replace(/"/g, '')}"`
/**
 * Cards print a no-break space before ":" and "!", which the exact search takes literally:
 * "Invocation : Bahamut" finds nothing. Search its words, then keep the card with that very name.
 * Word searches do read accents, so the words stay as typed.
 */
const nameWords = (name: string) =>
  `(${name
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 1)
    .map((word) => `name:"${word}"`)
    .join(' ')})`

async function searchFrenchNames(
  names: string[],
  toTerm: (name: string) => string,
  signal?: AbortSignal
): Promise<void> {
  const asked = new Set(names.map(printedNameKey))
  const terms = names.map(toTerm)
  // While the service is failing, one card alone tells whether it answers: see `doubtful`.
  while (terms.length && !doubtful && !isDown()) {
    throwIfAborted(signal)
    const group = [terms.shift()!]
    while (
      terms.length &&
      group.length < SEARCH_MAX_TERMS &&
      [...group, terms[0]].join(' or ').length < SEARCH_MAX_CHARACTERS
    )
      group.push(terms.shift()!)
    try {
      const { response, data } = await fetchJsonWithTimeout<{ data?: ScryfallCard[] }>(
        'https://api.scryfall.com/cards/search?include_multilingual=true&q=' +
          encodeURIComponent(`lang:fr (${group.join(' or ')})`),
        {},
        { timeoutMs: 8000, retries: 1, signal }
      )
      throwIfAborted(signal)
      if (response.status === 429) setService('down')
      else if (response.status >= 500) setService('doubtful')
      // The full name wins: "Refus" is Disallow before the first half of "Refus // Soumission".
      const whole = new Map<string, ScryfallCard[]>()
      const fronts = new Map<string, ScryfallCard[]>()
      const add = (index: typeof whole, printed: string, card: ScryfallCard) => {
        const key = printedNameKey(printed)
        index.set(key, [...(index.get(key) ?? []), card])
      }
      for (const card of data?.data ?? []) {
        const printed = card.printed_name ?? card.card_faces?.[0]?.printed_name
        if (!printed) continue
        if (![printed, frontFace(printed)].some((name) => asked.has(printedNameKey(name)))) continue
        add(whole, printed, card)
        add(fronts, frontFace(printed), card)
        const key = nameKey(frontFace(card.name))
        if (!scryfallCache.get(key)?.data) scryfallCache.set(key, { data: card, notFound: false })
      }
      const rank = (card: ScryfallCard) => card.edhrec_rank ?? Infinity
      for (const [key, cards] of new Map([...fronts, ...whole])) {
        const [name, ...others] = [
          ...new Set(
            cards.sort((a, b) => (rank(a) < rank(b) ? -1 : 1)).map((card) => frontFace(card.name))
          ),
        ]
        frenchNames.set(key, { name, others })
      }
    } catch (error) {
      throwIfAborted(signal)
      setService('doubtful')
      // The names stay as typed: the search one by one still gets its chance.
      // i18n-ignore: console log
      console.warn('Scryfall French search failed:', error)
    }
  }
}

/**
 * Fetch a card from Scryfall with:
 * - In-memory BoundedMap cache
 * - 8s timeout + retry on 429/5xx via fetchWithTimeout
 * - Fuzzy fallback when exact match fails
 *
 * Distinguishes definitive not-found (404) from transient network failures.
 */
export async function fetchCardFromScryfallWithMeta(
  cardName: string,
  signal?: AbortSignal
): Promise<CardResolveResult> {
  throwIfAborted(signal)
  const key = nameKey(cardName)
  const cached = scryfallCache.get(key)
  if (cached) return cached

  const existing = activeRequest(key)
  if (existing) {
    try {
      await joinRequest(existing, signal)
    } catch {
      throwIfAborted(signal)
    }
    const resolved = scryfallCache.get(key)
    if (resolved) return resolved
    // A named request already attempted both lookups. A collection miss needs the named fallback.
    if (namedRequests.has(existing))
      return namedRequests.get(existing) ?? { data: null, notFound: false }
    return fetchCardFromScryfallWithMeta(cardName, signal)
  }

  if (isDown()) return { data: null, notFound: false }

  let result: CardResolveResult = { data: null, notFound: false }
  const request = startRequest([key], async (requestSignal) => {
    result = await resolveNamed(cardName.trim(), requestSignal)
    throwIfAborted(requestSignal)
    namedRequests.set(request, result)
    if (result.data) scryfallCache.set(key, result)
    if (result.data?.name) scryfallCache.set(nameKey(result.data.name), result)
  })
  namedRequests.set(request, undefined)
  await joinRequest(request, signal)
  return result
}

const namedRequests = new WeakMap<SharedRequest, CardResolveResult | undefined>()

async function resolveNamed(cardName: string, signal: AbortSignal): Promise<CardResolveResult> {
  const encodedName = encodeURIComponent(cardName)
  const exactUrl = `https://api.scryfall.com/cards/named?exact=${encodedName}`
  const fuzzyUrl = `https://api.scryfall.com/cards/named?fuzzy=${encodedName}`

  type Attempt = { kind: 'ok'; data: ScryfallCard } | { kind: 'not_found' } | { kind: 'error' }

  const tryFetch = async (url: string): Promise<Attempt> => {
    try {
      const { response, data } = await fetchJsonWithTimeout<ScryfallCard>(
        url,
        {},
        doubtful
          ? { timeoutMs: PROBE_TIMEOUT_MS, retries: 0, signal }
          : { timeoutMs: 8000, retries: 1, signal }
      )

      if (response.ok) {
        throwIfAborted(signal)
        return { kind: 'ok', data: data! }
      }

      if (response.status === 404) {
        return { kind: 'not_found' }
      }

      return { kind: 'error' }
    } catch (error) {
      throwIfAborted(signal)
      // A local endpoint timeout is transient. A consumer deadline cancels
      // the shared request once its last consumer leaves.
      if (isCancellation(error) && !(error instanceof HttpTimeoutError)) throw error
      // i18n-ignore: console log
      console.warn(`Scryfall fetch failed for "${cardName}":`, error)
      return { kind: 'error' }
    }
  }

  let result = await tryFetch(exactUrl)
  throwIfAborted(signal)

  if (doubtful) {
    setService(result.kind === 'error' ? 'down' : 'up')
    if (result.kind === 'error') return { data: null, notFound: false }
  }

  if (result.kind !== 'ok') {
    const fuzzy = await tryFetch(fuzzyUrl)
    throwIfAborted(signal)
    if (fuzzy.kind === 'ok') {
      result = fuzzy
    } else if (result.kind === 'error' || fuzzy.kind === 'error') {
      result = { kind: 'error' }
    } else {
      result = { kind: 'not_found' }
    }
  }

  throwIfAborted(signal)
  if (result.kind === 'ok') {
    return { data: result.data, notFound: false }
  }

  return { data: null, notFound: result.kind === 'not_found' }
}

export async function fetchCardFromScryfall(
  cardName: string,
  signal?: AbortSignal
): Promise<ScryfallCard | null> {
  const { data } = await fetchCardFromScryfallWithMeta(cardName, signal)
  return data
}

/** Test helper: clear the card resolver memory cache. */
export function clearCardResolverCache(): void {
  for (const request of new Set(pending.values())) request.controller.abort()
  pending.clear()
  setService('up')
  scryfallCache.clear()
  frenchNames.clear()
}

/** Test helper: cache size. */
export function getCardResolverCacheSize(): number {
  return scryfallCache.size
}
