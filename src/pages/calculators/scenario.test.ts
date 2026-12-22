import { describe, expect, it } from 'vitest'
import { topics, type Topic } from './routes'
import { compareDraws, example, populations, readScenario, scenarioHash } from './scenario'

// Independent integer coefficients, with no shared factorials or cumulative routines.
function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0n
  let value = 1n
  for (let i = 1; i <= k; i++) value = (value * BigInt(n + 1 - i)) / BigInt(i)
  return value
}
function oracle(size: number, hits: number, seen: number, want: number) {
  let total = 0n
  for (let i = want; i <= seen; i++) total += choose(hits, i) * choose(size - hits, seen - i)
  return Number(total) / Number(choose(size, seen))
}
describe('public mana calculators', () => {
  it.each(topics)('reproduces independent draw probabilities for %s', (topic: Topic) => {
    for (const size of populations[topic]) {
      for (const draw of ['PLAY', 'DRAW'] as const) {
        for (const turn of [1, 2, 3, 4, 5, 6, 7, 8]) {
          for (const copies of topic === 'sources' ? [1, 2, 3] : [1]) {
            for (const hits of [0, 1, 3, 8, 16, 19, 20, 23, 36, size - 1]) {
              const test = { size, draw, turn, copies, count: String(hits) }
              const result = compareDraws(topic, test)!
              const seen = (draw === 'DRAW' ? 7 : 6) + turn
              const want = topic === 'sources' ? copies : turn
              expect(result.seen).toBe(seen)
              expect(result.base).toBeCloseTo(oracle(size, hits, seen, want), 11)
              expect(result.plus).toBeCloseTo(oracle(size, hits + 1, seen, want), 11)
              expect(readScenario(topic, scenarioHash(test))).toEqual(test)
            }
          }
        }
      }
    }
  })
  it('shows no gain when both alternatives guarantee the draw', () => {
    const test = { ...example('lands', 40), count: '38', turn: 1, draw: 'DRAW' as const }
    expect(compareDraws('lands', test)).toMatchObject({ base: 1, plus: 1, delta: 0 })
  })
  it('distinguishes missing and invalid counts from zero', () => {
    for (const count of ['', ' ', '1e1', '60', '-1', '1.5', '999', 'NaN']) {
      expect(compareDraws('lands', { ...example('lands'), count })).toBeNull()
    }
    expect(compareDraws('lands', { ...example('lands'), count: '0' })?.base).toBe(0)
    expect(compareDraws('commander', { ...example('commander'), size: 100 })).toBeNull()
  })
  it('restricts fragment inputs to the right question and to numeric data', () => {
    for (const hash of [
      '#d=list',
      '#odds=100.36.4.1.1',
      '#odds=60.24.9.1.0',
      '#odds=60.23.3.2.0',
      '#odds=60.23.3.1.0&name=deck',
    ]) {
      expect(readScenario('lands', hash)).toBeNull()
    }
    expect(readScenario('commander', '#odds=98.36.4.1.1')?.size).toBe(98)
  })
})
