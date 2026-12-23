import { computeBaseCastabilityAtTurn } from './castability/acceleratedAnalyticEngine'
import { landPaymentGroups } from './castability/jointPayment'
import { parsePhysicalCost } from './castability/parsePhysicalCost'
import type { DeckCard } from './deckAnalyzer'

export interface PayableSpells {
  /** Average chance to pay a spell on its turn, one share per copy. Null if none can be measured. */
  average: number | null
  counted: number
  /** Copies whose printed payment uses symbols outside the model, such as Phyrexian mana. */
  skipped: number
  /** Left out because the printed cost is almost never paid in full. */
  reduced: { name: string; copies: number }[]
}

export interface LandsOnlyOdds {
  turn: number
  /** Chance to pay the printed cost on that turn. */
  probability: number
}

/**
 * The one lands-only question of the app: on the play, no mulligan, X=2, each
 * spell on the turn equal to its mana value (at least one). The Castability
 * list, Compare and the Health Score all read this number.
 * `library` is what can be drawn, without commanders or sideboard. Returns null
 * for a payment outside the model, such as Phyrexian mana.
 */
export function landsOnlyOdds(library: DeckCard[]) {
  const lands = library.filter((card) => card.isLand)
  const deck = {
    deckSize: library.reduce((sum, card) => sum + card.quantity, 0),
    totalLands: lands.reduce((sum, card) => sum + card.quantity, 0),
    landColorSources: {},
  }
  const groups = { spell: landPaymentGroups(lands), creature: landPaymentGroups(lands, true) }
  const context = { playDraw: 'PLAY' as const, removalRate: 0, defaultRockSurvival: 1 }
  return (spell: Pick<DeckCard, 'manaCost' | 'isCreature'>): LandsOnlyOdds | null => {
    const cost = parsePhysicalCost(spell.manaCost || '')
    if (cost.unsupportedSymbols) return null
    const turn = Math.max(1, cost.mv)
    if (!cost.mv) return { turn, probability: 1 }
    const landGroups = spell.isCreature ? groups.creature : groups.spell
    const { p2 } = computeBaseCastabilityAtTurn({ ...deck, landGroups }, cost, turn, context)
    return { turn, probability: p2 }
  }
}

/**
 * Zero-cost spells are left out of the average: they say nothing about the lands.
 * So are spells with a cost reduction, whose printed cost would invent a problem.
 */
export function payableSpells(cards: DeckCard[]): PayableSpells {
  const odds = landsOnlyOdds(cards)
  let total = 0
  let counted = 0
  let skipped = 0
  const reduced: PayableSpells['reduced'] = []
  for (const card of cards) {
    if (card.isLand) continue
    const result = odds(card)
    if (!result) {
      skipped += card.quantity
      continue
    }
    if (!parsePhysicalCost(card.manaCost).mv) continue
    if (card.realCost === 'reduced') {
      reduced.push({ name: card.name, copies: card.quantity })
      continue
    }
    total += result.probability * card.quantity
    counted += card.quantity
  }
  return { average: counted ? total / counted : null, counted, skipped, reduced }
}
