import type { Card } from '@/types'
import type { ScryfallCard } from '../types/scryfall'
import { BoundedMap } from './boundedMap'
import {
  batchFetchFromScryfall,
  clearCardResolverCache,
  fetchCardFromScryfallWithMeta,
  getResolvedCard,
  SCRYFALL_COLLECTION_CHUNK_SIZE,
} from './cardResolver'
export { BoundedMap, SCRYFALL_COLLECTION_CHUNK_SIZE }
import { DECKLIST_MAX_CARDS, parseDecklist } from './deckParser'
import { abortable, fetchJsonWithTimeout, HttpError, isCancellation, throwIfAborted } from './http'
import {
  getCachedCard,
  setCachedCard,
  clearPersistentScryfallCache,
} from './scryfallPersistentCache'

const SCRYFALL_API_BASE = 'https://api.scryfall.com'

interface ScryfallResponse<T> {
  object: string
  data?: T[]
  not_found?: any[]
  total_cards?: number
  has_more?: boolean
}

// Cache pour éviter les requêtes répétées — bounded to 500 entries each
const cardCache = new BoundedMap<string, Card>(500)
const collectionCache = new BoundedMap<string, Card[]>(100)

/**
 * Convertit une carte Scryfall en format interne
 */
const convertScryfallCard = (scryfallCard: ScryfallCard): Card => {
  return {
    id: scryfallCard.id,
    name: scryfallCard.name,
    mana_cost: scryfallCard.mana_cost || undefined,
    cmc: scryfallCard.cmc,
    colors: scryfallCard.colors,
    color_identity: scryfallCard.color_identity,
    type_line: scryfallCard.type_line,
    rarity: scryfallCard.rarity,
    set: scryfallCard.set,
    set_name: scryfallCard.set || 'Unknown',
    legalities: {},
    imageUris: scryfallCard.image_uris,
    layout: scryfallCard.layout,
    // Include card_faces for DFCs (double-faced cards, transform, modal_dfc, etc.)
    card_faces: scryfallCard.card_faces?.map((face) => ({
      name: face.name,
      mana_cost: face.mana_cost,
      type_line: face.type_line,
      oracle_text: face.oracle_text,
      colors: face.colors || [],
      image_uris: face.image_uris,
    })),
  } as Card
}

/**
 * Effectue une requête à l'API Scryfall
 */
const scryfallRequest = async <T>(endpoint: string, signal?: AbortSignal): Promise<T> => {
  try {
    const { response, data } = await fetchJsonWithTimeout<T>(
      `${SCRYFALL_API_BASE}${endpoint}`,
      {},
      { timeoutMs: 8000, retries: 1, signal }
    )

    if (!response.ok) {
      throw new HttpError(
        response.status,
        // i18n-ignore: network query or console log
        `Scryfall API error: ${response.status} ${response.statusText}`
      )
    }

    return data!
  } catch (error) {
    console.error('Scryfall request failed:', error)
    throw error
  }
}

/**
 * Recherche une carte by name avec fallbacks intelligents
 */
