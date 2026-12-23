import type { DeckCard } from '../services/deckAnalyzer'

/** Short notes shown next to a number, in the list and in Compare. */
export function costNotes(card: Pick<DeckCard, 'firstHalfOnly'>): string[] {
  return card.firstHalfOnly ? ['First half only'] : []
}

/**
 * Same deck snapshot, whatever the version that saved it. Notes added since
 * then are ignored, and a two-half cost is reduced to its first half. Saved
 * numbers are never reused, so a file from an older version stays readable.
 */
export function sameCards(saved: unknown, cards: DeckCard[]): boolean {
  const comparable = (list: unknown[]) =>
    JSON.stringify(
      list.map((item) => {
        const { firstHalfOnly, ...card } = (item ?? {}) as Partial<DeckCard>
        const cost = card.manaCost
        return firstHalfOnly || cost?.includes('//')
          ? { ...card, manaCost: cost?.split('//')[0].trim(), cmc: 0, colors: [] }
          : card
      })
    )
  return Array.isArray(saved) && comparable(saved) === comparable(cards)
}
