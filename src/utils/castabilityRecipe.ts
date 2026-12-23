import type { AccelerationSettings } from '../contexts/accelerationState'
import type { DeckCard } from '../services/deckAnalyzer'
import { aggregateDeckCards } from '../services/deckCardAggregation'
import { FORMAT_REMOVAL_RATES, type ProducerManaCost } from '../types/manaProducers'
import { sameCards } from './spellCost'
import type { SideboardSwap } from '../components/analyzer/SideboardSwapEditor'
import { msg } from '../i18n/message'

export const recipeModels = { exact: 'goldfish-v1', estimate: 'joint-lands-v1' } as const
/** Only settings and swaps are restored, so older estimate recipes remain readable. */
const readableModels = { exact: ['goldfish-v1'], estimate: ['joint-lands-v1', 'source-count-v1'] }
export const recipeSchema = 'manatuner.castability/v1'

export interface RecipeRow {
  status: 'exact' | 'estimate' | 'unavailable' | 'pending'
  cost?: ProducerManaCost
  turn?: number
  probability?: number
  landsOnly?: number
  perfectLandDrops?: number
  sources?: Record<string, number>
  reason?: string
}

export interface RecipeControls {
  scope: 'main' | 'postboard'
  swaps: SideboardSwap[]
  model: 'exact' | 'estimate'
  settings: AccelerationSettings
  producerRevision: string
}

// Consume copies from the original zones independently, including names present in both.
export function applySwaps(cards: DeckCard[], swaps: SideboardSwap[]) {
  const library = cards.filter((c) => !c.isSideboard).map((c) => ({ ...c }))
  if (!swaps.length) return library
  const side = cards.filter((c) => c.isSideboard).map((c) => ({ ...c }))
  const incoming: DeckCard[] = []
  for (const { cardIn, cardOut, quantity } of swaps) {
    const from = side.find((c) => c.name === cardIn && !c.isCommander)
    const to = library.find((c) => c.name === cardOut && !c.isCommander)
    if (
      !from ||
      !to ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > from.quantity ||
      quantity > to.quantity
    )
      throw new Error(msg('Invalid swap for this deck. Check zones and quantities.'))
    from.quantity -= quantity
    to.quantity -= quantity
    incoming.push({ ...from, quantity, isSideboard: false })
  }
  return aggregateDeckCards([...library.filter((c) => c.quantity > 0), ...incoming])
}

// Imported results, producer definitions and metadata never enter a calculation.
export function readControls(raw: string, cards: DeckCard[]): RecipeControls {
  const data = JSON.parse(raw)
  if (data?.schema !== recipeSchema) throw new Error(msg('Unsupported Castability recipe version.'))
  if (!sameCards(data.originalCards, cards))
    throw new Error(msg('Analyze the original list first. Card order, zones or metadata differ.'))
  const { scope, model, swaps, settings } = data
  if (
    !['main', 'postboard'].includes(scope) ||
    !['exact', 'estimate'].includes(model) ||
    !readableModels[model as keyof typeof readableModels].includes(data.modelVersion) ||
    !Array.isArray(data.producers) ||
    !Array.isArray(swaps) ||
    swaps.length > cards.reduce((sum, c) => sum + (c.isSideboard ? c.quantity : 0), 0) ||
    (scope === 'main' && swaps.length) ||
    (scope === 'postboard' && !cards.some((c) => c.isSideboard)) ||
    !settings ||
    typeof settings.format !== 'string' ||
    !Object.prototype.hasOwnProperty.call(FORMAT_REMOVAL_RATES, settings.format) ||
    !['PLAY', 'DRAW'].includes(settings.playDraw) ||
    typeof settings.showAcceleration !== 'boolean' ||
    (settings.customRemovalRate !== null &&
      (!Number.isFinite(settings.customRemovalRate) ||
        settings.customRemovalRate < 0 ||
        settings.customRemovalRate > 1))
  )
    throw new Error(msg('Invalid board or settings.'))
  const checked = swaps.map(({ cardIn, cardOut, quantity }: SideboardSwap) => ({
    cardIn,
    cardOut,
    quantity,
  }))
  applySwaps(cards, checked)
  return {
    scope,
    model,
    swaps: checked,
    settings,
    producerRevision: JSON.stringify(data.producers),
  }
}
