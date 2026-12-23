import { msg, msgf } from '../i18n/message'

/**
 * Pure decklist parsing utilities (T08).
 * No network, no Scryfall — text in → structured fields out.
 */

/**
 * French basic lands. Scryfall calls "Forêt" and "Île" ambiguous, so they are translated here.
 * Keys carry no accent: players often leave them out.
 */
const FRENCH_BASICS: Record<string, string> = {
  plaine: 'Plains',
  ile: 'Island',
  marais: 'Swamp',
  montagne: 'Mountain',
  foret: 'Forest',
  lande: 'Wastes',
  // i18n-ignore: card name
  'plaine enneigee': 'Snow-Covered Plains',
  // i18n-ignore: card name
  'ile enneigee': 'Snow-Covered Island',
  // i18n-ignore: card name
  'marais enneige': 'Snow-Covered Swamp',
  // i18n-ignore: card name
  'montagne enneigee': 'Snow-Covered Mountain',
  // i18n-ignore: card name
  'foret enneigee': 'Snow-Covered Forest',
}

const withoutAccents = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/**
 * Normalize card names from any source (MTGA, MTGO, Moxfield, manual input)
 * into the front-face name that Scryfall's `exact=` endpoint accepts.
 *
 * Handles:
 * - MTGA set codes and collector numbers: "Card (SET) 123"
 * - Arena markers: "*CMDR*", "*F*", "*E*", "*CMP*", "*COMPANION*"
 * - Adventure/DFC split notation: "Front // Back" → "Front"
 * - Arena rebalanced "A-" prefix
 * - Unicode whitespace (nbsp, ideographic space)
 * - French basic lands: "Forêt" → "Forest"
 */
export function cleanCardName(name: string): string {
  const cleaned = name
    // Normalize unicode whitespace to regular space
    .replace(/[\u00A0\u2000-\u200B\u3000]/g, ' ')
    // Strip Arena markers (*CMDR*, *F*, *E*, *CMP*, *COMPANION*, etc.)
    .replace(/\s*\*[A-Z]+\*\s*/gi, ' ')
    // Remove MTGA set codes and collector numbers: "(SET) 123", "(SET) 123a"
    .replace(/\s*\([A-Z0-9]{2,4}\)\s*\d+[a-z★]?\s*$/i, '')
    // Remove "A-" prefix for Arena rebalanced cards
    .replace(/^A-/, '')
    // Take only the front face for DFC/adventure/split cards: "Front // Back"
    // Scryfall `exact=` rejects the full "//" form for DFCs like
    // "Fable of the Mirror-Breaker // Reflection of Kiki-Jiki". The front
    // face alone is always accepted.
    .split(/\s*\/\/\s*/)[0]
    // Collapse runs of whitespace and trim
    .replace(/\s+/g, ' ')
    .trim()
  return FRENCH_BASICS[withoutAccents(cleaned).toLowerCase()] ?? cleaned
}

/** Exact printing carried by an Arena export: "Loup embusqué (FDN) 98". */
export interface CardPrinting {
  set: string
  number: string
}

// Arena kept its own code for Dominaria.
const SCRYFALL_SET: Record<string, string> = { dar: 'dom' }

function readPrinting(rawName: string): CardPrinting | undefined {
  const match = rawName
    .replace(/\s*\*[A-Z]+\*\s*/gi, ' ')
    .match(/\(([A-Z0-9]{2,4})\)\s*(\d+[a-z★]?)\s*$/i)
  if (!match) return undefined
  const set = match[1].toLowerCase()
  // Alchemy codes such as Y24 do not number cards the way Scryfall does.
  if (/^y\d\d$/.test(set)) return undefined
  return { set: SCRYFALL_SET[set] ?? set, number: match[2].toLowerCase() }
}

/**
 * Detect which line index marks the start of the sideboard section,
 * using a pre-scan heuristic when no explicit marker is present.
 *
 * Handles:
 * - Explicit markers: "Sideboard", "Sideboard:", "// Sideboard", "SB:", "# Sideboard"
 * - Inline SB: prefix: "SB: 2 Rest in Peace"
 * - Blank-line separation: a blank line between a main block (40-100 cards) and a tail block (1-15 cards)
 *
 * Returns the 0-based line index where sideboard starts, or -1 if no sideboard detected.
 */
