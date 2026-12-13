import { describe, expect, it } from 'vitest'
import type { ScryfallCard } from '../../types/scryfall'
import { checkCommanderIdentity } from '../commanderIdentity'
import { analyzeWithArchetype } from '../mulliganSimulatorAdvanced'
import { getProducerFromSeed } from '../../data/manaProducerSeed'
import { producerActivationIssue } from '../castability/producerContract'

const entry = (name: string, isCommander = false) => ({ name, isCommander, quantity: 1 })
const cards = [
  entry('A', true),
  entry('B', true),
  entry('Front'),
  { ...entry('Reserve'), isSideboard: true },
]
const oracle = (name: string, colors: string[], oracle_text = '') =>
  ({
    name,
    color_identity: colors,
    type_line: 'Legendary Creature',
    oracle_text,
  }) as ScryfallCard
const fixture = {
  A: oracle('A', ['B'], 'Partner (Reminder)'),
  B: oracle('B', ['U'], 'Partner'),
  Front: {
    ...oracle('Front // Back', ['B', 'U']),
    card_faces: [
      { name: 'Front', type_line: 'Creature' },
      { name: 'Back', type_line: 'Creature' },
    ],
  },
  Reserve: oracle('Reserve', ['G']),
}
function evaluate(data: Record<string, ScryfallCard>) {
  return checkCommanderIdentity(cards, (n) => data[n])
}

describe('Commander identity, active zones only', () => {
  it('recognizes a resolved back face but still checks both colors', () => {
    const active = [entry('A', true), entry('Back')]
    expect(
      checkCommanderIdentity(active, (n) => (n === 'A' ? fixture.A : fixture.Front))
    ).toMatchObject({ status: 'Incompatible', conflicts: ['Back (U)'] })
  })
  it('unions compatible partners and checks the full card', () => {
    expect(evaluate(fixture)).toMatchObject({ status: 'Compatible', allowed: ['U', 'B'] })
    expect(
      evaluate({ ...fixture, Front: { ...fixture.Front, color_identity: ['U', 'R'] } })
    ).toMatchObject({
      status: 'Incompatible',
      conflicts: ['Front (R)'],
    })
  })
  it('never promotes missing data, unsupported pairs or a fuzzy result to compatible', () => {
    expect(evaluate({ A: fixture.A, B: fixture.B }).status).toBe('Unknown')
    expect(evaluate({ ...fixture, B: oracle('B', ['U']) }).status).toBe('Unknown')
    expect(evaluate({ ...fixture, Front: oracle('Other', []) }).status).toBe('Unknown')
    expect(evaluate({ ...fixture, Front: oracle('Front', ['C']) }).status).toBe('Unknown')
    expect(
      checkCommanderIdentity([entry('The Prismatic Piper', true), entry('Forest')], (n) =>
        oracle(n, [])
      ).status
    ).toBe('Unknown')
  })
  it('enforces basic land types without confusing colorless with unknown', () => {
    const active = [entry('Leader', true), entry('Source')]
    expect(checkCommanderIdentity(active, (n) => oracle(n, [])).status).toBe('Compatible')
    expect(
      checkCommanderIdentity(active, (n) => ({
        ...oracle(n, []),
        type_line: n === 'Leader' ? 'Creature' : 'Land — Forest',
      })).status
    ).toBe('Incompatible')
  })
})

it('shares exact activation checks with ramp details', () => {
  const ring = getProducerFromSeed('Sol Ring')!
  expect(producerActivationIssue(ring)).toBeUndefined()
  expect(producerActivationIssue({ ...ring, producesAmount: 1 })).toMatch(/not been audited/)
  expect(producerActivationIssue(getProducerFromSeed('Arcane Signet')!)).toMatch(/not been audited/)
})

it('replays complete seeded output, including examples, zones and unrounded values', () => {
  const deck = [
    {
      name: 'Island',
      isLand: true,
      quantity: 24,
      colors: [],
      producedMana: ['U' as const],
      manaCost: '',
      cmc: 0,
    },
    { name: 'Opt', isLand: false, quantity: 36, colors: [], manaCost: '{U}', cmc: 1 },
  ]
  for (const multiplayer of [false, true]) {
    const run = (seed: number) => analyzeWithArchetype(deck, 'control', 120, { seed, multiplayer })
    const a = run(0)
    expect(a).toEqual(run(0))
    expect(a.distributions).not.toEqual(run(0xffffffff).distributions)
    expect(a.policyValues?.keepSeven).toEqual(
      multiplayer ? a.policyValues?.paidSeven : a.policyValues?.six
    )
    expect(a.qualityScore).toBe(Math.round(a.policyValues!.firstSeven))
    expect(
      analyzeWithArchetype(
        [
          ...deck,
          { ...deck[0], isCommander: true, quantity: 1 },
          { ...deck[1], isSideboard: true },
        ],
        'control',
        120,
        { seed: 0, multiplayer }
      )
    ).toEqual(a)
  }
})
