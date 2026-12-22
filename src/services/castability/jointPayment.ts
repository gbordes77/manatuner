/**
 * Joint land payment: the probability that the drawn lands can pay every pip
 * at once, each land being tapped a single time.
 *
 * It replaces the minimum of the per-color probabilities, which is only an
 * upper bound of that event. The draw is exact (multivariate hypergeometric)
 * and the assignment is a matching. The one approximation is the entry of
 * conditional lands, reduced to the turns on which they arrive untapped.
 *
 * Order can be eliminated. With one land drop per turn, n <= T lands among the
 * cards seen by turn T can always be deployed by turn T, because each turn
 * draws at most one of them. Two cases remain: a land that enters tapped on
 * turn T pays nothing, so the last card drawn is useless if it is one, and a
 * spell that needs all T drops needs one of them to be untapped on turn T.
 */
import type { LandMetadata } from '../../types/lands'
import type { LandPaymentGroup } from '../../types/manaProducers'
import type { DeckCard } from '../deckAnalyzer'

const COLORS = 'WUBRGC'
/** Later than any analyzed turn. Finite, so that profiles survive JSON and workers. */
const NEVER = 1000
export const colorMask = (colors: Iterable<string>) => {
  let mask = 0
  for (const color of colors) {
    const bit = COLORS.indexOf(color)
    if (bit >= 0) mask |= 1 << bit
  }
  return mask
}

/** Turns on which this land, played as that turn's drop, can be tapped at once. */
export function untappedTurns(land: LandMetadata): { from: number; to: number } {
  const always = { from: 1, to: NEVER }
  const { type, condition } = land.etbBehavior
  if (type === 'always_tapped') return { from: NEVER, to: NEVER }
  if (type !== 'conditional' || !condition) return always
  const threshold = condition.threshold ?? 0
  switch (condition.type) {
    case 'control_lands_max':
      return { from: 1, to: threshold + 1 }
    case 'control_lands_min':
    case 'control_basics_min':
      return { from: threshold + 1, to: NEVER }
    case 'control_basic':
      return { from: 2, to: NEVER }
    case 'turn_threshold':
      return { from: 1, to: threshold }
    default:
      return always // life payments and other choices the player can make
  }
}

/** Group library lands by what they pay. `creature` unlocks Cavern of Souls and similar lands. */
export function landPaymentGroups(cards: DeckCard[], creature = false): LandPaymentGroup[] {
  return cards
    .filter((card) => card.isLand && card.quantity > 0)
    .map(({ quantity, producedMana, landMetadata, etbTapped }) => {
      const anyColor = creature && landMetadata?.producesAnyForCreaturesOnly
      const { from, to } = landMetadata
        ? untappedTurns(landMetadata)
        : { from: etbTapped ? NEVER : 1, to: NEVER }
      return {
        count: quantity,
        mask: colorMask(producedMana ?? []) | (anyColor ? 31 : 0),
        amount: landMetadata?.producesAmount ?? 1,
        untappedFrom: from,
        untappedTo: to,
      }
    })
}

export interface FreeSource {
  mask: number
  amount: number
}

interface Outcome {
  /** Reachable pip covers, one bit per (cover, uses an untapped land) pair. */
  covers: bigint
  /** At least one land per turn was drawn. */
  drops: boolean
  /** Lands that can be tapped on the target turn, capped at one per turn. */
  usable: number
  /** Mana beyond one per land, from lands such as Ancient Tomb. */
  extra: number
  untapped: boolean
  p: number
}

export interface LandOutcomes {
  outcomes: Outcome[]
  /** Demanded copies of each distinct pip, and their mixed radix strides. */
  demand: number[]
  strides: number[]
  pipMasks: number[]
}

function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0
  let value = 1
  for (let i = 1; i <= Math.min(k, n - k); i++) value = (value * (n - i + 1)) / i
  return value
}

const digit = (cover: number, i: number, demand: number[], strides: number[]) =>
  Math.floor(cover / strides[i]) % (demand[i] + 1)

const cache = new Map<string, LandOutcomes>()

