import { WUBRG_COLORS } from '../types'

type DeckColor = (typeof WUBRG_COLORS)[number]
interface ColoredDeck {
  cards?: { isLand?: boolean; isSideboard?: boolean; colors?: string[] }[]
  colorDistribution?: Partial<Record<string, number>>
}

/**
 * Colors of a deck, WUBRG only: those of its spells. Lands say nothing here, because
 * Multiversal Passage or City of Brass can make five colors in a two-color deck.
 * They only decide for a list without colored spells. Colorless is not a deck color.
 */
export function deckColors(analysis?: ColoredDeck | null): DeckColor[] {
  const spells = new Set(
    (analysis?.cards ?? [])
      .filter((card) => !card.isLand && !card.isSideboard)
      .flatMap((card) => card.colors ?? [])
  )
  const fromSpells = WUBRG_COLORS.filter((color) => spells.has(color))
  return fromSpells.length
    ? fromSpells
    : WUBRG_COLORS.filter((color) => (analysis?.colorDistribution?.[color] ?? 0) > 0)
}