export function detectSideboardStartLine(lines: string[]): number {
  const cardPatterns = [/^(\d+)\s+(.+)$/, /^(\d+)x\s+(.+)$/i, /^(.+)\s+x(\d+)$/i]
  const sideboardMarkers = [/^sideboard:?$/i, /^\/\/\s*sideboard/i, /^sb:?$/i, /^#\s*sideboard/i]
  const sectionMarkers = [
    ...sideboardMarkers,
    /^(deck|maybeboard|commander|companion):?$/i,
    /^\/\/\s*(deck|maybeboard)/i,
  ]

  // Check for explicit sideboard marker first
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (sideboardMarkers.some((m) => m.test(trimmed))) {
      return i
    }
  }

  // Check for inline SB: prefix (e.g., "SB: 2 Rest in Peace")
  for (let i = 0; i < lines.length; i++) {
    if (/^sb:\s*\d+/i.test(lines[i].trim())) {
      return i
    }
  }

  // No explicit marker — look for blank-line separation
  const parseQty = (line: string): number => {
    const trimmed = line.trim()
    if (!trimmed) return 0
    if (sectionMarkers.some((m) => m.test(trimmed))) return 0
    for (const pattern of cardPatterns) {
      const m = trimmed.match(pattern)
      if (m) {
        return pattern === cardPatterns[2] ? parseInt(m[2]) : parseInt(m[1])
      }
    }
    return 0
  }

  // Collect blank-line positions
  const blankLineIndices: number[] = []

  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) {
      blankLineIndices.push(i)
    }
  }

  // Canonical complete-deck sizes that should NOT be treated as main+sideboard
  // splits when no explicit marker is present. This kills the false positive
  // on MTGGoldfish/Moxfield category-grouped exports (audit C3, 2026-04-13)
  // where blank lines separate Creatures / Spells / Lands sections inside a
  // single 60-card main deck.
  const CANONICAL_TOTAL_NO_SIDEBOARD = new Set([40, 60, 80, 99, 100])

  // Try each blank line as a potential main/side split (prefer the last valid one)
  for (let b = blankLineIndices.length - 1; b >= 0; b--) {
    const splitIdx = blankLineIndices[b]

    let cardsBefore = 0
    let cardsAfter = 0

    for (let i = 0; i < splitIdx; i++) {
      cardsBefore += parseQty(lines[i])
    }
    for (let i = splitIdx + 1; i < lines.length; i++) {
      cardsAfter += parseQty(lines[i])
    }

    // Heuristic: main deck is 40-100 cards, sideboard is 1-15 cards
    if (cardsBefore >= 40 && cardsBefore <= 100 && cardsAfter >= 1 && cardsAfter <= 15) {
      // Reject if the total looks like a complete deck (no sideboard expected).
      // Standard/Pioneer/Modern with sideboard = 75. Limited with sideboard = 55-90.
      // Commander = 100 (no SB), Limited deck = 40 (no SB), Standard no-SB = 60.
      if (CANONICAL_TOTAL_NO_SIDEBOARD.has(cardsBefore + cardsAfter)) {
        continue
      }
      return splitIdx
    }
  }

  return -1 // No sideboard detected
}

/** Quantity + raw name patterns used across decklist formats. */
export const DECKLIST_LINE_PATTERNS = [
  /^(\d+)\s+(?:x\s+)?(.+)$/i,
  /^(\d+)x\s+(.+)$/i,
  /^(.+)\s+x(\d+)$/i,
] as const

/**
 * Parse a single decklist line into quantity + raw name, or null if not a card line.
 */
export function parseDecklistLine(line: string): { quantity: number; name: string } | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  for (const pattern of DECKLIST_LINE_PATTERNS) {
    const match = trimmed.match(pattern)
    if (match) {
      if (pattern === DECKLIST_LINE_PATTERNS[2]) {
        return { quantity: parseInt(match[2], 10), name: match[1].trim() }
      }
      return { quantity: parseInt(match[1], 10), name: match[2].trim() }
    }
  }
  return null
}

/**
 * Compatibility delegate: preserve explicit command zones; never infer one
 * from the card count or the order of a list.
 */
export function applyCommanderFallback<
  T extends { isCommander?: boolean; isLand?: boolean; isSideboard?: boolean; quantity?: number },
>(cards: T[]): T[] {
  // A card count or ordering does not identify a command zone.
  // Preserve only explicit Commander headers / markers supplied by the user.
  return cards
}

/** Product resource limits, not tournament legality rules. All imported zones count. */
export const DECKLIST_MAX_CARDS = 250
export const DECKLIST_MAX_CHARACTERS = 20_000
export const DECKLIST_NAME_MAX = 200
export type DeckSection = 'main' | 'sideboard' | 'commander' | 'maybeboard' | 'companion'
export interface ParsedDeckEntry {
  name: string
  quantity: number
  section: DeckSection
  line: number
  printing?: CardPrinting
}

