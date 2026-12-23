import { expect, it } from 'vitest'
import { LAND_SEED } from '../../data/landSeed'
import type { DeckCard } from '../deckAnalyzer'
import { parsePhysicalCost } from '../castability/parsePhysicalCost'
import { physicalManaProbability } from '../castability/physicalManaEngine'
import { decision, ESTIMATE_MODEL } from '../../utils/decision'
import { HEALTH_MODEL } from '../../utils/healthScore'
import { prepareTempo } from '../tempo'
import { simulateTempo } from '../tempoSimulation'

// Unordered opening copies still have distinct indices. The reference checks *all*
// draw orders, placements, printed faces and assignments by brute force. No solver,
// parser, memoisation, source metadata or RNG from the application as oracle.
function permutations<T>(items: T[], take = items.length): T[][] {
  if (take === 0) return [[]]
  return items.flatMap((v, i) =>
    permutations(
      items.filter((_, j) => i !== j),
      take - 1
    ).map((rest) => [v, ...rest])
  )
}

const sources: Record<string, string> = {
  Island: 'U',
  Swamp: 'B',
  Mountain: 'R',
  'Blood Crypt': 'BR',
  'Blackcleave Cliffs': 'BR',
  'Haunted Ridge': 'BR',
  'Blightstep Pathway': 'B/R',
  'Gloomlake Verge': 'U',
  'Restless Reef': 'UB',
  'Watery Grave': 'UB',
  'Sunken Hollow': 'UB',
  'Drowned Catacomb': 'UB',
  'Underground River': 'UBC',
}
const typed = (n: string) =>
  ['Island', 'Swamp', 'Watery Grave', 'Blood Crypt', 'Sunken Hollow'].includes(n)

// Every fixture here asks for T mana on T. With one mana per land all T slots
// must be filled, and only the last entry can still be tapped.
function reference(draw: string[], opening: number, pips: string[]) {
  const turn = pips.length
  const assignments = permutations(pips)
  return permutations(
    draw.map((_, i) => i),
    turn
  ).some((slots) => {
    if (slots.some((slot, i) => slot >= opening + i || !sources[draw[slot]])) return false
    const lands = slots.map((i) => draw[i])
    const prior = lands.slice(0, -1)
    switch (lands[turn - 1]) {
      case 'Restless Reef':
        return false
      case 'Haunted Ridge':
        if (turn < 3) return false
        break
      case 'Blackcleave Cliffs':
        if (turn > 3) return false
        break
      case 'Drowned Catacomb':
        if (!prior.some(typed)) return false
        break
      case 'Sunken Hollow':
        if (prior.filter((n) => ['Island', 'Swamp', 'Mountain'].includes(n)).length < 2)
          return false
    }
    const faces = lands.reduce<string[][]>(
      (paths, n) => {
        const mana = n === 'Gloomlake Verge' && lands.some(typed) ? 'UB' : sources[n]
        return paths.flatMap((path) => mana.split('/').map((face) => [...path, face]))
      },
      [[]]
    )
    return faces.some((mana) =>
      assignments.some((order) =>
        order.every((pip, i) => pip === '*' || [...pip].some((c) => mana[i].includes(c)))
      )
    )
  })
}
function make(name: string, quantity = 1, manaCost = ''): DeckCard {
  return {
    name,
    quantity,
    manaCost,
    cmc: 0,
    colors: [],
    resolved: true,
    isLand: !manaCost,
    producedMana: !manaCost ? (LAND_SEED[name].produces as DeckCard['producedMana']) : undefined,
    landMetadata: !manaCost ? LAND_SEED[name] : undefined,
  }
}
function solver(cards: DeckCard[], cost: string, turn: number) {
  const engine = prepareTempo(cards, cost, turn)
  if ('reason' in engine) throw Error(engine.reason)
  return engine.canPay
}