export const searchCardByName = async (
  name: string,
  signal?: AbortSignal
): Promise<Card | null> => {
  throwIfAborted(signal)
  const cacheKey = name.toLowerCase().trim()

  const raw = getResolvedCard(name)
  if (raw?.data) return convertScryfallCard(raw.data)

  // L1: in-memory hot cache
  if (cardCache.has(cacheKey)) {
    return cardCache.get(cacheKey)!
  }

  // L2: IndexedDB persistent warm cache (survives reloads, 30-day TTL)
  const persisted = await (signal
    ? abortable(getCachedCard(cacheKey), signal)
    : getCachedCard(cacheKey))
  throwIfAborted(signal)
  if (persisted) {
    cardCache.set(cacheKey, persisted) // promote to hot
    return persisted
  }

  const resolved = await fetchCardFromScryfallWithMeta(name, signal)
  const simplified = name.replace(/['’,]/g, '')
  const data =
    resolved.data ??
    (resolved.notFound && simplified !== name
      ? (await fetchCardFromScryfallWithMeta(simplified, signal)).data
      : null)
  if (!data) return null
  const card = convertScryfallCard(data)
  cardCache.set(cacheKey, card)
  void setCachedCard(cacheKey, card).catch(() => {})
  return card
}

/**
 * Recherche multiple cartes by collection
 */
export const searchCardsByCollection = async (
  cardNames: string[],
  signal?: AbortSignal
): Promise<Card[]> => {
  throwIfAborted(signal)
  const cacheKey = [...cardNames].sort().join('|')

  if (collectionCache.has(cacheKey)) {
    return collectionCache.get(cacheKey)!
  }

  try {
    const identifiers = cardNames.map((name) => ({ name: name.trim() }))

    const { response, data } = await fetchJsonWithTimeout<ScryfallResponse<ScryfallCard>>(
      `${SCRYFALL_API_BASE}/cards/collection`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ identifiers }),
      },
      { timeoutMs: 8000, retries: 1, signal }
    )

    if (!response.ok) {
      // i18n-ignore: network query or console log
      throw new Error(`Scryfall collection API error: ${response.status}`)
    }

    throwIfAborted(signal)
    const cards = data?.data?.map(convertScryfallCard) || []

    collectionCache.set(cacheKey, cards)
    return cards
  } catch (error) {
    if (isCancellation(error)) throw error
    console.error('Collection search failed:', error)

    // Fallback: recherche une par une
    const results: Card[] = []
    for (const name of cardNames) {
      const card = await searchCardByName(name, signal)
      if (card) {
        results.push(card)
      }
    }

    return results
  }
}

/** Compatibility exports: the same resource limits apply at every parsing entry. */
export const DECKLIST_QTY_MIN = 1
export const DECKLIST_QTY_MAX = DECKLIST_MAX_CARDS
export const DECKLIST_NAME_MIN = 1
export { DECKLIST_NAME_MAX } from './deckParser'

/** Canonical validation and main-library population, with explicit quantities required. */
export const parseDecklistText = (text: string): { name: string; quantity: number }[] =>
  parseDecklist(text)
    .entries.filter((entry) => entry.section === 'main')
    .map(({ name, quantity }) => ({ name, quantity }))

/**
 * Analyse une decklist complète avec l'API Scryfall
 */
export const analyzeDecklistText = async (
  text: string,
  signal?: AbortSignal
): Promise<{
  cards: Card[]
  notFound: string[]
  totalCards: number
}> => {
  const parsedCards = parseDecklistText(text)
  const uniqueNames = [...new Set(parsedCards.map((c) => c.name))]

  const foundCards = await searchCardsByCollection(uniqueNames, signal)
  const foundNames = new Set(foundCards.map((c) => c.name.toLowerCase()))

  const notFound = uniqueNames.filter((name) => !foundNames.has(name.toLowerCase()))

  const totalCards = parsedCards.reduce((sum, card) => sum + card.quantity, 0)

  return {
    cards: foundCards,
    notFound,
    totalCards,
  }
}

/**
 * Obtient les suggestions de terrains pour une combinaison de couleurs
 */
export const getLandSuggestions = async (colors: string[]): Promise<Card[]> => {
  const colorString = colors.sort().join('')
  const cacheKey = `lands_${colorString}`

  if (collectionCache.has(cacheKey)) {
    return collectionCache.get(cacheKey)!
  }

  try {
    // Recherche de terrains basiques et non-basiques
    const queries = [
      `t:land (${colors.map((c) => `c:${c}`).join(' OR ')})`,
      // i18n-ignore: network query or console log
      `t:land produces:${colors.join('')}`,
      `t:land ${colors.map((c) => `produces:${c}`).join(' ')} -t:basic`,
    ]

    const allLands: Card[] = []

    for (const query of queries) {
      try {
        const response = await scryfallRequest<ScryfallResponse<ScryfallCard>>(
          `/cards/search?q=${encodeURIComponent(query)}&order=edhrec&dir=desc`
        )

        if (response.data) {
          const lands = response.data
            .slice(0, 20) // Limite à 20 résultats par query
            .map(convertScryfallCard)

          allLands.push(...lands)
        }
      } catch (error) {
        // i18n-ignore: network query or console log
        console.warn(`Land search failed for query: ${query}`, error)
      }
    }

    // Déduplique et trie par popularité
    const uniqueLands = Array.from(new Map(allLands.map((land) => [land.id, land])).values())

    collectionCache.set(cacheKey, uniqueLands)
    return uniqueLands
  } catch (error) {
    console.error('Land suggestions failed:', error)
    return []
  }
}

