import faceContracts from '../data/paymentPolicyCards.json'
import { z } from 'zod'
import type { SideboardSwap } from '../components/analyzer/SideboardSwapEditor'
import { deckCardNameKey } from '../services/deckCardAggregation'
import {
  parseDecklist,
  DECKLIST_MAX_CARDS,
  DECKLIST_NAME_MAX,
  DECKLIST_MAX_CHARACTERS,
} from '../services/deckParser'
import { ESTIMATE_MODEL, type Model } from './decision'
import { variantChanges } from './variant'
import { msg } from '../i18n/message'

export type BoardPlan = { originalDeck: string; swaps: SideboardSwap[] }
export type CompareOptions = {
  model: Model | 'tempo-v1'
  choice: string
  seed: number
  samples: number
  draw: boolean
}
export interface CompareControls extends CompareOptions {
  set: (patch: Partial<CompareOptions>) => void
  plans?: [BoardPlan, BoardPlan]
}

type Count = { name: string; quantity: number }

// Only copies from the initial zone can be spent. Keep incoming copies separate
// until every debit has passed, including when both zones contain the same name.
export function buildBoard({ originalDeck, swaps }: BoardPlan) {
  const { entries, warnings } = parseDecklist(originalDeck)
  const zones = {
    Deck: new Map<string, Count>(),
    Commander: new Map<string, Count>(),
    Sideboard: new Map<string, Count>(),
  }
  function credit(zone: Map<string, Count>, name: string, quantity: number) {
    const key = deckCardNameKey(name)
    const old = zone.get(key)
    zone.set(key, { name: old?.name ?? name, quantity: (old?.quantity ?? 0) + quantity })
  }
  for (const { name, quantity, section } of entries) {
    if (section === 'maybeboard' || section === 'companion') continue
    credit(
      section === 'commander' ? zones.Commander : section === 'main' ? zones.Deck : zones.Sideboard,
      name,
      quantity
    )
  }
  const render = () =>
    Object.entries(zones)
      .map(([header, zone]) => {
        const lines = [...zone.values()]
          .filter((c) => c.quantity)
          .map((c) => c.quantity + ' ' + c.name)
        return lines.length ? [header, ...lines].join('\n') : ''
      })
      .filter(Boolean)
      .join('\n\n')
  // Export only card lines, never comments, deck titles or ignored zones.
  const original = render()
  function debit(zone: Map<string, Count>, name: string, quantity: number) {
    const card = zone.get(deckCardNameKey(name))
    if (
      !card ||
      card.name !== name ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 ||
      quantity > card.quantity
    )
      throw new Error(msg('Invalid exchange. Check names, quantities and original zones.'))
    card.quantity -= quantity
  }
  for (const { cardIn, cardOut, quantity } of swaps) {
    debit(zones.Sideboard, cardIn, quantity)
    debit(zones.Deck, cardOut, quantity)
  }
  const remaining = (zone: Map<string, Count>) => [...zone.values()].filter((c) => c.quantity)
  const incoming = remaining(zones.Sideboard)
  const outgoing = remaining(zones.Deck)
  for (const { cardIn, cardOut, quantity } of swaps) {
    credit(zones.Deck, cardIn, quantity)
    credit(zones.Sideboard, cardOut, quantity)
  }
  return { original, deck: render(), incoming, outgoing, warnings }
}

export const compareFileLimit = 1024 * 1024
const deck = z.string().max(DECKLIST_MAX_CHARACTERS)
const name = z
  .string()
  .min(1)
  .max(DECKLIST_NAME_MAX)
  .regex(/^[^\r\n\0]+$/)
const quantity = z.number().int().positive().max(DECKLIST_MAX_CARDS)
const plan = z.object({
  originalDeck: deck,
  swaps: z.array(z.object({ cardIn: name, cardOut: name, quantity })).max(DECKLIST_MAX_CARDS),
})
const revision = z.object({
  deck,
  sourceModel: z.literal('physical-v1'),
  totalCards: quantity,
  totalLands: quantity.or(z.literal(0)),
  cards: z
    .array(
      z.object({
        name,
        quantity,
        isLand: z.boolean(),
        isSideboard: z.boolean().optional(),
        isCommander: z.boolean().optional(),
      })
    )
    .min(1)
    .max(DECKLIST_MAX_CARDS),
})
const common = {
  scope: z.literal('main'),
  multiplayer: z.literal(false),
  openingHand: z.literal(7),
  mulligans: z.literal(0),
  ramp: z.literal(false),
  requireTarget: z.literal(false),
  x: z.literal(2),
  // i18n-ignore: formula of the JSON recipe
  turnRule: z.literal('max(1, payment MV)'),
}
const recipe = z
  .object({
    schema: z.literal('manatuner.compare/1'),
    selected: name.optional(),
    revisions: z.tuple([revision, revision]),
    plans: z.tuple([plan, plan]).optional(),
  })
  .and(
    z.discriminatedUnion('model', [
      z.object({
        model: z.literal('physical-v1'),
        parameters: z.strictObject({
          ...common,
          playDraw: z.literal('PLAY'),
          event: z.literal('legal-sequence-with-foresight'),
          budget: z.strictObject({ maxStates: z.literal(50000) }),
        }),
      }),
      z.object({
        model: z.literal(ESTIMATE_MODEL),
        parameters: z.strictObject({
          ...common,
          playDraw: z.literal('PLAY'),
          event: z.literal('joint-land-payment'),
          budget: z.strictObject({ maxCards: z.literal(DECKLIST_MAX_CARDS) }),
        }),
      }),
      // Written until 2.9.1. Only the lists and swaps are read, then recalculated.
      z.object({
        model: z.literal('pool-v1'),
        parameters: z.strictObject({
          ...common,
          playDraw: z.literal('PLAY'),
          event: z.literal('assignable-source-pool'),
          budget: z.strictObject({
            maxTurn: z.literal(8),
            maxCards: z.literal(250),
            maxPipTypes: z.literal(2),
          }),
        }),
      }),
      z.object({
        model: z.literal('tempo-v1'),
        rng: z.literal('mulberry32'),
        parameters: z.strictObject({
          ...common,
          playDraw: z.enum(['PLAY', 'DRAW']),
          event: z.literal('tempo-with-foresight'),
          budget: z.strictObject({
            maxTurn: z.literal(8),
            maxCards: z.literal(250),
            maxStatesPerDraw: z.literal(50000),
            timeoutMs: z.literal(20000),
          }),
          seed: z.number().int().min(0).max(0xffffffff),
          samples: z.union([z.literal(2000), z.literal(10000)]),
        }),
      }),
    ])
  )

