import { describe, expect, it } from 'vitest'
import { computeBaseCastabilityAtTurn } from '../../src/services/castability/acceleratedAnalyticEngine'
import { computeAcceleratedCastabilityAtTurn } from '../../src/services/castability/acceleratedAnalyticEngine'
import { hypergeom } from '../../src/services/castability/hypergeom'
import { landPaymentGroups, untappedTurns } from '../../src/services/castability/jointPayment'
import { parsePhysicalCost } from '../../src/services/castability/parsePhysicalCost'
import { physicalManaProbability } from '../../src/services/castability/physicalManaEngine'
import { getProducerFromSeed } from '../../src/data/manaProducerSeed'
import { landService } from '../../src/services/landService'
import type { DeckCard } from '../../src/services/deckAnalyzer'
import { canPay, enumerateHands } from './oracle'

type Spec = [name: string, count: number][]
const land = (name: string) => landService.getLandSync(name)!
const cards = (spec: Spec) =>
  spec.map(([name, quantity]) => ({
    name,
    quantity,
    isLand: true,
    producedMana: land(name).produces,
    landMetadata: land(name),
  })) as unknown as DeckCard[]
const context = (playDraw: 'PLAY' | 'DRAW') => ({
  playDraw,
  removalRate: 0,
  defaultRockSurvival: 1,
})

function estimate(size: number, spec: Spec, text: string, playDraw: 'PLAY' | 'DRAW' = 'PLAY') {
  const cost = parsePhysicalCost(text)
  const totalLands = spec.reduce((n, [, count]) => n + count, 0)
  return computeBaseCastabilityAtTurn(
    {
      deckSize: size,
      totalLands,
      landColorSources: {},
      landGroups: landPaymentGroups(cards(spec)),
    },
    cost,
    cost.mv,
    context(playDraw)
  )
}
function exact(size: number, spec: Spec, text: string, playDraw: 'PLAY' | 'DRAW' = 'PLAY') {
  const cost = parsePhysicalCost(text)
  const physicalLands = spec.flatMap(([name, count]) => Array(count).fill(land(name)))
  const result = physicalManaProbability(
    { deckSize: size, totalLands: physicalLands.length, landColorSources: {}, physicalLands },
    cost,
    cost.mv,
    [],
    playDraw,
    2_000_000
  )
  if (result.status !== 'exact') throw new Error(result.reason)
  return result.p2
}

describe('joint payment against the independent oracle', () => {
  // Every eight-card draw of a ten-card library, with exhaustive payments.
  it.each([
    [
      ['W', 'U'],
      [['W'], ['W'], ['U'], ['U']],
    ],
    [
      ['W', 'U'],
      [['W', 'U'], ['G'], ['G'], ['G']],
    ],
    [
      ['W', 'U'],
      [['W', 'U'], ['W', 'U'], ['W'], ['G']],
    ],
    [
      ['U', 'U'],
      [['W', 'U'], ['U'], ['W'], ['W', 'B']],
    ],
  ])('%s from %s', (pips, sources) => {
    const library = [...sources, ...Array(10 - sources.length).fill([])]
    const hands = enumerateHands(library, 8)
    const expected =
      hands.filter((h) =>
        canPay(
          h.filter((s) => s.length),
          pips
        )
      ).length / hands.length
    const actual = computeBaseCastabilityAtTurn(
      {
        deckSize: 10,
        totalLands: sources.length,
        landColorSources: {},
        landGroups: sources.map((colors) => ({
          count: 1,
          mask: colors.reduce((bits, color) => bits | (1 << 'WUBRGC'.indexOf(color)), 0),
        })),
      },
      parsePhysicalCost(pips.map((pip) => `{${pip}}`).join('')),
      2,
      context('PLAY')
    )
    expect(actual.p2).toBeCloseTo(expected, 12)
  })
})

describe('joint payment against the exact sequencing engine', () => {
  const basics: Spec = [
    ['Plains', 8],
    ['Island', 8],
    ['Swamp', 8],
  ]
  const taplands: Spec = [
    ['Plains', 6],
    ["Raffine's Tower", 12],
    ['Island', 6],
  ]

  it.each<[number, string, Spec, 'PLAY' | 'DRAW']>([
    [60, '{W}{U}{B}', basics, 'PLAY'],
    [60, '{W}{U}{B}', basics, 'DRAW'],
    [60, '{R}{R}', [['Mountain', 20]], 'PLAY'],
    [60, '{W}', taplands, 'PLAY'],
    [60, '{W}{U}', taplands, 'DRAW'],
    [60, '{2}{W}{W}', taplands, 'PLAY'],
    [
      40,
      '{G/W}{G/W}',
      [
        ['Forest', 9],
        ['Plains', 8],
      ],
      'PLAY',
    ],
    [
      40,
      '{1}{G/W}{W}',
      [
        ['Forest', 9],
        ['Plains', 8],
      ],
      'PLAY',
    ],
    [
      99,
      '{G}{W}{U}{B}',
      [
        ['Forest', 9],
        ['Plains', 9],
        ['Island', 10],
        ['Swamp', 10],
      ],
      'PLAY',
    ],
    [
      60,
      '{2}{U}{U}',
      [
        ['Plains', 7],
        ['Island', 9],
        ['Seachrome Coast', 4],
        ['Deserted Beach', 4],
      ],
      'PLAY',
    ],
  ])('%i cards, %s, %j on the %s is identical', (size, cost, spec, playDraw) => {
    expect(estimate(size, spec, cost, playDraw).p2).toBeCloseTo(
      exact(size, spec, cost, playDraw),
      9
    )
  })

  it.each<[string, Spec]>([
    [
      '{1}{W}{U}',
      [
        ['Plains', 9],
        ['Island', 9],
        ['Glacial Fortress', 6],
      ],
    ],
    [
      '{W}{U}{B}',
      [
        ['Plains', 5],
        ['Island', 6],
        ['Swamp', 5],
        ["Raffine's Tower", 4],
        ['Drowned Catacomb', 4],
      ],
    ],
  ])('check lands, %s: within one point', (cost, spec) => {
    expect(Math.abs(estimate(60, spec, cost).p2 - exact(60, spec, cost))).toBeLessThan(0.01)
  })

  it('no longer reports the best single color as the whole payment', () => {
    // 65% was displayed until 2026-12-23.
    expect(estimate(60, basics, '{W}{U}{B}').p2).toBeCloseTo(0.3909, 3)
  })
})