/**
 * Vide le cache (utile pour les tests ou le refresh)
 *
 * Clears the in-memory L1 caches synchronously. The IndexedDB L2 cache is
 * cleared fire-and-forget — callers don't need to await it.
 */
export const clearCache = (): void => {
  clearCardResolverCache()
  landDataCache.clear()
  cardCache.clear()
  collectionCache.clear()
  clearPersistentScryfallCache().catch(() => {})
}

/**
 * Stats du cache
 */
export const getCacheStats = () => {
  return {
    cardCacheSize: cardCache.size,
    collectionCacheSize: collectionCache.size,
    totalCachedItems: cardCache.size + collectionCache.size,
  }
}

// =============================================================================
// LAND-SPECIFIC FUNCTIONS
// =============================================================================

/** Extended land data for land detection system */
export interface ScryfallLandData {
  id: string
  name: string
  type_line: string
  oracle_text?: string
  produced_mana?: string[]
  layout: string
  keywords?: string[]
  card_faces?: Array<{
    name: string
    type_line: string
    oracle_text?: string
    mana_cost?: string
    colors?: string[]
  }>
}

/** Cache for land-specific data — BoundedMap (T13), cap 300. */
const landDataCache = new BoundedMap<string, ScryfallLandData | null>(300)

/**
 * Fetch land-specific data from Scryfall with oracle_text and card_faces.
 * This is optimized for the land detection system.
 *
 * @param cardName - The exact card name to look up
 * @returns Land data or null if not found or not a land
 */
export const fetchLandData = async (
  cardName: string,
  signal?: AbortSignal
): Promise<ScryfallLandData | null> => {
  throwIfAborted(signal)
  const cacheKey = cardName.toLowerCase().trim()
  if (landDataCache.has(cacheKey)) return landDataCache.get(cacheKey) ?? null
  const { data, notFound } = await fetchCardFromScryfallWithMeta(cardName, signal)
  if (data) return processLandData(data, cacheKey)
  if (notFound) landDataCache.set(cacheKey, null)
  return null
}

/**
 * Process and cache Scryfall response for land data
 */
export const processLandData = (data: ScryfallCard, cacheKey: string): ScryfallLandData | null => {
  // The face you put in your deck decides. A spell that later becomes a land (Ojer Axonil,
  // Growing Rites of Itlimoc) is a spell. Only a modal card can be played as its back face.
  const isLandType = (line?: string) => /\bLand\b/i.test(line?.split('—')[0] ?? '')
  const isLand =
    isLandType(data.card_faces?.[0]?.type_line ?? data.type_line) ||
    (data.layout === 'modal_dfc' && data.card_faces?.some((face) => isLandType(face.type_line)))

  if (!isLand) {
    landDataCache.set(cacheKey, null)
    return null
  }

  const landData: ScryfallLandData = {
    id: data.id,
    name: data.name,
    type_line: data.type_line,
    oracle_text: data.oracle_text,
    produced_mana: data.produced_mana,
    layout: data.layout,
    keywords: data.keywords,
    card_faces: data.card_faces?.map((face) => ({
      name: face.name,
      type_line: face.type_line,
      oracle_text: face.oracle_text,
      mana_cost: face.mana_cost,
      colors: face.colors,
    })),
  }

  landDataCache.set(cacheKey, landData)
  return landData
}

/** Resolve a collection once, then derive land metadata through the named cache. */
export const fetchLandDataBatch = async (
  cardNames: string[],
  signal?: AbortSignal
): Promise<Map<string, ScryfallLandData | null>> => {
  await batchFetchFromScryfall(
    cardNames.filter((name) => !landDataCache.has(name.trim().toLowerCase())),
    signal
  )
  const results = new Map<string, ScryfallLandData | null>()
  for (const name of cardNames) {
    results.set(name, await fetchLandData(name, signal))
  }
  return results
}

/**
 * Clear the land data cache
 */
export const clearLandDataCache = (): void => {
  landDataCache.clear()
}

/**
 * Get land data cache stats
 */
export const getLandDataCacheStats = () => {
  let lands = 0
  let nonLands = 0

  for (const value of landDataCache.values()) {
    if (value === null) {
      nonLands++
    } else {
      lands++
    }
  }

  return { total: landDataCache.size, lands, nonLands }
}