const checks: [string[], string, string[]][] = [
  [['Restless Reef', 'Island', 'Gloomlake Verge', 'Opt'], '{U}{B}', ['U', 'B']],
  [
    ['Restless Reef', 'Watery Grave', 'Drowned Catacomb', 'Gloomlake Verge', 'Opt'],
    '{1}{B}{B}',
    ['*', 'B', 'B'],
  ],
  [
    ['Mountain', 'Blightstep Pathway', 'Haunted Ridge', 'Blood Crypt', 'Opt'],
    '{B}{R}{R}',
    ['B', 'R', 'R'],
  ],
  [['Island', 'Sunken Hollow', 'Swamp', 'Watery Grave', 'Opt'], '{1}{U}{B}', ['*', 'U', 'B']],
  [
    ['Swamp', 'Mountain', 'Haunted Ridge', 'Blackcleave Cliffs', 'Opt'],
    '{2}{B}{R}',
    ['*', '*', 'B', 'R'],
  ],
  [['Underground River', 'Drowned Catacomb', 'Swamp', 'Opt'], '{C}{U/B}', ['C', 'UB']],
  [['Blightstep Pathway', 'Island', 'Swamp', 'Opt'], '{R}{B}', ['R', 'B']],
  [['Swamp', 'Haunted Ridge', 'Blackcleave Cliffs', 'Mountain'], '{B}{B}', ['B', 'B']],
]
for (const [names, cost, pips] of checks) {
  it('enumerates all draw orders and payments for ' + names.join(', '), () => {
    const canPay = solver(
      names.map((n) => make(n, 1, n === 'Opt' ? '{U}' : '')),
      cost,
      pips.length
    )
    const opening = names.length - pips.length + 1
    for (const order of permutations(names.map((_, i) => i))) {
      const draw = order.map((i) => names[i])
      expect(canPay(order, opening), draw.join(', ')).toBe(reference(draw, opening, pips))
    }
  })
}

// Compact main decks from the December reference lists. Keep test inputs
// independent of archived exports and refresh metadata through the current seed.
type Entry = [string, number, string]
const lists: Record<string, Entry[]> = {
  burn: [
    ['Mountain', 20, ''],
    ['Goblin Guide', 4, '{R}'],
    ['Monastery Swiftspear', 4, '{R}'],
    ['Eidolon of the Great Revel', 4, '{R}{R}'],
    ['Lightning Bolt', 4, '{R}'],
    ['Lava Spike', 4, '{R}'],
    ['Rift Bolt', 4, '{2}{R}'],
    ['Skewer the Critics', 4, '{2}{R}'],
    ['Searing Blaze', 4, '{R}{R}'],
    ['Skullcrack', 4, '{1}{R}'],
    ['Shard Volley', 4, '{R}'],
  ],
  dimir: [
    ['Swamp', 8, ''],
    ['Island', 9, ''],
    ['Gloomlake Verge', 4, ''],
    ['Restless Reef', 3, ''],
    ['Spyglass Siren', 4, '{U}'],
    ['Deep-Cavern Bat', 4, '{1}{B}'],
    ['Faerie Mastermind', 4, '{1}{U}'],
    ['Enduring Curiosity', 4, '{2}{U}{U}'],
    ['Preacher of the Schism', 4, '{2}{B}'],
    ['Kaito, Bane of Nightmares', 3, '{2}{U}{B}'],
    ['Go for the Throat', 4, '{1}{B}'],
    ['Cut Down', 3, '{B}'],
    ['Phantom Interference', 3, '{U}'],
    ["Tishana's Tidebinder", 3, '{2}{U}'],
  ],
  rakdos: [
    ['Blood Crypt', 4, ''],
    ['Blackcleave Cliffs', 4, ''],
    ['Blightstep Pathway', 4, ''],
    ['Haunted Ridge', 4, ''],
    ['Swamp', 5, ''],
    ['Mountain', 3, ''],
    ['Thoughtseize', 4, '{B}'],
    ['Fatal Push', 4, '{B}'],
    ['Bloodtithe Harvester', 4, '{B}{R}'],
    ['Bonecrusher Giant', 4, '{2}{R} // {1}{R}'],
    ['Fable of the Mirror-Breaker', 4, '{2}{R}'],
    ['Sheoldred, the Apocalypse', 3, '{2}{B}{B}'],
    ['Graveyard Trespasser', 3, '{2}{B}'],
    ['Go for the Throat', 2, '{1}{B}'],
    ['Duress', 2, '{B}'],
    ['Reckoner Bankbuster', 2, '{2}'],
    ['Unholy Annex', 4, '{2}{B} // {3}{B}{B}'],
  ],
}
const config = { draw: false, seed: 20261213, samples: 10000 }
const pairs = (name: string, remove: string, add: Entry) => {
  const a = lists[name].map((row) => make(...row))
  const b = structuredClone(a)
  b.find((c) => c.name === remove)!.quantity--
  const found = b.find((c) => c.name === add[0])
  if (found) found.quantity++
  else b.push(make(...add))
  return [a, b] as const
}
const burn = pairs('burn', 'Mountain', ['Lightning Strike', 1, '{1}{R}'])
const dimir = pairs('dimir', 'Cut Down', ['Island', 1, ''])
const rakdos = pairs('rakdos', 'Swamp', ['Mountain', 1, ''])