export const initialCompare: CompareOptions = {
  model: ESTIMATE_MODEL,
  choice: '',
  seed: 20261213,
  samples: 2000,
  draw: false,
}

function renamePlan(plan: BoardPlan, rename: (name: string) => string): BoardPlan {
  return {
    originalDeck: plan.originalDeck
      .split('\n')
      .map((line) => line.replace(/^(\d+ )(.+)$/, (_, n, name) => n + rename(name)))
      .join('\n'),
    swaps: plan.swaps.map((s) => ({
      ...s,
      cardIn: rename(s.cardIn),
      cardOut: rename(s.cardOut),
    })),
  }
}

/** The file carries resolved cards, so a list typed in French must name them in English too. */
export function englishPlan(plan: BoardPlan, cards: { name: string; typedAs?: string[] }[]) {
  const english = new Map(
    cards.flatMap((c) => (c.typedAs ?? []).map((typed) => [deckCardNameKey(typed), c.name]))
  )
  return renamePlan(plan, (name) => english.get(deckCardNameKey(name)) ?? name)
}

// Compare aliases only through audited face identities, never by fuzzy matching.
function resolvePlan(plan: BoardPlan, cards: Count[]): BoardPlan {
  const identities = new Map(
    Object.entries(faceContracts).map(([alias, c]) => [deckCardNameKey(alias), c.name])
  )
  return renamePlan(plan, (name) => {
    const id = identities.get(deckCardNameKey(name))
    return id
      ? (cards.find((c) => identities.get(deckCardNameKey(c.name)) === id)?.name ?? name)
      : name
  })
}

export function readCompare(raw: string) {
  if (raw.length > compareFileLimit) throw new Error(msg('Compare file exceeds 1 MiB.'))
  const input = JSON.parse(raw)
  // Bound arrays before allocating individual schema diagnostics.
  for (const i of [0, 1]) {
    if (
      input?.revisions?.[i]?.cards?.length > DECKLIST_MAX_CARDS ||
      input?.plans?.[i]?.swaps?.length > DECKLIST_MAX_CARDS
    )
      throw new Error(msg('Too many card entries or exchanges.'))
  }
  const parsed = recipe.safeParse(input)
  if (!parsed.success)
    throw new Error(msg('Invalid Compare recipe, unsupported version or settings.'))
  const data = parsed.data
  const plans: [BoardPlan, BoardPlan] = data.plans ?? [
    { originalDeck: data.revisions[0].deck, swaps: [] },
    { originalDeck: data.revisions[1].deck, swaps: [] },
  ]
  const boards = plans.map(buildBoard)
  data.revisions.forEach((r, i) => {
    if (variantChanges(boards[i].deck, r.deck).changes.length) {
      plans[i] = resolvePlan({ ...plans[i], originalDeck: boards[i].original }, r.cards)
      boards[i] = buildBoard(plans[i])
    }
    const active = r.cards.filter((c) => !c.isCommander && !c.isSideboard)
    const total = (list: Count[]) => list.reduce((n, c) => n + c.quantity, 0)
    const declared = r.cards
      .map(
        (c) =>
          (c.isCommander ? 'Commander' : c.isSideboard ? 'Sideboard' : 'Deck') +
          '\n' +
          c.quantity +
          ' ' +
          c.name
      )
      .join('\n')
    if (
      (data.selected && !active.some((c) => !c.isLand && c.name === data.selected)) ||
      total(r.cards) > DECKLIST_MAX_CARDS ||
      total(active) !== r.totalCards ||
      total(active.filter((c) => c.isLand)) !== r.totalLands ||
      r.cards.some((c) => c.isCommander && c.isSideboard) ||
      variantChanges(declared, r.deck).changes.length ||
      variantChanges(boards[i].deck, r.deck).changes.length
    )
      throw new Error(msg('The active list, quantities and board plan disagree.'))
  })
  if (variantChanges(boards[0].deck, boards[1].deck).commanderChanged)
    throw new Error(msg('The commanders differ.'))
  const options: CompareOptions = {
    ...initialCompare,
    model: data.model === 'pool-v1' ? ESTIMATE_MODEL : data.model,
    choice: data.selected ?? '',
    ...(data.model === 'tempo-v1'
      ? {
          seed: data.parameters.seed,
          samples: data.parameters.samples,
          draw: data.parameters.playDraw === 'DRAW',
        }
      : {}),
  }
  // Imported metadata is compared only. No raw fields or prior results reach the engines.
  const metadata = [0, 1].map((i) => JSON.stringify(input.revisions[i].cards))
  return { plans, boards, options, metadata, olderEstimate: data.model === 'pool-v1' }
}
