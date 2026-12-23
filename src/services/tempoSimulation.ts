import type { DeckCard } from './deckAnalyzer'
import { aggregateDeckCards, isLibraryCard } from './deckCardAggregation'
import { prepareTempo } from './tempo'
import { createSeededRng } from './seededRng'
import { parsePhysicalCost } from './castability/parsePhysicalCost'
import { msg } from '../i18n/message'

export interface TempoOptions {
  seed: number
  samples: number
  draw: boolean
}
type Estimate = { percentage?: number; reason?: string; interval?: number[] }
export type TempoResult = {
  A: Estimate
  B: Estimate
  delta?: number
  margin?: number
  gains?: number
  losses?: number
}

// Invert the binomial Chernoff tails. For the two discordant outcomes,
// bound four tails at .0125 each. No independence between A and B assumed.
function bounds(hits: number, n: number, tails = 2) {
  const x = hits / n
  return [0, 1].map((end) => {
    let near = x,
      far = end
    for (let i = 0; i < 48; i++) {
      const p = (near + far) / 2
      const kl = (x ? x * Math.log(x / p) : 0) + (x < 1 ? (1 - x) * Math.log((1 - x) / (1 - p)) : 0)
      if (n * kl > Math.log(tails / 0.05)) far = p
      else near = p
    }
    return far * 100
  })
}

function population(cards: DeckCard[], seen: number) {
  const library = cards
    .filter(isLibraryCard)
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  const size = library.reduce((n, c) => n + c.quantity, 0)
  if (
    size < seen ||
    size > 250 ||
    library.some(
      (c) =>
        !Number.isSafeInteger(c.quantity) ||
        c.quantity < 1 ||
        c.resolved !== true ||
        typeof c.isLand !== 'boolean'
    )
  )
    throw Error(msg('Verify all library cards and quantities (up to 250).'))
  return aggregateDeckCards(library)
}

// Common physical copies occupy matching positions, even when a land is replaced.
// Every marginal permutation is still uniform. Unequal sizes share random ranks.
function positions(left: DeckCard[], right: DeckCard[]) {
  const names = (deck: DeckCard[]) =>
    deck.flatMap((c) => Array.from({ length: c.quantity }, (_, i) => JSON.stringify([c.name, i])))
  const a = names(left),
    b = names(right)
  function order(keys: string[], other: Set<string>) {
    const same: number[] = [],
      rest: number[] = []
    keys.forEach((key, i) => (other.has(key) ? same : rest).push(i))
    return [...same, ...rest]
  }
  return [order(a, new Set(b)), order(b, new Set(a))]
}

export function simulateTempo(
  a: DeckCard[],
  b: DeckCard[],
  cost: string,
  { seed, samples, draw }: TempoOptions
): TempoResult {
  try {
    const payment = parsePhysicalCost(cost)
    const turn = Math.max(1, payment.mv)
    if (payment.unsupportedSymbols || turn > 8)
      throw Error(msg('Requires a verified payment at T1–8.'))
    if (
      !Number.isInteger(seed) ||
      seed < 0 ||
      seed > 0xffffffff ||
      !Number.isInteger(samples) ||
      samples < 1 ||
      samples > 10000 ||
      typeof draw !== 'boolean'
    )
      throw Error(msg('Invalid simulation settings.'))
    const opening = draw ? 8 : 7,
      seen = opening + turn - 1
    const left = population(a, seen),
      right = population(b, seen)
    const A = prepareTempo(left, cost, turn),
      B = prepareTempo(right, cost, turn)
    if ('reason' in A || 'reason' in B)
      return {
        A: 'reason' in A ? A : { reason: msg('Other list unsupported.') },
        B: 'reason' in B ? B : { reason: msg('Other list unsupported.') },
      }
    const [ia, ib] = positions(left, right)
    const rng = createSeededRng(seed)
    let hitsA = 0,
      hitsB = 0,
      gains = 0,
      losses = 0
    for (let i = 0; i < samples; i++) {
      const ranks = Array.from({ length: seen }, () => rng())
      const deal = (indices: number[]) => {
        const pool = indices.slice()
        return ranks.map((u, j) => {
          const k = j + Math.floor(u * (pool.length - j))
          const index = pool[k]
          pool[k] = pool[j]
          return index
        })
      }
      const x = A.canPay(deal(ia), opening),
        y = B.canPay(deal(ib), opening)
      if (x) hitsA++
      if (y) hitsB++
      if (y && !x) gains++
      if (x && !y) losses++
    }
    const estimate = (n: number) => ({
      percentage: (100 * n) / samples,
      interval: bounds(n, samples),
    })
    const delta = (100 * (gains - losses)) / samples
    const [gl, gu] = bounds(gains, samples, 4),
      [ll, lu] = bounds(losses, samples, 4)
    return {
      A: estimate(hitsA),
      B: estimate(hitsB),
      delta,
      gains,
      losses,
      margin: Math.max(delta - gl + lu, gu - ll - delta),
    }
  } catch (e) {
    const reason = e instanceof Error ? e.message : msg('Simulation unavailable.')
    return { A: { reason }, B: { reason } }
  }
}
