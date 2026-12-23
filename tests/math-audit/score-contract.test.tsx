import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import EnhancedRecommendations from '../../src/components/EnhancedRecommendations'
import { healthScoreBand } from '../../src/utils/healthScore'

afterEach(cleanup)
const analysis = { consistency: 0.72, landRatio: 0.4, avgCMC: 3, atRiskSpells: 0.8 }
const show = (overrides = {}) =>
  render(<EnhancedRecommendations analysis={{ ...analysis, ...overrides }} recommendations={[]} />)

it('Recommendations repeat the Health Score instead of computing a second one', () => {
  show()
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('72')
  expect(screen.getByText(healthScoreBand(72).label)).toBeTruthy()
  expect(screen.queryByText(/Heuristic Manabase Score/)).toBeNull()
})
it('a missing share of fragile spells is reported, including after JSON persistence', () => {
  show(JSON.parse(JSON.stringify({ atRiskSpells: null })))
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('72')
  expect(screen.getByText(/The share of fragile spells is unavailable/)).toBeTruthy()
})
it('a zero share of fragile spells is a measured value', () => {
  show({ atRiskSpells: 0 })
  expect(screen.getByText('0%')).toBeTruthy()
  expect(screen.queryByText(/share of fragile spells is unavailable/)).toBeNull()
})
it('an unavailable Health Score stays unavailable', () => {
  show({ consistency: 0, consistencyUnavailable: true })
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Unavailable')
})
it('offers no button without an action', () => {
  show()
  expect(screen.queryAllByRole('button')).toEqual([])
})