function sectionHeader(line: string): DeckSection | undefined {
  const header = withoutAccents(line)
    .replace(/^(?:\/\/|#)\s*/, '')
    .replace(/\s*:$/, '')
    .replace(/\s*\(\d+\)$/, '')
    .trim()
    .toLowerCase()
  if (/^(deck|main\s*board|main\s*deck|main|deck principal)$/.test(header)) return 'main'
  if (/^(sideboard|side|sb|reserve)$/.test(header)) return 'sideboard'
  if (/^(commanders?|commandants?)$/.test(header)) return 'commander'
  if (header === 'compagnon') return 'companion'
  if (header === 'maybeboard' || header === 'companion') return header
  return undefined
}
const CATEGORY_HEADER =
  /^(?:(?:\/\/|#)\s*)?(?:creatures?|lands?|spells?|instants?|sorceries|artifacts?|enchantments?|planeswalkers?|battles?|terrains?|sorts?|ephemeres?|rituels?|artefacts?|enchantements?|batailles?)(?:\s*\(\d+\))?\s*:?$/i
const isCategoryHeader = (line: string) => CATEGORY_HEADER.test(withoutAccents(line))

/** Canonical input boundary. Never resolve or allocate copies before this returns. */
export function parseDecklist(text: string): { entries: ParsedDeckEntry[]; warnings: string[] } {
  if (text.length > DECKLIST_MAX_CHARACTERS) {
    throw new Error(
      msgf('Decklist exceeds {DECKLIST_MAX_CHARACTERS} characters.', { DECKLIST_MAX_CHARACTERS })
    )
  }
  const lines = text.split(/\r?\n/)
  // Explicit exports define their own populations. Inline prefixes never change state.
  const explicit = lines.some(
    (line) =>
      sectionHeader(line.trim()) || isCategoryHeader(line.trim()) || /^sb:/i.test(line.trim())
  )
  const split = explicit ? -1 : detectSideboardStartLine(lines)
  const entries: ParsedDeckEntry[] = []
  const warnings: string[] = []
  let section: DeckSection = 'main'
  let total = 0
  lines.forEach((raw, index) => {
    const line = raw.trim()
    if (!line) {
      if (index === split) {
        section = 'sideboard'
        warnings.push(
          msgf(
            'Line {v}: blank separator interpreted as Sideboard; use explicit Deck/Sideboard headers to remove ambiguity.',
            { v: index + 1 }
          )
        )
      }
      return
    }
    const header = sectionHeader(line)
    if (header) {
      section = header
      return
    }
    if (isCategoryHeader(line)) return
    if (/^(?:\/\/|#)/.test(line)) return
    const inline = /^sb:\s*/i.test(line)
    const parsed = parseDecklistLine(line.replace(/^sb:\s*/i, ''))
    const fail = (reason: string): never => {
      throw new Error(msgf('Line {line}: {problem}', { line: index + 1, problem: reason }))
    }
    if (!parsed)
      return fail(
        msg('expected a quantity and card name (for example, 4 Forest). No analysis was started.')
      )
    if (
      !Number.isSafeInteger(parsed.quantity) ||
      parsed.quantity < 1 ||
      parsed.quantity > DECKLIST_MAX_CARDS
    ) {
      return fail(
        msgf('quantity must be a safe whole number from 1 to {DECKLIST_MAX_CARDS}.', {
          DECKLIST_MAX_CARDS,
        })
      )
    }
    const name = cleanCardName(parsed.name)
    if (!name || name.length > DECKLIST_NAME_MAX)
      return fail(
        msgf('card name must contain 1–{DECKLIST_NAME_MAX} characters.', { DECKLIST_NAME_MAX })
      )
    total += parsed.quantity
    if (total > DECKLIST_MAX_CARDS)
      return fail(
        msgf('import exceeds {DECKLIST_MAX_CARDS} total cards across all sections.', {
          DECKLIST_MAX_CARDS,
        })
      )
    const entrySection = inline
      ? 'sideboard'
      : /\*(?:CMP|COMPANION)\*/i.test(parsed.name)
        ? 'companion'
        : /\*CMDR\*/i.test(parsed.name)
          ? 'commander'
          : section
    const printing = readPrinting(parsed.name)
    entries.push({
      name,
      quantity: parsed.quantity,
      section: entrySection,
      line: index + 1,
      ...(printing && { printing }),
    })
    if (entrySection === 'maybeboard' || entrySection === 'companion') {
      warnings.push(
        msgf('Line {v}: {entrySection} excluded from analysis ({quantity} {name}).', {
          v: index + 1,
          entrySection,
          quantity: parsed.quantity,
          name,
        })
      )
    }
  })
  if (!entries.some((entry) => entry.section === 'main')) {
    throw new Error(
      msg(
        'No main-deck cards found. Enter a quantity and card name, and use Deck to start the main section.'
      )
    )
  }
  return { entries, warnings }
}
