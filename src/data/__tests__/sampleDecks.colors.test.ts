import { describe, expect, it } from 'vitest'
import { parsePhysicalCost } from '../../services/castability/parsePhysicalCost'
import { landService } from '../../services/landService'
import { SAMPLE_DECKS } from '../sampleDecks'
// Printed front-face costs read from Scryfall on 2026-12-22, null for lands.
// Add the new card here whenever a sample changes.
import costs from './sampleDeckCosts.json'

const COLORS = 'WUBRGC'
/** Fewer sources than this share of the library is a stray splash, not a played color. */
const MINIMUM_SHARE = 0.1
const printed = costs as Record<string, string | null>

function readList(list: string) {
  return list
    .split('\n')
    .filter((line) => line.trim() && !line.includes('*CMDR*'))
    .map((line) => {
      const [, quantity, name] = line.trim().match(/^(\d+) (.+?)(?: \([A-Z0-9]+\).*)?$/)!
      return { quantity: Number(quantity), name }
    })
}

/** Spells asking for a color that the listed lands barely produce. Not a castability estimate. */
function offColorSpells(list: string) {
  const cards = readList(list)
  const size = cards.reduce((n, card) => n + card.quantity, 0)
  const sources = (mask: number) =>
    cards.reduce((n, { name, quantity }) => {
      const land = printed[name] === null ? landService.getLandSync(name) : undefined
      if (!land) return n
      const pays =
        (land.producesAny && (mask & 31) !== 0) ||
        land.produces.some((color) => mask & (1 << COLORS.indexOf(color)))
      return pays ? n + quantity : n
    }, 0)

  return cards
    .filter(({ name }) => {
      const cost = parsePhysicalCost(printed[name] ?? '')
      const masks = [
        ...Object.keys(cost.pips).map((color) => 1 << COLORS.indexOf(color)),
        ...(cost.hybrid ?? []),
      ]
      return masks.some((mask) => sources(mask) < size * MINIMUM_SHARE)
    })
    .map(({ name }) => name)
}

describe('SAMPLE_DECKS colors', () => {
  it.each(Object.keys(SAMPLE_DECKS))('%s: every card has reference data', (key) => {
    const missing = readList(SAMPLE_DECKS[key].list).filter(({ name }) => !(name in printed))
    expect(missing).toEqual([])
  })

  it.each(Object.keys(SAMPLE_DECKS))('%s: no spell is off-color', (key) => {
    expect(offColorSpells(SAMPLE_DECKS[key].list)).toEqual([])
  })

  it('detects a color with no source and a color with two stray sources', () => {
    const aggro = SAMPLE_DECKS.aggro.list.replace('Lightning Strike', 'Path to Exile')
    expect(offColorSpells(aggro)).toEqual(['Path to Exile'])
    const control = SAMPLE_DECKS.control.list.replace('Consult the Star Charts', 'Damnation')
    expect(offColorSpells(control)).toEqual(['Damnation'])
  })
})
