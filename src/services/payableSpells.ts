import { computeBaseCastabilityAtTurn } from './castability/acceleratedAnalyticEngine'
import { landPaymentGroups } from './castability/jointPayment'
import { parsePhysicalCost } from './castability/parsePhysicalCost'
import type { DeckCard } from './deckAnalyzer'

export interface PayableSpell {
  name: string
  quantity: number
  manaCost: string
  turn: number
  probability: number
}

export interface PayableSpells {
  /** Average chance to pay a spell on its turn, one share per copy. Null if none can be measured. */
  average: number | null
  counted: number
  /** Copies whose printed payment uses symbols outside the model, such as Phyrexian mana. */
  skipped: number
  /** Measured spells, starting with those that lower the average most: copies times misses. */
  spells: PayableSpell[]
}

/**
 * Lands only, on the play, no mulligan, each spell on the turn equal to its
 * mana value. Zero-cost spells are left out: they say nothing about the lands.
 * `cards` is the drawable library, without commanders or sideboard.
 */
export function payableSpells(cards: DeckCard[]): PayableSpells {
  const lands = cards.filter((card) => card.isLand)
  const deck = {
    deckSize: cards.reduce((sum, card) => sum + card.quantity, 0),
    totalLands: lands.reduce((sum, card) => sum + card.quantity, 0),
    landColorSources: {},
  }
  const groups = { spell: landPaymentGroups(lands), creature: landPaymentGroups(lands, true) }
  const context = { playDraw: 'PLAY' as const, removalRate: 0, defaultRockSurvival: 1 }
  let total = 0
  let counted = 0
  let skipped = 0
  const spells: PayableSpell[] = []
  for (const card of cards) {
    if (card.isLand) continue
    const cost = parsePhysicalCost(card.manaCost)
    if (cost.unsupportedSymbols) {
      skipped += card.quantity
      continue
    }
    if (!cost.mv) continue
    const landGroups = card.isCreature ? groups.creature : groups.spell
    const { p2 } = computeBaseCastabilityAtTurn({ ...deck, landGroups }, cost, cost.mv, context)
    total += p2 * card.quantity
    counted += card.quantity
    const { name, quantity, manaCost } = card
    spells.push({ name, quantity, manaCost, turn: cost.mv, probability: p2 })
  }
  const cost = (spell: PayableSpell) => spell.quantity * (1 - spell.probability)
  spells.sort((a, b) => cost(b) - cost(a) || a.probability - b.probability)
  return { average: counted ? total / counted : null, counted, skipped, spells }
}