// Independent hypergeometric calculations. All counts fit in safe integers.
function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0
  let c = 1
  for (let i = 1; i <= k; i++) c = (c * (n - i + 1)) / i
  return c
}
const red = (n: number) => 100 * (1 - (choose(60 - n, 8) + n * choose(60 - n, 7)) / choose(60, 8))
const black = (n: number) => 100 * (1 - choose(60 - n, 7) / choose(60, 7))
function blue(n: number, timed: boolean) {
  let success = 0,
    lost = 0
  for (let u = 1; u <= 10; u++)
    for (let b = 0; b <= 8; b++) {
      if (u >= 2 && u + b >= 4) success += choose(n, u) * choose(8, b) * choose(52 - n, 10 - u - b)
      // Conditional on a Reef drawn on turn four. Of the nine previous cards,
      // we lack either one blue source or the fourth land, but not more.
      if (u + b >= 3 && (u === 1 || u + b === 3))
        lost += choose(n - 1, u) * choose(8, b) * choose(52 - n, 9 - u - b)
    }
  return 100 * (success / choose(60, 10) - (timed ? ((3 / 60) * lost) / choose(59, 9) : 0))
}
function snapshot(cards: DeckCard[], exact = false) {
  const physicalLands = cards
    .filter((c) => c.isLand)
    .flatMap((c) => Array(c.quantity).fill(c.landMetadata))
  const deck = {
    deckSize: 60,
    totalLands: physicalLands.length,
    landColorSources: {},
    physicalLands,
  }
  const spellAnalysis: Record<string, { percentage: number }> = {}
  if (exact)
    for (const card of cards.filter((c) => !c.isLand)) {
      const cost = parsePhysicalCost(card.manaCost)
      const result = physicalManaProbability(deck, cost, cost.mv, [], 'PLAY', 50000)
      if (result.status === 'exact') spellAnalysis[card.name] = { percentage: result.p2 * 100 }
    }
  return {
    id: 'fixture',
    deckName: '',
    deckList: '',
    timestamp: 0,
    analysis: {
      cards,
      totalCards: 60,
      totalLands: physicalLands.length,
      spellAnalysisModel: 'physical-v1',
      healthModel: HEALTH_MODEL,
      spellAnalysis,
    },
  }
}
it('recomputes the Compare contracts from closed forms for every common spell', () => {
  for (const [pair, title, coverage, a, b] of [
    [burn, 'Eidolon of the Great Revel', 10, red(20), red(19)],
    // Same closed forms as the paired simulation: late Reefs and tapped lands count.
    [dimir, 'Enduring Curiosity', 10, blue(16, true), blue(17, true)],
    [rakdos, 'Thoughtseize', 9, black(17), black(16)],
  ] as const) {
    const exact = pair === burn
    const report = decision(
      snapshot(pair[0], exact),
      snapshot(pair[1], exact),
      exact ? 'physical-v1' : ESTIMATE_MODEL
    )
    expect(report.coverage).toBe(coverage)
    if (exact) {
      // Burn only has Mountains. Each common spell costs R, RR, 1R or 2R.
      const turnByCost: Record<string, number> = { '{R}': 1, '{R}{R}': 2, '{1}{R}': 2, '{2}{R}': 3 }
      for (const spell of report.rows) {
        const turn = turnByCost[spell.cost]
        const seen = 6 + turn
        expect(spell.turn).toBe(turn)
        for (const [sample, lands] of [
          [spell.A, 20],
          [spell.B, 19],
        ] as const) {
          let insufficient = 0
          for (let k = 0; k < turn; k++)
            insufficient += choose(lands, k) * choose(60 - lands, seen - k)
          expect(sample.percentage).toBeCloseTo(100 * (1 - insufficient / choose(60, seen)), 9)
        }
      }
    }
    const row = report.rows.find((r) => r.name === title)!
    expect(row.A.percentage).toBeCloseTo(a, 9)
    expect(row.B.percentage).toBeCloseTo(b, 9)
  }
})
for (const [pair, cost, expectedA, expectedB] of [
  [burn, '{R}{R}', red(20), red(19)],
  [dimir, '{2}{U}{U}', blue(16, true), blue(17, true)],
  [rakdos, '{B}', black(17), black(16)],
] as const) {
  it(
    'checks paired simulation against a closed form for ' + cost,
    () => {
      const start = performance.now()
      const result = simulateTempo(pair[0], pair[1], cost, config)
      if (import.meta.env.VITE_TEMPO_PROOF) console.log(cost, performance.now() - start, result)
      // Independent bounded-variable diagnostic, not a 95% confidence claim.
      for (const [actual, exact] of [
        [result.A.percentage, expectedA],
        [result.B.percentage, expectedB],
      ] as const) {
        expect(actual).toBeGreaterThanOrEqual(0)
        expect(actual).toBeLessThanOrEqual(100)
        expect(Math.abs(actual! - exact)).toBeLessThan(3)
      }
      expect(result.delta).toBeCloseTo(result.B.percentage! - result.A.percentage!, 10)
      // Fixed regression seeds, not a requirement for every random seed.
      expect(Math.abs(result.delta! - (expectedB - expectedA))).toBeLessThan(result.margin!)
      expect(result.margin).toBeLessThan(1)
    },
    15000
  )
}
it('pairs the same histories in either direction and replays after reordering', () => {
  const [a, b] = rakdos
  const opts = { seed: 0, samples: 2000, draw: true }
  const ab = simulateTempo(a, b, '{B}{R}', opts)
  const ba = simulateTempo(b, a, '{B}{R}', opts)
  const aa = simulateTempo(a, a, '{B}{R}', opts)
  expect(aa.delta).toBe(0)
  expect(ab.A).toEqual(ba.B)
  expect(ab.B).toEqual(ba.A)
  expect(ab.gains).toBe(ba.losses)
  expect(ab.losses).toBe(ba.gains)
  expect(ab.delta).toBeCloseTo(-ba.delta!, 10)
  expect(ab.margin).toBeCloseTo(ba.margin!, 10)
  expect(ab).toEqual(simulateTempo([...a].reverse(), [...b].reverse(), '{B}{R}', opts))
  expect(ab.A.interval![0]).toBeLessThanOrEqual(ab.A.percentage!)
  expect(ab.A.interval![1]).toBeGreaterThanOrEqual(ab.A.percentage!)
  if (import.meta.env.VITE_TEMPO_PROOF) console.log('Rakdos T2 draw', ab)
})

