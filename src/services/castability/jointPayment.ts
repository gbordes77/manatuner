/**
 * Joint land payment: the probability that the drawn lands can pay every pip
 * at once, each land being tapped a single time.
 *
 * It replaces the minimum of the per-color probabilities, which is only an
 * upper bound of that event. The draw is exact (multivariate hypergeometric)
 * and the assignment is a matching. The one approximation is the entry of
 * conditional lands, reduced to the turns on which they arrive untapped.
 * The second color of a Verge counts once a land of the right type is drawn.
 *
 * Order can be eliminated. With one land drop per turn, n <= T lands among the
 * cards seen by turn T can always be deployed by turn T, because each turn
 * draws at most one of them. Two cases remain: a land that enters tapped on
 * turn T pays nothing, so the last card drawn is useless if it is one, and a
 * spell that needs all T drops needs one of them to be untapped on turn T.
 */
import { auditedPathwayColors } from '../../data/auditedPathways'
import type { ManaColor } from '../../types'
import type { LandMetadata } from '../../types/lands'
import type { LandPaymentGroup } from '../../types/manaProducers'
import type { DeckCard } from '../deckAnalyzer'
import { canSpendOn } from '../landReader'
import { contracts } from '../tempoContracts'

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
  const never = { from: NEVER, to: NEVER }
  const { type, condition } = land.etbBehavior
  if (type === 'always_tapped') return never
  // A search land is worth what it finds, and that land can enter tapped.
  if (land.isFetch && land.fetchTapped && type === 'always_untapped') return never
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
    case 'turn_min':
      return { from: threshold, to: NEVER }
    case 'reveal_card':
      return { from: 1, to: 3 } // another land of the right type is still in hand early on
    default:
      return always // life payments and other choices the player can make
  }
}

const TYPE_BITS: Record<string, number> = {
  Plains: 1,
  Island: 2,
  Swamp: 4,
  Mountain: 8,
  Forest: 16,
}
const typedLands = new Map<string, number>()
for (const family of ['basic', 'dual', 'typedTap', 'shock', 'battle'] as const)
  for (const [name, colors] of Object.entries(contracts[family]))
    typedLands.set(name, colorMask(colors) & 31)
function basicTypes(name: string, land?: LandMetadata) {
  if (land?.basicLandTypes?.length)
    return land.basicLandTypes.reduce((bits, type) => bits | (TYPE_BITS[type] ?? 0), 0)
  return typedLands.get(name) ?? 0
}

type LandCard = Pick<DeckCard, 'name' | 'quantity' | 'isLand' | 'producedMana' | 'landMetadata'>

/**
 * Colors each land can really make in this deck, as WUBRGC bits. Only two kinds of lands look at
 * the others. A search land makes any color of the lands it can find, once per copy, so a Polluted
 * Delta makes red with a Steam Vents. Frank Karsten counts them the same way: "a full mana source
 * for any color that they might be able to fetch". Reflecting Pool copies the other lands.
 * Targets are not removed from the library, and copies of a target are not counted.
 */
export function deckLandColors<T extends LandCard>(cards: T[]): Map<T, number> {
  const lands = cards.filter((card) => card.isLand && card.quantity > 0)
  const looksAround = ({ landMetadata: land }: T) => Boolean(land?.isFetch || land?.fromOwnLands)
  const printed = new Map(
    lands.map((card) => {
      const land = card.landMetadata
      // One activation picks one color, and a Pathway picks its face when played.
      const faces = land?.isMDFC ? auditedPathwayColors(land) : null
      const own = looksAround(card) ? (land?.onArrival ?? []) : (faces ?? card.producedMana ?? [])
      return [card, colorMask(own)]
    })
  )
  const deck = [...printed.values()].reduce((bits, mask) => bits | mask, 0)
  for (const card of lands) {
    const land = card.landMetadata
    if (!land || !looksAround(card)) continue
    let mask = (printed.get(card) ?? 0) | (land.fromOwnLands ? deck : 0)
    if (land.isFetch) {
      const wanted = (land.fetchTargets ?? []).reduce((bits, type) => bits | TYPE_BITS[type], 0)
      const basicOnly = land.fetchBasicOnly ?? wanted === 31
      for (const target of lands) {
        if (looksAround(target)) continue
        const basic = target.landMetadata?.category === 'basic'
        const typed = basicTypes(target.name, target.landMetadata) & wanted
        if (basicOnly ? basic && (typed || wanted === 31) : typed) mask |= printed.get(target) ?? 0
      }
    }
    printed.set(card, mask)
  }
  return printed
}

