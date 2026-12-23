import { it, expect } from 'vitest'
import { decision, ESTIMATE_MODEL, tempoInterval } from '../decision'
import { landService } from '../../services/landService'
import { HEALTH_MODEL } from '../healthScore'
import type { AnalysisRecord } from '../../lib/privacy'

const deck = (n = 60, cost = '{U}'): AnalysisRecord => ({
  id: 'a',
  timestamp: 0,
  deckList: '',
  deckName: '',
  analysis: {
    spellAnalysisModel: 'physical-v1',
    healthModel: HEALTH_MODEL,
    totalCards: n,
    totalLands: 20,
    cards: [
      {
        name: 'Island',
        isLand: true,
        resolved: true,
        quantity: 20,
        producedMana: ['U'],
        landMetadata: landService.getLandSync('Island'),
      },
      { name: 'Opt', isLand: false, manaCost: cost, quantity: n - 20, resolved: true },
    ],
  },
})
it('allows different populations only in the estimate and fails closed', () => {
  const a = deck()
  expect(decision(a, a, ESTIMATE_MODEL).rows[0].delta).toBe(0)
  expect(decision(a, deck(61), ESTIMATE_MODEL).rows[0].delta).toBeLessThan(0)
  expect(decision(a, deck(61), 'physical-v1').blocked).toBeTruthy()
  // A different printed cost is another question, and snow mana stays outside the model.
  for (const b of [deck(60, '{B}'), deck(60, '{W/U}'), deck(60, '{S}')])
    expect(decision(a, b, ESTIMATE_MODEL).coverage).toBe(0)
  const snow = deck(60, '{S}')
  expect(decision(snow, snow, ESTIMATE_MODEL).rows[0].A.reason).toContain('outside the model')
  const hybrid = deck(60, '{W/U}')
  expect(decision(hybrid, hybrid, ESTIMATE_MODEL).rows[0].delta).toBe(0)
  const b = deck()
  b.analysis.cards[0].quantity = 21
  expect(decision(a, b, ESTIMATE_MODEL).coverage).toBe(0)
  b.analysis.spellAnalysisModel = 'legacy'
  expect(decision(a, b, ESTIMATE_MODEL).blocked).toBeTruthy()
})

it('refuses unidentified cards and lands without data instead of guessing', () => {
  for (const change of [{ resolved: false }, { landMetadata: undefined }, { quantity: 0 }]) {
    const b = deck()
    Object.assign(b.analysis.cards[0], change)
    const row = decision(b, b, ESTIMATE_MODEL).rows[0]
    expect(row.A.percentage).toBeUndefined()
    expect(row.A.reason).toBeTruthy()
  }
})

it('counts the colorless mana of painlands and filter lands, and a true zero', () => {
  const a = deck(60, '{C}')
  const b = deck(60, '{C}')
  const land = b.analysis.cards[0]
  for (const name of ['Underground River', 'Adarkar Wastes', 'Karplusan Forest', 'Sunken Ruins']) {
    const landMetadata = landService.getLandSync(name)
    b.analysis.cards[0] = { ...land, name, landMetadata, producedMana: landMetadata!.produces }
    const row = decision(a, b, ESTIMATE_MODEL).rows[0]
    expect(row.A.percentage).toBe(0)
    const miss = Array.from({ length: 7 }, (_, i) => (40 - i) / (60 - i)).reduce((x, y) => x * y)
    expect(row.delta).toBeCloseTo(100 * (1 - miss), 10)
  }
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

it('reports no change when the same cards come in another order', () => {
  const land = (name: string, quantity: number) => {
    const landMetadata = landService.getLandSync(name)!
    const producedMana = landMetadata.produces
    return { name, quantity, isLand: true, resolved: true, producedMana, landMetadata }
  }
  const a = deck(60, '{1}{U}{U}')
  a.analysis.cards.splice(0, 1, land('Island', 9), land('Watery Grave', 4), land('Swamp', 7))
  const b = structuredClone(a)
  b.analysis.cards.reverse()
  expect(decision(a, b, ESTIMATE_MODEL).rows[0].delta).toBe(0)
})