it('the estimate and Tempo agree that a turn-one tapland pays nothing', () => {
  const [a, b] = ['Watery Grave', 'Restless Reef'].map((name) => [
    make(name, 20),
    make('Opt', 40, '{U}'),
  ])
  const [row] = decision(snapshot(a), snapshot(b), ESTIMATE_MODEL).rows
  expect(row.A.percentage).toBeCloseTo(black(20), 9)
  expect(row.B.percentage).toBe(0)
  const timed = simulateTempo(a, b, '{U}', { ...config, samples: 2000 })
  expect(timed.B.percentage).toBe(0)
  expect(timed.delta).toBeLessThan(-90)
  expect(solver([make('Restless Reef'), make('Island')], '{U}{U}', 2)([0, 1], 1)).toBe(true)
  expect(solver([make('Restless Reef'), make('Island')], '{U}{U}', 2)([1, 0], 1)).toBe(false)
})

it('detects an extra card on the draw via an exact seven-of-eight population', () => {
  const cards = [make('Island'), make('Opt', 7, '{U}')]
  const play = simulateTempo(cards, cards, '{U}', config)
  const draw = simulateTempo(cards, cards, '{U}', { ...config, draw: true })
  expect(Math.abs(play.A.percentage! - 87.5)).toBeLessThan(3)
  expect(draw.A.percentage).toBe(100)
})

it('distinguishes zero from absent payment, incomplete metadata, unsupported mechanics and budget refusals', () => {
  const opts = { seed: 0xffffffff, draw: false, samples: 2000 }
  const a = burn[0]
  expect(simulateTempo(a, a, '{0}', opts).A.percentage).toBe(100)
  for (const result of [
    ...['', '{?}', '{9}', '{S}', '{R} // {B}'].map((cost) => simulateTempo(a, a, cost, opts)),
    ...[0, 10001, 1.5].map((samples) => simulateTempo(a, a, '{R}', { ...opts, samples })),
    ...['Polluted Delta', 'Exotic Orchard', 'Reflecting Pool'].map((name) =>
      simulateTempo(a, [...a, make(name)], '{R}', opts)
    ),
    simulateTempo(a, [make('Island', 251)], '{R}', opts),
    simulateTempo(a, [make('Island', 6)], '{R}', opts),
    simulateTempo(a, [{ ...make('Island', 60), resolved: false }], '{R}', opts),
  ]) {
    expect(result.delta).toBeUndefined()
    expect(result.B.reason).toBeTruthy()
    expect(result.B.percentage).toBeUndefined()
  }
  expect(simulateTempo(a, a, '{R}', opts).delta).toBe(0)
})
it('uses only 99 or 98 library cards, even when other zones contain unsupported lands', () => {
  for (const leaders of [
    ["Atraxa, Praetors' Voice"],
    ['Tymna the Weaver', 'Thrasios, Triton Hero'],
  ]) {
    const n = 100 - leaders.length
    const active = [make('Island', 12), make('Opt', n - 12, '{U}')]
    const full = [
      ...active,
      ...leaders.map((name) => ({ ...make(name, 1, '{1}'), isCommander: true })),
      { ...make('Polluted Delta', 15), isSideboard: true },
    ]
    const opts = { ...config, draw: true }
    const start = performance.now()
    const actual = simulateTempo(full, active, '{U}', opts)
    if (import.meta.env.VITE_TEMPO_PROOF) console.log(n, performance.now() - start, actual)
    expect(actual.delta).toBe(0)
    expect(actual.A).toEqual(actual.B)
    expect(
      Math.abs(actual.A.percentage! - 100 * (1 - choose(n - 12, 8) / choose(n, 8)))
    ).toBeLessThan(3)
  }
})