/** Distribution of what the lands drawn by `turn` can pay. Independent of ramp. */
export function landOutcomes(
  groups: LandPaymentGroup[],
  deckSize: number,
  seen: number,
  turn: number,
  pips: number[]
): LandOutcomes {
  const sorted = [...pips].sort((a, b) => a - b)
  const key = JSON.stringify([groups, deckSize, seen, turn, sorted])
  const cached = cache.get(key)
  if (cached) return cached

  const pipMasks = [...new Set(sorted)]
  const demand = pipMasks.map((mask) => sorted.filter((pip) => pip === mask).length)
  const strides: number[] = []
  let covers = 1
  for (const n of demand) {
    strides.push(covers)
    covers *= n + 1
  }

  // Lands that behave alike for this cost are one population.
  type Kind = { count: number; types: number; untapped: boolean; extra: number; uses: number }
  const kinds = new Map<string, Kind>()
  let landCount = 0
  for (const { count, mask, amount = 1, untappedFrom = 1, untappedTo = NEVER } of groups) {
    if (count <= 0) continue
    landCount += count
    const types = pipMasks.reduce((bits, pip, i) => bits | (pip & mask ? 1 << i : 0), 0)
    const untapped = turn >= untappedFrom && turn <= untappedTo
    const singleColor = (mask & (mask - 1)) === 0
    const uses = singleColor ? amount : 1
    const id = [types, untapped, amount, uses].join()
    const kind = kinds.get(id)
    if (kind) kind.count += count
    else kinds.set(id, { count, types, untapped, extra: amount - 1, uses })
  }

  // Paying one more pip of a type shifts every cover that still lacks it.
  let first = 0n // the "no untapped land used" bit of every cover
  const lacking = demand.map(() => 0n)
  for (let cover = 0; cover < covers; cover++) {
    first |= 1n << BigInt(cover * 2)
    for (let i = 0; i < demand.length; i++)
      if (digit(cover, i, demand, strides) < demand[i]) lacking[i] |= 3n << BigInt(cover * 2)
  }
  const step = (family: bigint, kind: Kind) => {
    let current = family
    for (let use = 0; use < kind.uses; use++) {
      let next = current
      for (let i = 0; i < demand.length; i++) {
        if (!(kind.types & (1 << i))) continue
        let moved = current & lacking[i]
        if (kind.untapped) moved = ((moved | (moved >> 1n)) & first) << 1n
        next |= moved << BigInt(strides[i] * 2)
      }
      if (next === current) break
      current = next
    }
    return current
  }

  // Each distinct family of covers gets a small number, so that a state is an
  // integer key and a transition is computed once per family and kind of land.
  const families: bigint[] = [1n]
  const ids = new Map<bigint, number>([[1n, 0]])
  const intern = (family: bigint) => {
    let id = ids.get(family)
    if (id === undefined) {
      id = families.length
      families.push(family)
      ids.set(family, id)
    }
    return id
  }

  // Every card but the last one is an unordered sample. The last draw is tracked
  // apart, since it cannot have been played on an earlier turn.
  const early = seen - 1
  const maxExtra = Math.max(0, ...[...kinds.values()].map((kind) => kind.extra)) * seen + 1
  const drawnRange = seen + 1
  // Last draw: 0 not chosen yet, 1 a usable land, 2 a land that arrives too late.
  const pack = (family: number, drawn: number, extra: number, untapped: number, last: number) =>
    (((family * drawnRange + drawn) * maxExtra + extra) * 2 + untapped) * 3 + last
  let states = new Map<number, number>([[pack(0, 0, 0, 0, 0), 1]])
  const unpack = (key: number) => {
    const last = key % 3
    let rest = (key - last) / 3
    const untapped = rest % 2
    rest = (rest - untapped) / 2
    const extra = rest % maxExtra
    rest = (rest - extra) / maxExtra
    const drawn = rest % drawnRange
    return { family: (rest - drawn) / drawnRange, drawn, extra, untapped, last }
  }
  for (const kind of kinds.values()) {
    const moves: number[] = []
    const advance = (id: number) => (moves[id] ??= intern(step(families[id], kind)))
    const live = kind.untapped ? 1 : 0
    const ways = Array.from({ length: early + 1 }, (_, k) => choose(kind.count, k))
    const next = new Map<number, number>()
    const add = (key: number, p: number) => next.set(key, (next.get(key) ?? 0) + p)
    for (const [key, p] of states) {
      const state = unpack(key)
      let { family } = state
      for (let k = 0; k <= Math.min(kind.count, early - state.drawn); k++) {
        if (k) family = advance(family)
        const drawn = state.drawn + k
        const extra = state.extra + k * kind.extra
        const untapped = state.untapped || (k > 0 ? live : 0)
        const weight = p * ways[k]
        add(pack(family, drawn, extra, untapped, state.last), weight)
        const left = kind.count - k
        if (state.last || !left) continue
        add(
          live
            ? pack(advance(family), drawn, extra + kind.extra, 1, 1)
            : pack(family, drawn, extra, untapped, 2),
          weight * left
        )
      }
    }
    states = next
  }

  const blanks = deckSize - landCount
  const total = choose(deckSize, early) * (deckSize - early)
  const merged = new Map<string, Outcome>()
  for (const [key, weight] of states) {
    const { family, drawn, extra, untapped, last } = unpack(key)
    const rest = early - drawn
    const p = (weight * choose(blanks, rest) * (last ? 1 : Math.max(0, blanks - rest))) / total
    if (!(p > 0)) continue
    const drops = drawn + (last ? 1 : 0) >= turn
    const usable = Math.min(turn, drawn + (last === 1 ? 1 : 0))
    const id = [family, drops, usable, extra, untapped].join()
    const same = merged.get(id)
    if (same) same.p += p
    else
      merged.set(id, {
        covers: families[family],
        drops,
        usable,
        extra,
        untapped: untapped === 1,
        p,
      })
  }
  const result = { outcomes: [...merged.values()], demand, strides, pipMasks }
  if (cache.size >= 400) cache.delete(cache.keys().next().value!)
  cache.set(key, result)
  return result
}