/** Cards whose lands carry the colors they make in this deck. Counts of sources read them. */
export function withDeckLandColors(cards: DeckCard[]): DeckCard[] {
  const library = cards.filter((card) => !card.isSideboard && !card.isCommander)
  const colors = deckLandColors(library)
  return cards.map((card) => {
    const land = card.landMetadata
    if (!land?.isFetch && !land?.fromOwnLands) return card
    // A land outside the library is read as if it had joined it.
    const mask = colors.get(card) ?? deckLandColors([...library, card]).get(card) ?? 0
    return { ...card, producedMana: [...COLORS].filter((_, i) => mask & (1 << i)) as ManaColor[] }
  })
}

/** What a land needs to know about the spell: some mana is reserved for a kind of spells. */
export type SpellKind = Partial<Pick<DeckCard, 'isCreature' | 'typeLine' | 'devoid' | 'colors'>>

/** Group library lands by what they pay for this spell. Lands without mana are left out. */
export function landPaymentGroups(cards: DeckCard[], spell: SpellKind = {}): LandPaymentGroup[] {
  const colors = deckLandColors(cards)
  return cards
    .filter((card) => card.isLand && card.quantity > 0)
    .flatMap((card): LandPaymentGroup[] => {
      const { name, quantity, landMetadata: land, etbTapped } = card
      const { from, to } = land ? untappedTurns(land) : { from: etbTapped ? NEVER : 1, to: NEVER }
      const reserved = land?.restricted && canSpendOn(land.restricted.only, spell)
      const anyColor = land?.producesAnyForCreaturesOnly && canSpendOn(['Creature'], spell)
      const mask =
        (colors.get(card) ?? 0) |
        (anyColor ? 31 : 0) |
        (reserved ? colorMask(land.restricted!.colors) : 0)
      const later = land?.conditional
      const primary = mask & ~colorMask(later?.colors ?? [])
      const extra = later && {
        mask,
        types: later.types.reduce((bits, type) => bits | TYPE_BITS[type], 0),
      }
      const amount = Math.max(land?.producesAmount ?? 1, (reserved && land.restricted!.amount) || 0)
      if (!amount || !(primary || extra)) return []
      const types = basicTypes(name, land)
      const arrival = land?.onArrival && colorMask(land.onArrival) | (anyColor ? 31 : 0)
      return [
        {
          count: quantity,
          mask: primary,
          ...(extra && { unlock: extra }),
          ...(types && { basicTypes: types }),
          ...(arrival && { arrival }),
          ...(land?.usableFrom && {
            usableFrom: land.usableFrom,
            before: colorMask(land.before ?? []),
          }),
          ...(land?.returnsLand && amount > 1 && { returnsLand: true }),
          amount,
          untappedFrom: from,
          untappedTo: to,
        },
      ]
    })
}

