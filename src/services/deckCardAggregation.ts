import type { DeckCard } from './deckAnalyzer'

export function deckCardNameKey(name: string): string {
  return name.normalize('NFC').toLowerCase()
}

/** Input cards carry the resolver's canonical name. Keep copies in separate zones. */
export function aggregateDeckCards(cards: readonly DeckCard[]): DeckCard[] {
  const groups = new Map<string, DeckCard>()
  for (const card of cards) {
    const zone = card.isSideboard ? 'sideboard' : card.isCommander ? 'commander' : 'library'
    const key = `${zone}:${deckCardNameKey(card.name)}`
    const existing = groups.get(key)
    if (existing) {
      const metadata = existing.resolved === false && card.resolved === true ? card : existing
      const typedAs = [...new Set([...(existing.typedAs ?? []), ...(card.typedAs ?? [])])]
      groups.set(key, {
        ...metadata,
        quantity: existing.quantity + card.quantity,
        typedAs: typedAs.length ? typedAs : undefined,
      })
    } else {
      groups.set(key, card)
    }
  }
  return [...groups.values()]
}

/** Cards in the drawable library, including cards whose resolution is pending. */
export function isLibraryCard(card: { isSideboard?: boolean; isCommander?: boolean }): boolean {
  return !card.isSideboard && !card.isCommander
}
