import { describe, expect, it } from 'vitest'
import { buildBoard, readCompare, compareFileLimit, initialCompare } from '../compareControls'
import { decision, ESTIMATE_MODEL } from '../decision'
import { variantChanges } from '../variant'

const originalDeck =
  'Commander\n1 A\n1 B\nDeck\n2 Island\n1 island\n1 Spell\nSideboard\n1 Island\n2 Bolt'
const swap = { cardIn: 'Bolt', cardOut: 'Island', quantity: 2 }
const board = buildBoard({ originalDeck, swaps: [swap] })

describe('Independent post-board plans', () => {
  it('keeps command zones and credits the reserve after debiting original quantities', () => {
    expect(board.outgoing).toEqual([
      { name: 'Island', quantity: 1 },
      { name: 'Spell', quantity: 1 },
    ])
    expect(board.incoming).toEqual([{ name: 'Island', quantity: 1 }])
    expect(
      variantChanges(
        board.deck,
        'Deck\n1 Island\n1 Spell\n2 Bolt\nCommander\n1 A\n1 B\nSideboard\n3 Island'
      ).changes
    ).toEqual([])
    expect(board.original).toContain('3 Island')
  })
  it('does not trade command cards, reuse incoming cards or spend extra copies', () => {
    for (const extra of [
      { cardIn: 'Island', cardOut: 'Bolt', quantity: 1 },
      { ...swap, quantity: 1 },
      { cardIn: 'Island', cardOut: 'A', quantity: 1 },
      { cardIn: 'Island', cardOut: 'Spell', quantity: 1.5 },
    ])
      expect(() => buildBoard({ originalDeck, swaps: [swap, extra] })).toThrow()
  })
})
const revision = {
  sourceModel: 'physical-v1',
  totalCards: 60,
  totalLands: 20,
  deck: 'Deck\n20 Mountain\n40 Lightning Bolt',
  cards: [
    { name: 'Mountain', isLand: true, quantity: 20 },
    { name: 'Lightning Bolt', isLand: false, quantity: 40 },
  ],
}
const parameters = {
  scope: 'main',
  playDraw: 'PLAY',
  multiplayer: false,
  openingHand: 7,
  mulligans: 0,
  ramp: false,
  requireTarget: false,
  x: 2,
  turnRule: 'max(1, payment MV)',
  event: 'legal-sequence-with-foresight',
  budget: { maxStates: 50000 },
}
const legacy = {
  schema: 'manatuner.compare/1',
  model: 'physical-v1',
  parameters,
  revisions: [revision, revision],
  rows: [{ delta: 123 }],
}
const tempo = {
  ...legacy,
  model: 'tempo-v1',
  rng: 'mulberry32',
  parameters: {
    ...parameters,
    event: 'tempo-with-foresight',
    playDraw: 'DRAW',
    seed: 0,
    samples: 10000,
    budget: { maxTurn: 8, maxCards: 250, maxStatesPerDraw: 50000, timeoutMs: 20000 },
  },
}
const pool = {
  ...legacy,
  model: 'pool-v1',
  parameters: {
    ...parameters,
    event: 'assignable-source-pool',
    budget: { maxTurn: 8, maxCards: 250, maxPipTypes: 2 },
  },
}
describe('Local Compare inputs', () => {
  it('opens a 2.9.1 estimate file with the current model and says so', () => {
    const read = readCompare(JSON.stringify(pool))
    expect(read.options.model).toBe('joint-lands-v1')
    expect(read.olderEstimate).toBe(true)
    expect(read).not.toHaveProperty('rows')
    expect(readCompare(JSON.stringify(legacy)).olderEstimate).toBe(false)
  })
  it('reads back the parameters that Compare exports, for both models', () => {
    const analysis = {
      spellAnalysisModel: 'physical-v1',
      totalCards: 60,
      totalLands: 20,
      cards: revision.cards,
    }
    const record = { id: 'a', timestamp: 0, deckName: '', deckList: '', analysis }
    for (const model of [ESTIMATE_MODEL, 'physical-v1'] as const) {
      const { parameters, schema } = decision(record, record, model)
      const file = { schema, model, parameters, revisions: [revision, revision] }
      expect(readCompare(JSON.stringify(file)).options.model).toBe(model)
    }
    expect(initialCompare.model).toBe(ESTIMATE_MODEL)
  })
  it('replays legacy lists and tempo settings without trusting any prior results', () => {
    const read = readCompare(JSON.stringify(legacy))
    expect(read.plans[0].swaps).toEqual([])
    expect(read).not.toHaveProperty('rows')
    expect(readCompare(JSON.stringify(tempo)).options).toMatchObject({
      model: 'tempo-v1',
      draw: true,
      seed: 0,
      samples: 10000,
    })
  })
  it('rejects invalid budgets, models, populations and exchanges before analysis', () => {
    for (const change of [
      { model: 'tempo-v3' },
      { schema: 'other' },
      { parameters: { ...tempo.parameters, seed: -1 } },
      { parameters: { ...tempo.parameters, samples: 9999999 } },
      { revisions: [revision, { ...revision, totalCards: 59 }] },
      {
        plans: [
          { originalDeck, swaps: [swap] },
          { originalDeck, swaps: [] },
        ],
      },
    ])
      expect(() => readCompare(JSON.stringify({ ...tempo, ...change }))).toThrow()
    expect(() => readCompare(' '.repeat(compareFileLimit + 1))).toThrow()
  })
})

it('resolves audited MDFC aliases across a board exchange without accepting unrelated cards', () => {
  const front = "Agadeem's Awakening",
    back = 'Agadeem, the Undercrypt'
  const plan = {
    originalDeck: revision.deck + '\nSideboard\n1 ' + front,
    swaps: [{ cardIn: front, cardOut: 'Mountain', quantity: 1 }],
  }
  const rev = {
    ...revision,
    deck: buildBoard(plan).deck.replace(front, back),
    cards: [
      { ...revision.cards[0], quantity: 19 },
      revision.cards[1],
      { name: back, isLand: true, quantity: 1 },
      { ...revision.cards[0], quantity: 1, isSideboard: true },
    ],
  }
  const input = { ...legacy, revisions: [rev, rev], plans: [plan, plan] }
  expect(readCompare(JSON.stringify(input)).plans[0].swaps[0].cardIn).toBe(back)
  expect(() => readCompare(JSON.stringify(input).split(front).join('Island'))).toThrow()
  expect(() => readCompare(JSON.stringify({ ...legacy, selected: 'Unknown' }))).toThrow()
})