describe('lands whose colors depend on play', () => {
  // Values below are closed hypergeometric forms, written without the engine.
  const none = (count: number, seen: number) => hypergeom.pmf(60, count, seen, 0)

  it('gives a Verge its first color alone on turn one', () => {
    const spec: Spec = [
      ['Gloomlake Verge', 4],
      ['Swamp', 8],
    ]
    expect(estimate(60, spec, '{B}').p2).toBeCloseTo(1 - none(8, 7), 12)
    expect(estimate(60, spec, '{U}').p2).toBeCloseTo(1 - none(4, 7), 12)
  })

  it('unlocks the second color only with a land of the right type', () => {
    // Black needs a Verge and an Island. A Forest unlocks nothing.
    const verge: [string, number] = ['Gloomlake Verge', 4]
    const both = 1 - none(4, 8) - none(10, 8) + none(14, 8)
    expect(estimate(60, [verge, ['Island', 10]], '{1}{B}').p2).toBeCloseTo(both, 12)
    expect(estimate(60, [verge, ['Forest', 10]], '{1}{B}').p2).toBe(0)
  })

  it('lets a Pathway make either color, one per copy', () => {
    const spec: Spec = [['Hengegate Pathway', 12]]
    expect(estimate(60, spec, '{W}').p2).toBeCloseTo(1 - none(12, 7), 12)
    expect(estimate(60, spec, '{U}').p2).toBeCloseTo(1 - none(12, 7), 12)
    expect(estimate(60, spec, '{W}{U}').p2).toBeCloseTo(hypergeom.atLeast(60, 12, 8, 2), 12)
  })
})

describe('joint payment contract', () => {
  const green: Spec = [['Forest', 20]]
  const deck = {
    deckSize: 60,
    totalLands: 20,
    landColorSources: { G: 20 },
    landGroups: landPaymentGroups(cards(green)),
  }

  it('perfect land drops never fall below the realistic value', () => {
    for (const cost of ['{G}', '{1}{G}', '{4}{G}{G}']) {
      const { p1, p2 } = estimate(60, green, cost)
      expect(p1).toBeGreaterThanOrEqual(p2)
    }
  })

  it('ramp never lowers the estimate, even when its mana cannot pay the pips', () => {
    const ring = [{ def: getProducerFromSeed('Sol Ring')!, copies: 1 }]
    const cost = parsePhysicalCost('{G}{G}')
    const base = computeBaseCastabilityAtTurn(deck, cost, 2, context('PLAY')).p2
    const ramp = computeAcceleratedCastabilityAtTurn(
      hypergeom,
      deck,
      cost,
      2,
      ring,
      context('PLAY')
    )
    expect(ramp.p2).toBeGreaterThanOrEqual(base - 1e-12)
  })

  it('counts two mana from Ancient Tomb but never as colored mana', () => {
    const tomb = [{ count: 20, mask: 1 << 5, amount: 2 }]
    const profile = { deckSize: 60, totalLands: 20, landColorSources: {}, landGroups: tomb }
    const at = (cost: string, turn: number) =>
      computeBaseCastabilityAtTurn(profile, parsePhysicalCost(cost), turn, context('PLAY')).p2
    expect(at('{2}', 1)).toBeCloseTo(hypergeom.atLeast(60, 20, 7, 1), 12)
    expect(at('{C}{C}', 1)).toBeCloseTo(hypergeom.atLeast(60, 20, 7, 1), 12)
    expect(at('{1}{U}', 2)).toBe(0)
  })

  it('reads entry conditions as turns', () => {
    expect(untappedTurns(land('Island'))).toMatchObject({ from: 1 })
    expect(untappedTurns(land('Seachrome Coast'))).toMatchObject({ from: 1, to: 3 })
    expect(untappedTurns(land('Deserted Beach'))).toMatchObject({ from: 3 })
    expect(untappedTurns(land('Glacial Fortress'))).toMatchObject({ from: 2 })
  })

  it('returns zero, not NaN, without lands or cards', () => {
    expect(estimate(60, [], '{G}')).toMatchObject({ p1: 0, p2: 0 })
    expect(estimate(0, [], '{G}')).toMatchObject({ p1: 0, p2: 0 })
  })
})