/** The same groups, computed once per kind of spell that this deck's lands tell apart. */
export function landGroupsBySpell(cards: DeckCard[]): (spell: SpellKind) => LandPaymentGroup[] {
  const rules = [
    ...new Set(
      cards.flatMap(({ isLand, landMetadata: land }) =>
        !isLand
          ? []
          : [
              ...(land?.producesAnyForCreaturesOnly ? ['Creature'] : []),
              ...(land?.restricted?.only ?? []),
            ]
      )
    ),
  ]
  const groups = new Map<string, LandPaymentGroup[]>()
  return (spell) => {
    const key = rules.map((rule) => Number(canSpendOn([rule], spell))).join('')
    let known = groups.get(key)
    if (!known) groups.set(key, (known = landPaymentGroups(cards, spell)))
    return known
  }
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
  /** Part of it that costs one more land drop each, from bounce lands. */
  replays: number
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
  type Kind = {
    count: number
    types: number
    /** Pips it pays once `needs` is met, when that differs. */
    unlocked: number
    needs: number
    basics: number
    untapped: boolean
    extra: number
    uses: number
    /** Pips it pays as the last draw, when that differs. -1 when it does not. */
    arrival: number
    replays: number
  }
  const pays = (mask: number) =>
    pipMasks.reduce((bits, pip, i) => bits | (pip & mask ? 1 << i : 0), 0)
  // A Verge played on turn one is the only land, so nothing can unlock it.
  const unlockable = (group: LandPaymentGroup) =>
    turn > 1 && group.unlock && pays(group.unlock.mask) !== pays(group.mask) ? group.unlock : null
  const watched = groups.reduce((bits, group) => bits | (unlockable(group)?.types ?? 0), 0)
  const kinds = new Map<string, Kind>()
  let landCount = 0
  for (const group of groups) {
    const { count, untappedFrom = 1, untappedTo = NEVER } = group
    const waiting = turn < (group.usableFrom ?? 1)
    const mask = waiting ? (group.before ?? 0) : group.mask
    const amount = waiting ? 1 : (group.amount ?? 1)
    // A land that cannot add mana yet is a blank card.
    if (count <= 0 || (waiting && !mask)) continue
    landCount += count
    const types = pays(mask)
    const unlock = waiting ? null : unlockable(group)
    const unlocked = unlock ? pays(unlock.mask) : types
    const needs = unlock?.types ?? 0
    const basics = (group.basicTypes ?? 0) & watched
    const untapped = turn >= untappedFrom && turn <= untappedTo
    const singleColor = (mask & (mask - 1)) === 0
    const uses = singleColor ? amount : 1
    const arrival = group.arrival && !waiting ? pays(group.arrival) : -1
    const id = [
      types,
      unlocked,
      needs,
      basics,
      untapped,
      amount,
      uses,
      arrival,
      group.returnsLand,
    ].join()
    const kind = kinds.get(id)
    if (kind) kind.count += count
    else
      kinds.set(id, {
        count,
        types,
        unlocked,
        needs,
        basics,
        untapped,
        extra: amount - 1,
        uses,
        arrival,
        replays: group.returnsLand && !waiting ? 1 : 0,
      })
  }

  // Paying one more pip of a type shifts every cover that still lacks it.
  let first = 0n // the "no untapped land used" bit of every cover
  const lacking = demand.map(() => 0n)
  for (let cover = 0; cover < covers; cover++) {
    first |= 1n << BigInt(cover * 2)
    for (let i = 0; i < demand.length; i++)
      if (digit(cover, i, demand, strides) < demand[i]) lacking[i] |= 3n << BigInt(cover * 2)
  }
  const step = (family: bigint, kind: Kind, types: number) => {
    let current = family
    for (let use = 0; use < kind.uses; use++) {
      let next = current
      for (let i = 0; i < demand.length; i++) {
        if (!(types & (1 << i))) continue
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
  const replayRange = [...kinds.values()].some((kind) => kind.replays) ? seen + 1 : 1
  // Last draw: 0 not chosen yet, 1 a usable land, 2 a land that arrives too late.
  const pack = (
    family: number,
    drawn: number,
    extra: number,
    replays: number,
    untapped: number,
    last: number,
    basics: number
  ) =>
    ((((family * drawnRange + drawn) * maxExtra + extra) * replayRange + replays) * 2 + untapped) *
      3 *
      32 +
    last * 32 +
    basics
  let states = new Map<number, number>([[pack(0, 0, 0, 0, 0, 0, 0), 1]])
  const unpack = (key: number) => {
    const basics = key % 32
    let rest = (key - basics) / 32
    const last = rest % 3
    rest = (rest - last) / 3
    const untapped = rest % 2
    rest = (rest - untapped) / 2
    const replays = rest % replayRange
    rest = (rest - replays) / replayRange
    const extra = rest % maxExtra
    rest = (rest - extra) / maxExtra
    const drawn = rest % drawnRange
    return { family: (rest - drawn) / drawnRange, drawn, extra, replays, untapped, last, basics }
  }
  // Verges last: whether a land of the right type was drawn is known by then.
  const ordered = [...kinds.values()].sort((a, b) => Number(a.needs > 0) - Number(b.needs > 0))
  for (const kind of ordered) {
    const moves: number[][] = [[], []]
    const arrivals: number[] = []
    const arrive = (id: number) =>
      (arrivals[id] ??= intern(
        step(families[id], { ...kind, untapped: true, uses: 1 }, kind.arrival)
      ))
    const advance = (id: number, open: 0 | 1) =>
      (moves[open][id] ??= intern(step(families[id], kind, open ? kind.unlocked : kind.types)))
    const live = kind.untapped ? 1 : 0
    const ways = Array.from({ length: early + 1 }, (_, k) => choose(kind.count, k))
    const next = new Map<number, number>()
    const add = (key: number, p: number) => next.set(key, (next.get(key) ?? 0) + p)
    for (const [key, p] of states) {
      const state = unpack(key)
      let { family } = state
      const open = state.basics & kind.needs ? 1 : 0
      for (let k = 0; k <= Math.min(kind.count, early - state.drawn); k++) {
        if (k) family = advance(family, open)
        const drawn = state.drawn + k
        const extra = state.extra + k * kind.extra
        const replays = state.replays + k * kind.replays
        const untapped = state.untapped || (k > 0 ? live : 0)
        const basics = state.basics | (k > 0 ? kind.basics : 0)
        const weight = p * ways[k]
        add(pack(family, drawn, extra, replays, untapped, state.last, basics), weight)
        const left = kind.count - k
        if (state.last || !left) continue
        if (kind.arrival >= 0) {
          add(
            pack(arrive(family), drawn, extra, replays, 1, 1, basics | kind.basics),
            weight * left
          )
          continue
        }
        add(
          live
            ? pack(
                advance(family, open),
                drawn,
                extra + kind.extra,
                replays + kind.replays,
                1,
                1,
                basics | kind.basics
              )
            : pack(family, drawn, extra, replays, untapped, 2, basics | kind.basics),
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
    const { family, drawn, extra, replays, untapped, last } = unpack(key)
    const rest = early - drawn
    const p = (weight * choose(blanks, rest) * (last ? 1 : Math.max(0, blanks - rest))) / total
    if (!(p > 0)) continue
    const drops = drawn + (last ? 1 : 0) >= turn
    const usable = Math.min(turn, drawn + (last === 1 ? 1 : 0))
    const id = [family, drops, usable, extra, replays, untapped].join()
    const same = merged.get(id)
    if (same) same.p += p
    else
      merged.set(id, {
        covers: families[family],
        drops,
        usable,
        extra,
        replays,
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
  // One land makes one color at a time, so pips that share no color need as many lands.
  const colorsIn = (cover: number) => {
    const together: number[] = []
    demand.forEach((_n, i) => {
      if (!digit(cover, i, demand, strides)) return
      const same = together.findIndex((mask) => mask & lands.pipMasks[i])
      if (same < 0) together.push(lands.pipMasks[i])
      else together[same] &= lands.pipMasks[i]
    })
    return together.length
  }
  // What the lands must still cover for each way of using the free sources.
  const remaining = [...freeCovers(lands, free)].map((cover) => ({
    cover: full - cover,
    pips: pipsIn(full - cover),
    colors: colorsIn(full - cover),
  }))
  const ramp = free.reduce((sum, { amount }) => sum + amount, 0)

  let paid = 0
  let paidWithDrops = 0
  let drops = 0
  for (const outcome of lands.outcomes) {
    const { covers, drops: enough, usable, extra, replays, untapped, p } = outcome
    if (enough) drops += p
    const payable = remaining.some(({ cover, pips, colors }) => {
      // Surplus ramp mana cannot replace a pip that only the lands can pay.
      const missing = Math.max(manaValue - ramp, pips)
      if (missing <= 0) return Boolean((covers >> BigInt(cover * 2)) & 3n)
      // Two mana from one land still take that land, and a bounce land takes two drops.
      const forPips = Math.max(colors, pips - extra)
      const needed = Math.max(1, forPips, missing - extra)
      const slots = Math.max(needed, missing - extra + replays)
      if (usable < needed || slots > turn) return false
      const withUntapped = (covers >> BigInt(cover * 2 + 1)) & 1n
      if (slots < turn || withUntapped) return Boolean((covers >> BigInt(cover * 2)) & 3n)
      // Every drop is needed, and tapped lands pay the pips. Another land must arrive untapped.
      return slots > forPips && untapped && Boolean((covers >> BigInt(cover * 2)) & 1n)
    })
    if (!payable) continue
    paid += p
    if (enough) paidWithDrops += p
  }
  return { p1: drops > 0 ? Math.min(1, paidWithDrops / drops) : 0, p2: Math.min(1, paid) }
}
