import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompareChange } from '../../src/components/analyzer/CompareChange'

const { analyze } = vi.hoisted(() => ({ analyze: vi.fn() }))
vi.mock('../../src/services/deckAnalyzer', () => ({ DeckAnalyzer: { analyzeDeck: analyze } }))
vi.mock('../../src/components/analyzer/CompareView', () => ({
  CompareView: ({ b }) => <p>Variant with {b.analysis.totalLands} lands</p>,
}))
vi.mock('../../src/components/analyzer/ShareContext', () => ({ ShareContext: () => null }))

const original = {
  totalCards: 60,
  totalLands: 24,
  cards: [
    { name: 'Plains', quantity: 24 },
    { name: 'Silvercoat Lion', quantity: 36 },
  ],
  consistency: 0.85,
}
const variant = { ...original, totalLands: 25 }
const onClose = () => {}

function editVariant() {
  fireEvent.change(screen.getByRole('textbox', { name: /edit your variant deck list/i }), {
    target: { value: 'Deck\n25 Plains\n35 Silvercoat Lion' },
  })
}

function analyzeVariant() {
  fireEvent.click(screen.getByRole('button', { name: 'Analyze variant' }))
}

describe('Compare variant completion metric', () => {
  let sendMetric
  beforeEach(() => {
    analyze.mockReset()
    vi.stubEnv('VITE_ANALYSIS_METRICS_ENABLED', 'true')
    sendMetric = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', sendMetric)
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('counts each newly calculated variant, independently of opening A and editing the draft', async () => {
    analyze.mockResolvedValue(variant)
    render(<CompareChange result={original} name="Original" onClose={onClose} />)
    editVariant()
    expect(sendMetric).not.toHaveBeenCalled()
    analyzeVariant()
    expect(await screen.findByText('Variant with 25 lands')).toBeTruthy()
    expect(sendMetric).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByRole('textbox', { name: 'Variant name' }), {
      target: { value: 'Renamed' },
    })
    expect(sendMetric).toHaveBeenCalledTimes(1)
    analyzeVariant()
    expect(await screen.findByText('Variant with 25 lands')).toBeTruthy()
    expect(sendMetric).toHaveBeenCalledTimes(2)
  })

  it('does not count a canceled variant that resolves after a replacement starts', async () => {
    let resolveCanceled
    analyze
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveCanceled = resolve
          })
      )
      .mockResolvedValueOnce(variant)
    render(<CompareChange result={original} name="Original" onClose={onClose} />)
    editVariant()
    analyzeVariant()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel variant calculation' }))
    analyzeVariant()
    expect(await screen.findByText('Variant with 25 lands')).toBeTruthy()
    await act(async () => resolveCanceled({ ...original, totalLands: 30 }))
    expect(analyze.mock.calls[0][1].signal.aborted).toBe(true)
    expect(screen.queryByText('Variant with 30 lands')).toBeNull()
    expect(sendMetric).toHaveBeenCalledTimes(1)
  })

  it('does not count a failed variant', async () => {
    analyze.mockRejectedValueOnce(new Error('Invalid variant'))
    render(<CompareChange result={original} name="Original" onClose={onClose} />)
    editVariant()
    analyzeVariant()
    expect(await screen.findByText('Invalid variant')).toBeTruthy()
    expect(sendMetric).not.toHaveBeenCalled()
  })
})
