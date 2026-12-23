import { auditedPathwayColors } from '../data/auditedPathways'
import { parsePhysicalCost } from './castability/parsePhysicalCost'
import type { DeckCard } from './deckAnalyzer'
import { contracts } from './tempoContracts'
import { msg, msgf } from '../i18n/message'

type Rule = keyof typeof contracts | 'pathway'
type Land = { rule: Rule; mana: number; types: number; primary: number }
type Prepared = { reason: string } | { canPay: (indices: number[], opening: number) => boolean }

const mask = (colors: string) =>
  [...colors].reduce((bits, c) => bits | (1 << 'WUBRGC'.indexOf(c)), 0)

// Metadata supplied to the engine is a consistency check. Exact card rules come
// from the versioned contracts, never from generic ETB heuristics or name patterns.
const lands = new Map<string, Land>()
for (const [family, names] of Object.entries(contracts)) {
  const rule = family as Rule
  for (const [name, colors] of Object.entries(names)) {
    const mana = mask(colors)
    lands.set(name, {
      rule,
      mana,
      types: ['basic', 'dual', 'typedTap', 'shock', 'battle'].includes(rule) ? mana & 31 : 0,
      primary: mask(colors[0]),
    })
  }
}

function resolve(card: DeckCard): Land | undefined {
  const m = card.landMetadata
  if (
    !m ||
    m.name !== card.name ||
    !m.etbBehavior ||
    !Array.isArray(m.produces) ||
    !m.produces.length ||
    m.produces.some((c) => !/^[WUBRGC]$/.test(c)) ||
    m.isFetch !== false ||
    m.producesAnyForCreaturesOnly ||
    (m.producesAmount ?? 1) !== 1
  )
    return
  if (m.isMDFC) {
    const faces = auditedPathwayColors(m)
    if (faces) return { rule: 'pathway', primary: 0, types: 0, mana: mask(faces.join('')) }
    return
  }
  const land = lands.get(card.name)
  if (!land || m.producesAny !== (land.mana === 31)) return
  // Historical painland seeds omit the unconditional colorless ability.
  const produced = mask(m.produces.join(''))
  if (produced === land.mana || (land.rule === 'pain' && (produced | 32) === land.mana)) return land
}

function ready(land: Land, count: number, basics: number, types: number) {
  switch (land.rule) {
    case 'tap':
    case 'typedTap':
      return false
    case 'fast':
      return count <= 2
    case 'slow':
      return count >= 2
    case 'battle':
      return basics >= 2
    case 'check':
      return !!(types & land.mana)
    default:
      return true // includes shocks, with sufficient life
  }
}

// Maximum bipartite matching. Each augmenting path assigns one more pip to
// a distinct land. Generic mana needs only the independent total-count test.
// A Pathway has no land types or earlier activations here. Matching assigns
// one permanent face at play time with foresight, never both colors.
function matches(pips: number[], sources: number[]) {
  const owner = new Int8Array(sources.length).fill(-1)
  let visited = 0
  function place(pip: number): boolean {
    for (let i = 0; i < sources.length; i++) {
      if (visited & (1 << i) || !(sources[i] & pips[pip])) continue
      visited |= 1 << i
      if (owner[i] === -1 || place(owner[i])) {
        owner[i] = pip
        return true
      }
    }
    return false
  }
  for (let i = 0; i < pips.length; i++) {
    visited = 0
    if (!place(i)) return false
  }
  return true
}

export const TEMPO_STATE_LIMIT = 50000

/** The indices refer to individual copies, in supplied library order.
 * opening includes the first draw when applicable. No replacement or mulligan.
 * One Boolean per ordered draw, however many legal sequences would work.
 */
