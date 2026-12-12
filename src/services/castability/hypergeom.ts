/**
 * Hypergeometric Distribution Utilities
 *
 * Fast hypergeometric calculations for MTG deck analysis.
 * Uses log-factorials for numerical stability.
 * Dynamically grows the factorial table to support arbitrary deck sizes
 * (Cube/Commander/Highlander).
 *
 * @version 1.1 (2026-04-12: dynamic capacity + NaN-safe)
 * @see docs/product/EXPERT_ANALYSES.md
 */

export type PlayDraw = 'PLAY' | 'DRAW'

/**
 * Calculate cards seen by a specific turn
 *
 * @param turn - The turn number (1-indexed)
 * @param playDraw - Whether on the play or draw
 * @returns Number of cards seen by that turn
 *
 * Convention:
 * - Starting hand = 7 cards
 * - PLAY: no draw on turn 1 => seen = 7 + (turn - 1)
 * - DRAW: draw on turn 1 => seen = 7 + turn
 */
export function cardsSeenByTurn(turn: number, playDraw: PlayDraw): number {
  if (!Number.isInteger(turn) || turn <= 0) return 0
  return playDraw === 'PLAY' ? 7 + Math.max(0, turn - 1) : 7 + turn
}

/**
 * NaN-safe clamp to [0, 1].
 * Any non-finite input returns 0 — prevents silent NaN propagation in UI.
 */
export function clampProbability(x: number): number {
  if (!Number.isFinite(x)) return 0
  return Math.max(0, Math.min(1, x))
}

/**
 * Build log-factorial lookup table
 */
function buildLogFactorials(maxN: number): Float64Array {
  const lf = new Float64Array(maxN + 1)
  lf[0] = 0
  for (let i = 1; i <= maxN; i++) {
    lf[i] = lf[i - 1] + Math.log(i)
  }
  return lf
}

/**
 * Hypergeometric distribution calculator
 *
 * Uses log-factorials for numerical stability with large factorials.
 * Pre-computes factorials up to maxN for performance and grows dynamically
 * if a caller requests N > capacity (Cube, Commander, Highlander, etc.).
 */
function validPopulation(N: number, K: number, n: number): boolean {
  return [N, K, n].every(Number.isSafeInteger) && N >= 0 && K >= 0 && K <= N && n >= 0 && n <= N
}

export class Hypergeom {
  private lf: Float64Array
  private maxN: number

  constructor(maxN: number = 200) {
    this.maxN = maxN
    this.lf = buildLogFactorials(maxN)
  }

  /**
   * Ensure the log-factorial table can address up to `n`.
   * Grows the table with a geometric strategy (1.5×) to avoid repeated
   * re-allocations when consecutive requests exceed capacity.
   */
  private ensureCapacity(n: number): void {
    if (n <= this.maxN) return
    const target = Math.max(n, Math.ceil(this.maxN * 1.5))
    this.lf = buildLogFactorials(target)
    this.maxN = target
  }

  /**
   * Log of binomial coefficient C(n, k)
   */
  private logChoose(n: number, k: number): number {
    if (k < 0 || k > n) return -Infinity
    if (n > this.maxN) this.ensureCapacity(n)
    return this.lf[n] - this.lf[k] - this.lf[n - k]
  }

  /**
   * Probability mass function: P(X = k)
   *
   * @param N - Population size (deck size)
   * @param K - Success states in population (e.g., lands)
   * @param n - Number of draws (cards seen)
   * @param k - Desired successes
   * @returns Probability of exactly k successes, NaN-safe (0 on invalid input)
   */
  pmf(N: number, K: number, n: number, k: number): number {
    if (!Number.isFinite(N) || !Number.isFinite(K) || !Number.isFinite(n) || !Number.isFinite(k)) {
      return 0
    }
    if (!validPopulation(N, K, n) || !Number.isInteger(k)) return 0

    this.ensureCapacity(N)

    const kMin = Math.max(0, n - (N - K))
    const kMax = Math.min(K, n)
    if (k < kMin || k > kMax) return 0

    const logP = this.logChoose(K, k) + this.logChoose(N - K, n - k) - this.logChoose(N, n)

    const p = Math.exp(logP)
    return Number.isFinite(p) ? p : 0
  }

  /**
   * Cumulative probability: P(X >= kMin)
   */
  atLeast(N: number, K: number, n: number, kMin: number): number {
    if (
      !Number.isFinite(N) ||
      !Number.isFinite(K) ||
      !Number.isFinite(n) ||
      !Number.isFinite(kMin)
    ) {
      return 0
    }
    if (!validPopulation(N, K, n)) return 0
    kMin = Math.ceil(kMin)
    this.ensureCapacity(N)

    const kMax = Math.min(K, n)
    if (kMin <= 0) return 1
    if (kMin > kMax) return 0

    let sum = 0
    for (let k = kMin; k <= kMax; k++) {
      sum += this.pmf(N, K, n, k)
    }

    return clampProbability(sum)
  }

  /**
   * Cumulative probability: P(X <= kMax)
   */
  atMost(N: number, K: number, n: number, kMax: number): number {
    if (
      !Number.isFinite(N) ||
      !Number.isFinite(K) ||
      !Number.isFinite(n) ||
      !Number.isFinite(kMax)
    ) {
      return 0
    }
    if (!validPopulation(N, K, n)) return 0
    kMax = Math.floor(kMax)
    this.ensureCapacity(N)

    const kMin = Math.max(0, n - (N - K))
    if (kMax < kMin) return 0

    let sum = 0
    const upper = Math.min(kMax, K, n)
    for (let k = kMin; k <= upper; k++) {
      sum += this.pmf(N, K, n, k)
    }

    return clampProbability(sum)
  }

  /**
   * Probability of drawing at least one copy of a card
   */
  atLeastOneCopy(deckSize: number, copies: number, cardsSeen: number): number {
    return this.atLeast(deckSize, copies, cardsSeen, 1)
  }

  /**
   * Probability of exactly k copies
   */
  exactCopies(deckSize: number, copies: number, cardsSeen: number, k: number): number {
    return this.pmf(deckSize, copies, cardsSeen, k)
  }
}

/**
 * Singleton instance — table grows on demand, so the initial size is just
 * a warm-start optimization for 60-card Constructed decks.
 */
export const hypergeom = new Hypergeom(200)
