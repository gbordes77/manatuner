import type { DeckCard } from '../services/deckAnalyzer'
import { msg } from '../i18n/message'

/**
 * reduced: the printed cost is almost never paid in full.
 * alternative: the card also offers another payment.
 */
export type RealCost = 'reduced' | 'alternative'

/**
 * Read from the card's own rules text. Reminder text and quoted abilities are
 * dropped, so a card that gives Convoke to other spells is not marked.
 * Scryfall's `keywords` cannot tell the two apart.
 */
export function realCostFromText(oracleText?: string): RealCost | undefined {
  const lines = (oracleText ?? '')
    .replace(/’/g, "'")
    .replace(/\([^)]*\)|"[^"]*"/g, '')
    .split('\n')
    .map((line) => line.trim())
  const isReduction = (line: string) =>
    /\bthis spell costs [^.]*\bless to cast\b/i.test(line) ||
    // A keyword line, such as "Convoke, delve". "… have convoke" is about other spells.
    (!/\b(?:have|has|gains?|with)\b/i.test(line) &&
      line
        .split(/[,;]/)
        .some((part) => /^(?:delve|convoke|improvise|affinity for .+)$/i.test(part.trim())))
  if (lines.some(isReduction)) return 'reduced'
  const isAlternative = (line: string) =>
    /^(?:suspend (?:\d+|X)|spectacle|evoke|warp)\s*(?:—|\{)/i.test(line) ||
    /\brather than pay this spell's mana cost\b/i.test(line)
  return lines.some(isAlternative) ? 'alternative' : undefined
}

const symbolsOf = (cost: string) => [...cost.matchAll(/\{([^}]+)\}/g)].map(([, symbol]) => symbol)
const genericOf = (symbols: string[]) =>
  symbols.reduce((sum, symbol) => sum + (/^\d+$/.test(symbol) ? Number(symbol) : 0), 0)
const isColored = (symbol: string) => !/^\d+$/.test(symbol)

/**
 * A Spree spell always pays for at least one of its modes, so its printed cost alone never casts
 * it. Returns the printed cost plus the cheapest mode; between equal prices, the one with fewer
 * colored symbols. Undefined for every other card.
 */
export function cheapestModeCost(printedCost: string, oracleText?: string): string | undefined {
  if (!/^Spree\b/m.test(oracleText ?? '')) return undefined
  const modes = [...oracleText!.matchAll(/^\+ ((?:\{[^}]+\})+) —/gm)].map(([, cost]) => {
    const symbols = symbolsOf(cost)
    const colored = symbols.filter(isColored)
    return { colored, generic: genericOf(symbols), price: genericOf(symbols) + colored.length }
  })
  const [mode] = modes.sort((a, b) => a.price - b.price || a.colored.length - b.colored.length)
  if (!mode) return undefined
  const printed = symbolsOf(printedCost)
  const generic = genericOf(printed) + mode.generic
  return [...(generic ? [generic] : []), ...printed.filter(isColored), ...mode.colored]
    .map((symbol) => `{${symbol}}`)
    .join('')
}

/** Short notes shown next to a number, in the list and in Compare. */
export function costNotes(
  card: Pick<DeckCard, 'firstHalfOnly' | 'cheapestMode' | 'realCost'>
): string[] {
  return [
    ...(card.cheapestMode ? [msg('Cheapest mode')] : []),
    ...(card.firstHalfOnly ? [msg('First half only')] : []),
    ...(card.realCost === 'reduced' ? [msg('Real cost is lower')] : []),
    ...(card.realCost === 'alternative' ? [msg('Can be cast another way')] : []),
  ]
}

/**
 * Same deck snapshot, whatever the version that saved it. Notes added since
 * then are ignored, and a two-half cost is reduced to its first half. Saved
 * numbers are never reused, so a file from an older version stays readable.
 * Until 2.10.1 a few spells were saved as lands, under their full two-face name.
 * Until 2.13.1 a Spree spell was saved without the cost of its mode.
 */
export function sameCards(saved: unknown, cards: DeckCard[]): boolean {
  const savedAsLand = new Set(
    (Array.isArray(saved) ? saved : [])
      .filter((card) => card?.isLand)
      .map((card) => String(card.name).split(' // ')[0])
  )
  const cheapestMode = new Set(cards.filter((card) => card.cheapestMode).map(({ name }) => name))
  const comparable = (list: unknown[]) =>
    JSON.stringify(
      list.map((item) => {
        const card = (item ?? {}) as Partial<DeckCard>
        // JSON drops undefined keys, so older files compare equal.
        const plain = {
          ...card,
          firstHalfOnly: undefined,
          cheapestMode: undefined,
          realCost: undefined,
          typeLine: undefined,
          devoid: undefined,
        }
        const name = String(card.name).split(' // ')[0]
        // What a version understood of a land can improve. The deck is still the same.
        if (card.isLand || savedAsLand.has(name))
          return {
            name,
            quantity: card.quantity,
            isSideboard: card.isSideboard,
            isCommander: card.isCommander,
          }
        if (cheapestMode.has(name)) return { ...plain, manaCost: '', cmc: 0 }
        const cost = card.manaCost
        return card.firstHalfOnly || cost?.includes('//')
          ? { ...plain, manaCost: cost?.split('//')[0].trim(), cmc: 0, colors: [] }
          : plain
      })
    )
  return Array.isArray(saved) && comparable(saved) === comparable(cards)
}