export function prepareTempo(cards: DeckCard[], manaCost: string, turn: number): Prepared {
  const cost = parsePhysicalCost(manaCost)
  if (
    !Number.isInteger(turn) ||
    turn < 1 ||
    turn > 8 ||
    cost.unsupportedSymbols ||
    !Number.isSafeInteger(cost.mv) ||
    cost.mv > 8
  )
    return { reason: msg('Tempo requires a known printed payment and turn within T1–8.') }
  const pips = [...(cost.hybrid ?? [])]
  for (const [color, n] of Object.entries(cost.pips))
    for (let i = 0; i < n; i++) pips.push(mask(color))

  const library: (Land | undefined)[] = []
  for (const card of cards) {
    if (card.isCommander || card.isSideboard) continue
    if (
      card.resolved !== true ||
      typeof card.isLand !== 'boolean' ||
      !Number.isSafeInteger(card.quantity) ||
      card.quantity < 1 ||
      library.length + card.quantity > 250
    )
      return { reason: msg('Unresolved card or invalid library size (up to 250 cards).') }
    const land = card.isLand ? resolve(card) : undefined
    if (card.isLand && !land)
      return {
        reason: msgf('Tempo cannot verify this land or its activation: {name}', {
          name: card.name,
        }),
      }
    for (let i = 0; i < card.quantity; i++) library.push(land)
  }
  if (!library.length) return { reason: msg('Empty library.') }

  function canPay(indices: number[], opening: number) {
    if (
      !Number.isInteger(opening) ||
      opening < 1 ||
      opening > 8 ||
      indices.length !== opening + turn - 1 ||
      new Set(indices).size !== indices.length ||
      indices.some((i) => !Number.isInteger(i) || i < 0 || i >= library.length)
    )
      throw new Error(msg('Invalid tempo draw without replacement.'))
    if (!cost.mv) return true
    if (cost.mv > turn) return false
    const drawn: Land[] = []
    const arrival: number[] = []
    for (let i = 0; i < indices.length; i++) {
      const land = library[indices[i]]
      if (!land) continue
      drawn.push(land)
      arrival.push(Math.max(1, i - opening + 2))
    }
    if (
      drawn.length < cost.mv ||
      !matches(
        pips,
        drawn.map((l) => l.mana)
      )
    )
      return false

    let states = 0
    const spend = () => {
      if (++states > TEMPO_STATE_LIMIT) throw new Error(msg('Tempo state budget exceeded.'))
    }
    const prior: Land[] = []
    function pay(final: Land | undefined, types: number) {
      spend()
      const sources = prior.map((l) =>
        l.rule === 'verge' && !(types & l.mana) ? l.primary : l.mana
      )
      if (final)
        sources.push(final.rule === 'verge' && !(types & final.mana) ? final.primary : final.mana)
      return matches(pips, sources)
    }
    // Before T all lands untap, no mana is spent and the order no longer
    // matters. In draw order, assign the remaining k lands to T-k ... T-1.
    // These are the latest possible slots, so a failed deadline is conclusive.
    function search(
      start: number,
      k: number,
      used: number,
      basics: number,
      types: number
    ): boolean {
      spend()
      if (k === 0) {
        if (prior.length >= cost.mv && pay(undefined, types)) return true
        for (let i = 0; i < drawn.length; i++) {
          if (used & (1 << i)) continue
          const land = drawn[i]
          // Even a tapped final land may unlock an earlier Verge.
          const active = ready(land, prior.length, basics, types)
          if (
            prior.length + Number(active) >= cost.mv &&
            pay(active ? land : undefined, types | land.types)
          )
            return true
        }
        return false
      }
      for (let i = start; i <= drawn.length - k && arrival[i] <= turn - k; i++) {
        const land = drawn[i]
        prior.push(land)
        if (
          search(
            i + 1,
            k - 1,
            used | (1 << i),
            basics + Number(land.rule === 'basic'),
            types | land.types
          )
        )
          return true
        prior.pop()
      }
      return false
    }
    for (let k = cost.mv - 1; k <= Math.min(turn - 1, drawn.length); k++)
      if (search(0, k, 0, 0, 0)) return true
    return false
  }
  return { canPay }
}
