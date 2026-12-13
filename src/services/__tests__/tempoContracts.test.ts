import { expect, it } from 'vitest'
import { LAND_SEED } from '../../data/landSeed'
import type { DeckCard } from '../deckAnalyzer'
import { landService } from '../landService'
import { prepareTempo } from '../tempo'
import { contracts } from '../tempoContracts'

const asLand = (name: string, landMetadata = LAND_SEED[name]): DeckCard => ({
  name,
  quantity: 1,
  manaCost: '',
  cmc: 0,
  colors: [],
  resolved: true,
  isLand: true,
  landMetadata,
})
const spell: DeckCard = {
  name: 'Opt',
  quantity: 1,
  manaCost: '{U}',
  cmc: 1,
  colors: ['U'],
  resolved: true,
  isLand: false,
}
function canPay(cards: DeckCard[], payment: string) {
  const result = prepareTempo(cards, payment, cards.length)
  if ('reason' in result) throw Error(result.reason)
  return result.canPay(
    cards.map((_, i) => i),
    1
  )
}

// Integration check of the closed registry with seeds and minimal collection
// responses. Independent small-deck enumeration is in tempoOracle.test.ts.
it('accepts all 141 Oracle contracts and enforces the first activation', async () => {
  let total = 0,
    outsideSeed = 0
  for (const [family, entries] of Object.entries(contracts)) {
    for (const [name, colors] of Object.entries(entries)) {
      total++
      if (!LAND_SEED[name]) outsideSeed++
      const m = await landService.detectLand(name, undefined, {
        notFound: false,
        data: {
          name,
          type_line: 'Land',
          layout: 'normal',
          cmc: 0,
          set: 'test',
          rarity: 'rare',
          colors: [],
          id: name,
          color_identity: [...colors],
          produced_mana: [...colors].sort(),
          oracle_text: family === 'tap' ? 'This land enters tapped.' : '',
        },
      })
      if (family === 'verge') expect(m?.etbBehavior.type).toBe('always_untapped')
      const land = asLand(name, m!)
      for (const c of 'WUBRGC') {
        const ready = !['tap', 'typedTap', 'battle', 'check', 'slow'].includes(family)
        const activation = family === 'verge' ? colors[0] : colors
        expect(canPay([land], '{' + c + '}'), name + ' T1 ' + c).toBe(
          ready && activation.includes(c)
        )
        expect(canPay([land, spell], '{' + c + '}'), name + ' T2 ' + c).toBe(activation.includes(c))
      }
    }
  }
  expect(total).toBe(141)
  expect(outsideSeed).toBe(5)
})
it('allows both faces at play time but never spends a Pathway twice', () => {
  const faces = Object.values(LAND_SEED).filter((m) => m.category === 'pathway')
  expect(faces).toHaveLength(20)
  for (const face of faces) {
    const land = asLand(face.name)
    const a = face.produces[0],
      b = LAND_SEED[face.otherFace!].produces[0]
    expect(canPay([land], '{' + a + '}')).toBe(true)
    expect(canPay([land], '{' + b + '}')).toBe(true)
    expect(canPay([land, spell], '{' + a + '}{' + b + '}')).toBe(false)
  }
})
it('uses a tapped typed land for a Verge condition but does not tap it for mana', () => {
  const cards = [asLand('Gloomlake Verge'), asLand('Undercity Sewers')]
  expect(canPay(cards, '{B}')).toBe(true)
  expect(canPay(cards, '{U}{B}')).toBe(false)
  expect(canPay([cards[0], asLand('Restless Reef')], '{B}')).toBe(false)
})
it('corrects historical Restless timing without admitting unaudited sources', () => {
  const reef = asLand('Restless Reef')
  expect(reef.landMetadata?.etbBehavior.type).toBe('always_tapped')
  expect(
    canPay(
      [asLand(reef.name, { ...reef.landMetadata!, etbBehavior: { type: 'always_untapped' } })],
      '{U}'
    )
  ).toBe(false)
  for (const name of [
    'Exotic Orchard',
    'Reflecting Pool',
    'Command Tower',
    'Polluted Delta',
    'Ancient Tomb',
    'Dimir Aqueduct',
    'Sunken Ruins',
  ]) {
    expect(prepareTempo([asLand(name)], '{1}', 1)).toHaveProperty('reason')
  }
})