it('rejects repeated physical copies and stops exhausted searches without caching a refusal', () => {
  const pay = solver([make('Gloomlake Verge', 15)], '{6}{B}', 8)
  const hand = Array.from({ length: 15 }, (_, i) => i)
  expect(() =>
    pay(
      hand.map(() => 0),
      8
    )
  ).toThrow()
  expect(() => pay(hand, 8)).toThrow(/budget/)
  expect(solver([make('Gloomlake Verge', 15)], '{7}{U}', 8)(hand, 8)).toBe(true)
})
it('can activate an earlier Verge even with the typed land entering tapped on the deadline', () => {
  const can = solver(
    [make('Gloomlake Verge'), make('Undercity Sewers'), make('Restless Reef')],
    '{B}',
    2
  )
  expect(can([0, 1], 1)).toBe(true)
  expect(can([0, 2], 1)).toBe(false)
})
// T2 BR. Split on the final card. A Ridge drawn last cannot contribute.
// Of the remaining eligible lands, at least one must enter untapped, and
// two units must cover black and red. All four dual families are flexible.
function twoColors(swamps: number, seen: number) {
  const counts = [12, 4, swamps, 8 - swamps, 36]
  let ok = 0
  for (let f = 0; f <= Math.min(12, seen - 1); f++)
    for (let h = 0; h <= 4; h++)
      for (let b = 0; b <= swamps; b++)
        for (let r = 0; r <= 8 - swamps; r++) {
          const copies = [f, h, b, r, seen - 1 - f - h - b - r]
          const ways = copies.reduce((p, k, i) => p * choose(counts[i], k), 1)
          if (!ways) continue
          for (let last = 0; last < 5; last++) {
            const flexible = f + Number(last === 0),
              black = b + Number(last === 2),
              red = r + Number(last === 3)
            if (
              flexible + black + red >= 1 &&
              flexible + black + red + h >= 2 &&
              flexible + black + h >= 1 &&
              flexible + red + h >= 1
            )
              ok += ways * (counts[last] - copies[last])
          }
        }
  return (100 * ok) / (choose(60, seen - 1) * (61 - seen))
}
it('checks Rakdos BR on the play and draw against independently counted hand classes', () => {
  for (const draw of [false, true]) {
    const actual = simulateTempo(rakdos[0], rakdos[1], '{B}{R}', { ...config, draw })
    const seen = draw ? 9 : 8
    if (import.meta.env.VITE_TEMPO_PROOF)
      console.log('BR', draw, twoColors(5, seen), twoColors(4, seen), actual)
    expect(Math.abs(actual.A.percentage! - twoColors(5, seen))).toBeLessThan(3)
    expect(Math.abs(actual.B.percentage! - twoColors(4, seen))).toBeLessThan(3)
  }
})

it('retains a conservative nonzero margin after observing no discordant pairs', () => {
  const opts = { ...config, samples: 2000 }
  const cards = [make('Island', 60)]
  const result = simulateTempo(cards, cards, '{U}', opts)
  // At zero successes the one-sided Chernoff inversion is 1 − alpha^(1/n).
  expect(result.margin).toBeCloseTo(100 * (1 - Math.pow(0.05 / 4, 1 / opts.samples)), 9)
  expect(result.A.interval![0]).toBeCloseTo(100 * Math.pow(0.05 / 2, 1 / opts.samples), 9)
  expect(result.A.interval![1]).toBe(100)
})
