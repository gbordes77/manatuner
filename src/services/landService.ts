/**
 * Land Service for ManaTuner
 *
 * Unified service for land detection, ETB analysis, and tempo-aware calculations.
 * Orchestrates cache, Scryfall API, and pattern detection.
 *
 * @version 1.0
 * @see docs/LAND_SYSTEM_REDESIGN.md
 */

import type {
  DeckContext,
  ETBCondition,
  ILandService,
  LandCategory,
  LandManaColor,
  LandMetadata,
} from '@/types/lands'

import { LAND_CATEGORY_NAMES, LAND_MANA_COLORS } from '@/types/lands'
import { readLand } from './landReader'
import type { CardResolveResult } from './cardResolver'
import { processLandData } from './scryfall'
import { throwIfAborted } from './http'
import { LAND_SEED } from '../data/landSeed'
import { landCacheService } from './landCacheService'
import { fetchLandData, fetchLandDataBatch, type ScryfallLandData } from './scryfall'
import { msg } from '../i18n/message'

// =============================================================================
// CATEGORY DETECTION PATTERNS
// =============================================================================

/** Patterns for detecting land category from name/type */
const CATEGORY_PATTERNS: Array<{
  pattern: RegExp | ((name: string, typeLine: string) => boolean)
  category: LandCategory
}> = [
  // Basic lands
  { pattern: (_, type) => type.toLowerCase().includes('basic'), category: 'basic' },

  // Fetchlands (search library for land)
  {
    pattern: /search your library for (?:a |an )?(?:plains|island|swamp|mountain|forest)/i,
    category: 'fetch',
  },

  // Triomes (three basic types)
  {
    pattern: (_, type) => {
      const types = type.toLowerCase()
      const basicCount = ['plains', 'island', 'swamp', 'mountain', 'forest'].filter((t) =>
        types.includes(t)
      ).length
      return basicCount >= 3
    },
    category: 'triome',
  },

  // Creature lands
  { pattern: /becomes? (?:a |an )?\d+\/\d+.*creature/i, category: 'creature' },

  // Channel lands
  { pattern: /channel/i, category: 'channel' },

  // Bounce lands
  { pattern: /return a land you control to its owner's hand/i, category: 'bounce' },

  // Horizon lands
  { pattern: /\{1\}, \{T\}, Sacrifice.*: Draw a card/i, category: 'horizon' },

  // Filter lands
  { pattern: /\{1\}, \{T\}: Add \{[WUBRG]\}\{[WUBRG]\}/i, category: 'filter' },

  // Painlands
  {
    pattern: /\{T\}: Add \{C\}\..*\{T\}: Add \{[WUBRG]\} or \{[WUBRG]\}.*deals 1 damage/i,
    category: 'pain',
  },
]

// =============================================================================
// LAND SERVICE CLASS
// =============================================================================

/**
 * Main service for land detection and analysis.
 */
class LandService implements ILandService {
  private initialized = false

  /** Case-insensitive index over local seed data (sync, no network). */
  private seedByLower: Map<string, LandMetadata> | null = null

  constructor() {
    this.initialize()
  }

  /**
   * Initialize the service with seed data.
   */
  private initialize(): void {
    if (this.initialized) return

    // Preload seed data into cache
    landCacheService.preloadFromSeed(LAND_SEED)
    this.ensureSeedIndex()
    this.initialized = true

    console.debug('[LandService] Initialized with seed data')
  }

  /**
   * Build (once) a lowercased map of seed lands for O(1) sync lookup.
   */
  private ensureSeedIndex(): void {
    if (this.seedByLower) return
    this.seedByLower = new Map()
    for (const [name, metadata] of Object.entries(LAND_SEED)) {
      this.seedByLower.set(name.toLowerCase(), metadata)
    }
  }

  // ===========================================================================
  // PUBLIC METHODS
  // ===========================================================================

  /**
   * Synchronous land lookup against seed + in-memory/localStorage cache.
   * No network — unknown names return null (async detectLand handles Scryfall).
   */
  getLandSync(cardName: string): LandMetadata | null {
    const trimmed = cardName?.trim()
    if (!trimmed) return null

    // 1. Cache (seed preloaded + prior Scryfall hits)
    const cached = landCacheService.get(trimmed)
    if (cached) return cached

    // 2. Case-insensitive seed index (handles "PLAINS", "sacred foundry", etc.)
    this.ensureSeedIndex()
    const fromSeed = this.seedByLower!.get(trimmed.toLowerCase())
    if (fromSeed) return fromSeed

    return null
  }

  /**
   * Synchronous land check (seed/cache only — never throws, never fetches).
   */
  isLandSync(cardName: string): boolean {
    return this.getLandSync(cardName) !== null
  }

  /**
   * Human-readable category label from seed/cache, or "Other Land" if unknown.
   */
  getCategoryLabelSync(cardName: string): string {
    const meta = this.getLandSync(cardName)
    if (!meta) return msg('Other Land')
    return LAND_CATEGORY_NAMES[meta.category] || msg('Other Land')
  }

  /**
   * Detect and analyze a land by name.
   * Uses cache → seed → Scryfall API → pattern fallback.
   *
   * @param cardName - The exact card name
   * @returns Land metadata or null if not a land
   */
  async detectLand(
    cardName: string,
    signal?: AbortSignal,
    resolved?: CardResolveResult
  ): Promise<LandMetadata | null> {
    throwIfAborted(signal)
    // 1. Sync path (cache + seed) — no network
    const syncHit = this.getLandSync(cardName)
    if (syncHit) {
      return syncHit
    }

    // 2. Fetch from Scryfall
    const scryfallData = resolved
      ? resolved.data && processLandData(resolved.data, cardName.toLowerCase().trim())
      : await fetchLandData(cardName, signal)
    throwIfAborted(signal)
    if (!scryfallData) {
      return null
    }

    // 3. A translated name may lead to a land we already describe. Otherwise read its text.
    const metadata = this.getLandSync(scryfallData.name) ?? this.analyzeFromScryfall(scryfallData)

    // 4. Cache the result
    landCacheService.set(cardName, metadata, 'scryfall')

    return metadata
  }

  /**
   * Prefetch unknown land names via Scryfall collection batch (T07).
   * Names already in seed/landCache are skipped (zero network for full-seed decks).
   * Populates landCacheService so subsequent detectLand/getLandSync are sync hits.
   *
   * @returns number of names actually batched (after seed/cache filter + dedupe)
   */
  async prefetchUnknownLands(cardNames: string[], signal?: AbortSignal): Promise<number> {
    throwIfAborted(signal)
    const unknown: string[] = []
    const seen = new Set<string>()

    for (const raw of cardNames) {
      const name = raw?.trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      if (this.getLandSync(name)) continue
      unknown.push(name)
    }

    if (unknown.length === 0) return 0

    const batch = await fetchLandDataBatch(unknown, signal)
    throwIfAborted(signal)
    for (const [name, landData] of batch) {
      if (!landData) continue
      // Skip if another path already filled landCache (race-safe)
      if (this.getLandSync(name) || this.getLandSync(landData.name)) continue
      const metadata = this.analyzeFromScryfall(landData)
      landCacheService.set(name, metadata, 'scryfall')
      if (landData.name && landData.name.toLowerCase() !== name.toLowerCase()) {
        landCacheService.set(landData.name, metadata, 'scryfall')
      }
    }

    return unknown.length
  }

  /**
   * Check if a card name is a land.
   *
   * @param cardName - The card name to check
   * @returns True if the card is a land
   */
  async isLand(cardName: string): Promise<boolean> {
    const metadata = await this.detectLand(cardName)
    return metadata !== null
  }

  /**
   * Get all lands from a deck list.
   *
   * @param deckList - Array of card names
   * @returns Array of land metadata
   */
  async getLandsFromDeckList(deckList: string[]): Promise<LandMetadata[]> {
    const lands: LandMetadata[] = []

    for (const cardName of deckList) {
      const metadata = await this.detectLand(cardName)
      if (metadata) {
        lands.push(metadata)
      }
    }

    return lands
  }

  /**
   * Get the probability that a land enters untapped at a specific turn.
   *
   * @param land - The land metadata
   * @param turn - The turn number (1-indexed)
   * @param context - Deck context for condition evaluation
   * @returns Probability between 0 and 1
   */
  getUntappedProbability(land: LandMetadata, turn: number, context: DeckContext): number {
    const { type, condition } = land.etbBehavior

    switch (type) {
      case 'always_untapped':
        return 1.0

      case 'always_tapped':
        return 0.0

      case 'conditional':
        if (!condition) return 0.5
        return this.evaluateCondition(condition, turn, context)

      default:
        return 0.5
    }
  }

  // ===========================================================================
  // ANALYSIS METHODS
  // ===========================================================================

  /**
   * Build the sheet of a land from its own rules text (see landReader).
   * Cards with two faces keep their text on the faces. Only a card whose text says nothing about
   * mana falls back to Scryfall's produced_mana, which also lists colors the player cannot count on.
   */
  private analyzeFromScryfall(data: ScryfallLandData): LandMetadata {
    const isLandFace = (face: { type_line?: string }) =>
      /\bLand\b/i.test(face.type_line?.split('—')[0] ?? '')
    const faces = data.card_faces?.filter(isLandFace) ?? []
    const face = faces[0] ?? data
    const oracleText = face.oracle_text || data.oracle_text || ''
    const typeLine = face.type_line || data.type_line || ''
    const reading = readLand({ name: face.name, type_line: typeLine, oracle_text: oracleText })
    const isMDFC = data.layout === 'modal_dfc'

    if (isMDFC && faces.length > 1) {
      // A Pathway: the player picks a face when playing it.
      reading.produces = [
        ...new Set([...reading.produces, ...readLand(faces[1]).produces]),
      ] as LandManaColor[]
    }
    if (!reading.produces.length && !/\badd\b/i.test(oracleText) && data.produced_mana?.length) {
      reading.produces = data.produced_mana.filter((symbol): symbol is LandManaColor =>
        (LAND_MANA_COLORS as string[]).includes(symbol)
      )
      reading.producesAny = reading.produces.length >= 5
      reading.limits = [msg('Its rules text was not found, so its limits are not checked.')]
    }

    return {
      ...reading,
      name: face.name,
      category: isMDFC ? 'pathway' : this.detectCategory(face.name, typeLine, oracleText),
      isCreatureLand: !isMDFC && /becomes? (?:a |an )?\d+\/\d+.*creature/i.test(oracleText),
      hasChannel: !isMDFC && /channel/i.test(oracleText),
      ...(isMDFC && {
        isMDFC: true,
        otherFace: data.card_faces?.find((other) => other.name !== face.name)?.name,
      }),
      confidence: reading.limits?.length ? 70 : 100,
      scryfallData: { oracleText, typeLine, layout: data.layout },
    }
  }

  // ===========================================================================
  // CONDITION EVALUATION
  // ===========================================================================

  /**
   * Evaluate an ETB condition for a specific turn and deck context.
   * Returns probability of entering untapped.
   */
  private evaluateCondition(condition: ETBCondition, turn: number, context: DeckContext): number {
    switch (condition.type) {
      case 'pay_life':
        // Shocklands: depends on strategy
        return context.assumePayLife ? 1.0 : 0.0

      case 'control_lands_max': {
        // Fastlands: untapped if ≤ threshold lands in play
        // At turn N, you have N-1 lands in play when playing this
        const landsInPlayFast = turn - 1
        if (landsInPlayFast <= (condition.threshold || 2)) {
          return 0.95
        }
        if (landsInPlayFast === (condition.threshold || 2) + 1) {
          return 0.3
        }
        return 0.1
      }

      case 'control_lands_min': {
        // Slowlands: untapped if ≥ threshold lands in play
        const landsInPlaySlow = turn - 1
        if (landsInPlaySlow >= (condition.threshold || 2)) {
          return 0.9
        }
        if (landsInPlaySlow === (condition.threshold || 2) - 1) {
          return 0.4
        }
        return 0.1
      }

      case 'control_basic': {
        // Checklands: depends on basic land composition
        const basicTypes = condition.basicTypes || []
        const hasMatchingBasics = basicTypes.some((type) => (context.basicTypeCount[type] || 0) > 0)

        if (!hasMatchingBasics) {
          return 0.0
        }

        // Probability increases with turn and basic count
        const basicRatio = context.basicCount / context.totalLands
        if (turn >= 3) return Math.min(0.9, basicRatio * 1.5 + 0.2)
        if (turn === 2) return Math.min(0.8, basicRatio * 1.2)
        return basicRatio * 0.7
      }

      case 'control_basics_min':
        // Battle lands: need ≥ threshold basic lands
        if (context.basicCount >= (condition.threshold || 2)) {
          return turn >= 3 ? 0.85 : 0.5
        }
        return 0.2

      case 'reveal_card': {
        // Reveal lands: depends on card type ratio
        const types = condition.basicTypes ?? [condition.cardType || '']
        const ratio = types.reduce((sum, type) => sum + context.getCardTypeRatio(type), 0)
        return Math.min(1, ratio) * 0.9
      }

      case 'turn_min':
        return turn >= (condition.threshold || 1) ? 1.0 : 0.0

      case 'turn_threshold':
        // Turn-based (Starting Town)
        return turn <= (condition.threshold || 3) ? 1.0 : 0.0

      default:
        return 0.5
    }
  }

  // ===========================================================================
  // HELPER METHODS
  // ===========================================================================

  /**
   * Detect land category from name, type line, and oracle text.
   */
  private detectCategory(name: string, typeLine: string, oracleText: string): LandCategory {
    // Check each pattern
    for (const { pattern, category } of CATEGORY_PATTERNS) {
      if (typeof pattern === 'function') {
        if (pattern(name, typeLine)) {
          return category
        }
      } else {
        if (pattern.test(oracleText)) {
          return category
        }
      }
    }

    // Check type line for dual land types (shock, check, etc.)
    const typeLineLower = typeLine.toLowerCase()
    const basicTypeCount = ['plains', 'island', 'swamp', 'mountain', 'forest'].filter((t) =>
      typeLineLower.includes(t)
    ).length

    if (basicTypeCount === 2) {
      // Could be shock, check, battle, etc. - analyze ETB
      if (/you may pay 2 life/i.test(oracleText)) return 'shock'
      if (/unless you control two or more basic/i.test(oracleText)) return 'battle'
      if (/unless you control an? .*or/i.test(oracleText)) return 'check'
    }

    // Default to utility if unknown
    return 'utility'
  }
}

// =============================================================================
// SINGLETON EXPORT
// =============================================================================

/** Singleton instance of the land service */
export const landService = new LandService()

/** Export the class for testing */
export { LandService }

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Create a deck context for condition evaluation.
 */
export function createDeckContext(
  lands: LandMetadata[],
  assumePayLife: boolean = true
): DeckContext {
  const basicCount = lands.filter((l) => l.category === 'basic').length

  const basicTypeCount: Record<string, number> = {
    Plains: 0,
    Island: 0,
    Swamp: 0,
    Mountain: 0,
    Forest: 0,
  }

  for (const land of lands) {
    if (land.basicLandTypes) {
      for (const type of land.basicLandTypes) {
        basicTypeCount[type] = (basicTypeCount[type] || 0) + 1
      }
    }
  }

  return {
    totalLands: lands.length,
    basicCount,
    basicTypeCount,
    assumePayLife,
    getCardTypeRatio: (cardType: string) => {
      // Simplified: return ratio of lands with matching basic type
      const typeCount = basicTypeCount[cardType] || 0
      return lands.length > 0 ? typeCount / lands.length : 0
    },
  }
}
