import { it, expect } from 'vitest'
import { decision, poolPercent, tempoInterval } from '../decision'
import { landService } from '../../services/landService'
import type { AnalysisRecord } from '../../lib/privacy'

it('matches individual hand enumeration with distinct land assignment', () => {
  for (let x = 0; x <= 3; x++)
    for (let y = 0; y <= 3; y++)
      for (let flex = 0; flex <= 2; flex++) {
        const cards = [
          ...Array(x).fill('U'),
          ...Array(y).fill('B'),
          ...Array(flex).fill('UB'),
          'R',
          '',
          '',
          '',
        ]
        let total = 0,
          ok = 0
        for (let mask = 0; mask < 2 ** cards.length; mask++) {
          const hand = cards.filter((_, i) => mask & (1 << i))
          if (hand.length !== 4) continue
          total++
          if (
            hand.filter(Boolean).length >= 3 &&
            hand.some((a, i) => a.includes('U') && hand.some((b, j) => j !== i && b.includes('B')))
          )
            ok++
        }
        expect(poolPercent([x, y, flex, 1, 3], 4, 3, 1, 1)).toBeCloseTo((ok * 100) / total, 10)
      }
})
const deck = (n = 60, cost = '{U}'): AnalysisRecord => ({
  id: 'a',
  timestamp: 0,
  deckList: '',
  deckName: '',
  analysis: {
    spellAnalysisModel: 'physical-v1',
    totalCards: n,
    totalLands: 20,
    cards: [
      {
        name: 'Island',
        isLand: true,
        resolved: true,
        quantity: 20,
        landMetadata: landService.getLandSync('Island'),
      },
      { name: 'Opt', isLand: false, manaCost: cost, quantity: n - 20, resolved: true },
    ],
  },
})
it('allows different populations only in the explicit pool and fails closed', () => {
  const a = deck()
  expect(decision(a, a, 'pool-v1').rows[0].delta).toBe(0)
  expect(decision(a, deck(61), 'pool-v1').rows[0].delta).toBeLessThan(0)
  expect(decision(a, deck(61), 'physical-v1').blocked).toBeTruthy()
  for (const b of [deck(60, '{B}'), deck(60, '{W/U}'), deck(60, '{S}')])
    expect(decision(a, b, 'pool-v1').coverage).toBe(0)
  const b = deck()
  b.analysis.cards[0].quantity = 21
  expect(decision(a, b, 'pool-v1').coverage).toBe(0)
  b.analysis.spellAnalysisModel = 'legacy'
  expect(decision(a, b, 'pool-v1').blocked).toBeTruthy()
})

it('rejects universal source claims without verified activation conditions', () => {
  for (const name of ['Exotic Orchard', 'Reflecting Pool', 'Command Tower']) {
    const b = deck()
    b.analysis.cards[0] = {
      ...b.analysis.cards[0],
      name,
      landMetadata: landService.getLandSync(name),
    }
    const row = decision(deck(), b, 'pool-v1').rows[0]
    expect(row.delta).toBeUndefined()
    expect(row.B.reason).toContain(name)
  }
})

it('distinguishes verified painland mana, unknown filters and true zero for C', () => {
  const a = deck(60, '{C}')
  const b = deck(60, '{C}')
  const land = b.analysis.cards[0]
  for (const name of ['Underground River', 'Adarkar Wastes', 'Karplusan Forest']) {
    b.analysis.cards[0] = { ...land, name, landMetadata: landService.getLandSync(name) }
    const row = decision(a, b, 'pool-v1').rows[0]
    expect(row.A.percentage).toBe(0)
    const miss = Array.from({ length: 7 }, (_, i) => (40 - i) / (60 - i)).reduce((x, y) => x * y)
    expect(row.delta).toBeCloseTo(100 * (1 - miss), 10)
  }
  const name = 'Sunken Ruins'
  b.analysis.cards[0] = { ...land, name, landMetadata: landService.getLandSync(name) }
  const row = decision(a, b, 'pool-v1').rows[0]
  expect(row.B.reason).toContain(name)
  expect(row.delta).toBeUndefined()
})

it('keeps the paired verdict consistent with the displayed interval', () => {
  expect(tempoInterval(0.65, 0.6841213106281755)).toEqual({
    delta: '+0.65',
    margin: '0.69',
    inconclusive: true,
  })
  expect(tempoInterval(-0.65, 0.649)).toEqual({
    delta: '-0.65',
    margin: '0.65',
    inconclusive: true,
  })
  expect(tempoInterval(0.03, 0.019).inconclusive).toBe(false)
})
