import { CompareView } from '../../src/components/analyzer/CompareView'
import React from 'react'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { CastabilityTab } from '../../src/components/analyzer/CastabilityTab'
import { renderWithProviders } from '../test-utils'

vi.mock('../../src/components/ManaCostRow', () => ({
  default: ({ cardName, quantity, totalCards, producers }) => (
    <output data-testid={`payment-${cardName}`}>
      {`${quantity} in ${totalCards}; ramp: ${producers.map(({ def }) => def.name).join(', ')}`}
    </output>
  ),
}))

const card = (name, quantity, props = {}) => ({
  name,
  quantity,
  manaCost: '{1}',
  cmc: 1,
  colors: [],
  isLand: false,
  resolved: true,
  ...props,
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

function show(cards) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({}, { status: 404 }))
  )
  return renderWithProviders(<CastabilityTab analysisResult={{ cards }} multiplayer={false} setMultiplayer={vi.fn()} />)
}

it('F03 post-board preserves duplicate main and reserve counts and leaves the commander untouched', () => {
  show([
    card('Forest', 54, { isLand: true }),
    card('Opt', 2),
    card('Opt', 2),
    card('Lightning Bolt', 2),
    card('Opt', 1, { isCommander: true }),
    card('Lightning Bolt', 1, { isSideboard: true }),
    card('Lightning Bolt', 1, { isSideboard: true }),
  ])
  fireEvent.click(screen.getByRole('button', { name: 'Post-board', exact: true }))
  fireEvent.click(screen.getByRole('button', { name: 'Post-Board Analysis', exact: true }))
  for (let i = 0; i < 2; i++) {
    fireEvent.click(screen.getByRole('button', { name: 'Increase sideboard Lightning Bolt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Increase maindeck Opt' }))
  }
  fireEvent.click(screen.getByRole('button', { name: 'Apply Swaps' }))
  expect(
    screen.getAllByTestId('payment-Opt').map((row) => row.textContent.split(' in ')[0])
  ).toEqual(['1', '2'])
  expect(screen.getByTestId('payment-Lightning Bolt')).toHaveTextContent(/^4 in /)
})

const selvala = card('Selvala, Heart of the Wilds', 1, { isCommander: true })

it('F04 a 99+1 library of Forests has zero ramp and the commander is still a castability target', () => {
  show([selvala, card('Forest', 99, { isLand: true })])
  expect(screen.getByText('No ramp detected')).toBeVisible()
  expect(screen.getByTestId(`payment-${selvala.name}`)).toHaveTextContent('1 in 99; ramp:')
})

it('F04 partners stay outside a 98-card library with one actual producer', () => {
  show([
    selvala,
    card('Tymna the Weaver', 1, { isCommander: true }),
    card('Forest', 97, { isLand: true }),
    card('Sol Ring', 1),
  ])
  expect(screen.getByText(`1 ramp · ${Math.round((7 / 98) * 100)}% in opener`)).toBeVisible()
  for (const name of [selvala.name, 'Tymna the Weaver', 'Sol Ring']) {
    expect(screen.getByTestId(`payment-${name}`)).toHaveTextContent('1 in 98; ramp: Sol Ring')
  }
})

it('keeps summary-only history readable without payment snapshots', () => {
  const analysis = {averageCMC:0,totalCards:1,totalLands:1,consistency:0,landRatio:1}
  renderWithProviders(<CompareView a={{id:'a',analysis}} b={{id:'b',analysis}} />)
  expect(screen.getByText(/Saved summaries remain available/)).toBeTruthy()
})