/** Pip covers that mana sources already in play can provide. */
function freeCovers({ demand, strides, pipMasks }: LandOutcomes, free: FreeSource[]) {
  let reachable = new Set([0])
  for (const { mask, amount } of free) {
    const uses = (mask & (mask - 1)) === 0 ? amount : 1
    for (let use = 0; use < uses; use++) {
      const next = new Set(reachable)
      for (const cover of reachable)
        for (let i = 0; i < demand.length; i++)
          if (mask & pipMasks[i] && digit(cover, i, demand, strides) < demand[i])
            next.add(cover + strides[i])
      reachable = next
    }
  }
  return reachable
}

/**
 * p2: probability of paying the cost. p1: the same, given at least `turn` lands.
 * `free` lists permanents assumed to be in play and untapped on that turn.
 */
export function jointPayment(
  lands: LandOutcomes,
  manaValue: number,
  turn: number,
  free: FreeSource[] = []
): { p1: number; p2: number } {
  const { demand, strides } = lands
  const full = demand.reduce((sum, n, i) => sum + n * strides[i], 0)
  const pipsIn = (cover: number) =>
    demand.reduce((sum, _n, i) => sum + digit(cover, i, demand, strides), 0)
  // What the lands must still cover for each way of using the free sources.
  const remaining = [...freeCovers(lands, free)].map((cover) => ({
    cover: full - cover,
    pips: pipsIn(full - cover),
  }))
  const ramp = free.reduce((sum, { amount }) => sum + amount, 0)

  let paid = 0
  let paidWithDrops = 0
  let drops = 0
  for (const { covers, drops: enough, usable, extra, untapped, p } of lands.outcomes) {
    if (enough) drops += p
    const payable = remaining.some(({ cover, pips }) => {
      // Surplus ramp mana cannot replace a pip that only the lands can pay.
      const needed = Math.max(0, manaValue - ramp - extra, pips - extra)
      if (usable < needed || needed > turn) return false
      const generic = needed + extra - pips
      const withUntapped = (covers >> BigInt(cover * 2 + 1)) & 1n
      if (needed < turn || withUntapped) return Boolean((covers >> BigInt(cover * 2)) & 3n)
      return generic > 0 && untapped && Boolean((covers >> BigInt(cover * 2)) & 1n)
    })
    if (!payable) continue
    paid += p
    if (enough) paidWithDrops += p
  }
  return { p1: drops > 0 ? Math.min(1, paidWithDrops / drops) : 0, p2: Math.min(1, paid) }
}
