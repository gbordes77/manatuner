import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import ManaCostRow from '../../src/components/ManaCostRow'
import { landService } from '../../src/services/landService'
import { getProducerFromSeed } from '../../src/data/manaProducerSeed'
import { landPaymentGroups } from '../../src/services/castability/jointPayment'
import { exactTail } from './oracle'
vi.mock('../../src/components/CardImageTooltip', () => ({
  CardImageTooltip: ({ children }: any) => children,
}))
afterEach(cleanup)
const props = {
  cardName: 'Path to Exile',
  quantity: 1,
  totalCards: 40,
  totalLands: 17,
  deckSources: { W: 10, G: 9 },
  physicalLands: [
    ...Array(8).fill(landService.getLandSync('Plains')!),
    ...Array(7).fill(landService.getLandSync('Forest')!),
    ...Array(2).fill(landService.getLandSync('Selesnya Guildgate')!),
  ],
  initialCardData: { name: 'Path to Exile', mana_cost: '{W}', cmc: 1 } as any,
  producers: [{ def: getProducerFromSeed('Llanowar Elves')!, copies: 1 }],
  accelContext: { playDraw: 'PLAY' as const, removalRate: 0.15, defaultRockSurvival: 0.95 },
  showAcceleration: true,
  probabilityModel: 'estimate' as const,
}
it('an explicit estimate remains numeric with default Limited removal, with an independent T1 source-count oracle', () => {
  render(<ManaCostRow {...props} />)
  expect(screen.getByTestId('mana-estimate').textContent).toBe(
    `Realistic: ${Math.round(exactTail(40, 10, 7, 1) * 100)}%`
  )
  expect(screen.getByTestId('best-case').textContent).toMatch(/^Best case: \d+%$/)
  expect(screen.queryByText('Calculation unavailable')).toBeNull()
})
it('exact mode keeps its refusal instead of silently substituting an estimate', () => {
  render(<ManaCostRow {...props} probabilityModel="exact" />)
  expect(screen.getByText('Calculation unavailable')).toBeTruthy()
  expect(screen.queryByTestId('mana-estimate')).toBeNull()
})
it.each(['{S}', '{W/P}', '{2/W}', 'invalid'])(
  'estimate does not discard unsupported cost %s',
  (mana_cost) => {
    render(
      <ManaCostRow {...props} initialCardData={{ name: 'Unknown', mana_cost, cmc: 1 } as any} />
    )
    expect(screen.getByText('Calculation unavailable')).toBeTruthy()
    expect(screen.queryByText(/\d+%/)).toBeNull()
  }
)
it('estimate requires actual source metadata', () => {
  render(<ManaCostRow {...props} physicalLands={null} />)
  expect(screen.getByText('Calculation unavailable')).toBeTruthy()
  expect(screen.queryByText(/\d+%/)).toBeNull()
})

it('the best case counts the same ramp, so it never falls below the realistic odds', () => {
  // Three green pips with eight mana creatures: the lands-only best case was below the estimate.
  render(
    <ManaCostRow
      {...props}
      cardName="Archdruid's Charm"
      initialCardData={{ name: "Archdruid's Charm", mana_cost: '{G}{G}{G}', cmc: 3 } as any}
      producers={[{ def: getProducerFromSeed('Llanowar Elves')!, copies: 8 }]}
      landGroups={landPaymentGroups(
        props.physicalLands.filter(Boolean).map((landMetadata) => ({
          name: landMetadata.name,
          quantity: 1,
          isLand: true,
          producedMana: landMetadata.produces,
          landMetadata,
        })) as any
      )}
    />
  )
  const percent = (id: string) => Number(screen.getByTestId(id).textContent!.match(/\d+/)![0])
  expect(percent('best-case')).toBeGreaterThanOrEqual(percent('mana-estimate'))
  expect(screen.getByText(/lands only \d+%/)).toBeTruthy()
})
