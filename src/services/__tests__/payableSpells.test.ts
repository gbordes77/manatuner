import { describe, expect, it } from 'vitest'
import { exactTail } from '../../../tests/math-audit/oracle'
import { healthScoreBand } from '../../utils/healthScore'
import type { DeckCard } from '../deckAnalyzer'
import { landService } from '../landService'
import { payableSpells } from '../payableSpells'

const land = (name: string, quantity: number) => {
  const landMetadata = landService.getLandSync(name)!
  return { name, quantity, isLand: true, producedMana: landMetadata.produces, landMetadata }
}
const spell = (manaCost: string, quantity: number, extra = {}) => ({
  name: manaCost,
  quantity,
  isLand: false,
  manaCost,
  ...extra,
})
const measure = (...cards: object[]) => payableSpells(cards as DeckCard[])

describe('payableSpells', () => {
  it('weights each spell by its copies and lists the costliest first', () => {
    const result = measure(land('Mountain', 24), spell('{R}', 27), spell('{2}{R}', 9))
    const one = exactTail(60, 24, 7, 1)
    const three = exactTail(60, 24, 9, 3)
    expect(result.average).toBeCloseTo((27 * one + 9 * three) / 36, 12)
    expect(result).toMatchObject({ counted: 36, skipped: 0 })
    expect(result.spells.map(({ name, turn }) => [name, turn])).toEqual([
      ['{2}{R}', 3],
      ['{R}', 1],
    ])
  })

  it('puts four copies of a shaky spell before a single late one', () => {
    const { spells } = measure(
      land('Mountain', 24),
      spell('{6}{R}', 1),
      spell('{3}{R}', 4),
      spell('{R}', 31)
    )
    expect(spells[0].manaCost).toBe('{3}{R}')
    expect(spells[0].probability).toBeGreaterThan(spells.find((s) => s.turn === 7)!.probability)
  })

  it('no longer calls a twelve-land deck excellent', () => {
    // Same curve as the deck that scored 85% before 2026-12-23.
    const { average } = measure(
      land('Mountain', 12),
      spell('{R}', 24),
      spell('{1}{R}', 12),
      spell('{R}{R}', 4),
      spell('{2}{R}', 8)
    )
    expect(healthScoreBand(average! * 100).label).toBe('Fragile')
  })

  it('requires every color at once', () => {
    const { average } = measure(land('Plains', 12), land('Island', 12), spell('{W}{U}', 36))
    // Inclusion-exclusion over eight cards, independent of the engine.
    const without = exactTail(60, 48, 8, 8)
    const neither = exactTail(60, 36, 8, 8)
    expect(average).toBeCloseTo(1 - 2 * without + neither, 12)
  })

  it('leaves out free and unsupported payments instead of guessing them', () => {
    const base = measure(land('Mountain', 24), spell('{R}', 30))
    const mixed = measure(
      land('Mountain', 24),
      spell('{R}', 30),
      spell('{0}', 4),
      spell('{1}{G/P}', 2)
    )
    expect(mixed).toMatchObject({ counted: 30, skipped: 2 })
    expect(mixed.average).toBeCloseTo(exactTail(60, 24, 7, 1), 12)
    expect(base.average).toBeCloseTo(exactTail(54, 24, 7, 1), 12)
    expect(measure(land('Mountain', 24), spell('{G/P}', 36)).average).toBeNull()
  })

  it('opens Cavern of Souls to creatures only', () => {
    const cavern = land('Cavern of Souls', 24)
    expect(measure(cavern, spell('{U}', 36)).average).toBe(0)
    expect(measure(cavern, spell('{U}', 36, { isCreature: true })).average).toBeCloseTo(
      exactTail(60, 24, 7, 1),
      12
    )
  })
})
