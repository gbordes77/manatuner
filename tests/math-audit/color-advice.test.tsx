import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { colorAdvice } from '../../src/components/analyzer/karstenDeltas'
import { QuickVerdict } from '../../src/components/analyzer/QuickVerdict'
import type { AnalysisResult } from '../../src/services/deckAnalyzer'

const spell = (name: string, manaCost: string, cmc: number, quantity: number) => ({
  name,
  manaCost,
  cmc,
  quantity,
  colors: [],
  isLand: false,
  resolved: true,
})
const deck = (
  cards: ReturnType<typeof spell>[],
  sources: Record<string, number>,
  totalLands: number,
  totalCards = 60
) =>
  ({
    cards,
    totalCards,
    totalLands,
    colorDistribution: { W: 0, U: 0, B: 0, R: 0, G: 0, ...sources },
    consistency: 0.74,
  }) as unknown as AnalysisResult

describe('the color sentence of the verdict can always be followed', () => {
  it('advises a color when more sources are possible', () => {
    const advice = colorAdvice(
      deck(
        [spell('Wrath of God', '{2}{W}{W}', 4, 4), spell('Opt', '{U}', 1, 4)],
        { W: 12, U: 14 },
        24
      )
    )
    expect(advice).toMatchObject({ kind: 'add', delta: { color: 'W', actual: 12 } })
  })

  // The former example of the home page: 23 green sources asked from 23 lands, in two colors.
  it('names the card instead of asking for every land', () => {
    const analysis = deck(
      [spell("Archdruid's Charm", '{G}{G}{G}', 3, 2), spell('Seam Rip', '{W}', 1, 8)],
      { G: 18, W: 14 },
      23
    )
    expect(colorAdvice(analysis)).toMatchObject({
      kind: 'outOfReach',
      delta: { color: 'G', pivotCard: "Archdruid's Charm", required: 23, actual: 18 },
    })
    render(<QuickVerdict analysisResult={analysis} manabaseVerdict={null} />)
    expect(screen.getByTestId('priority-source-deficit').textContent).toContain(
      "Archdruid's Charm sets a Karsten target of 23 sources (Green), out of reach with 23 lands. You have 18."
    )
  })

  it('prefers a possible correction to an impossible one', () => {
    const advice = colorAdvice(
      deck(
        [spell('Triple Green', '{G}{G}{G}', 3, 4), spell('White One', '{W}', 1, 8)],
        { G: 10, W: 11 },
        22
      )
    )
    expect(advice).toMatchObject({ kind: 'add', delta: { color: 'W' } })
  })

  // Winner of the Legacy Challenge of 2026-12-22: Atraxa comes back from the graveyard.
  it('states a fact about a color that no land makes', () => {
    const analysis = deck(
      [
        spell('Atraxa, Grand Unifier', '{3}{G}{W}{U}{B}', 7, 4),
        spell('Thoughtseize', '{B}', 1, 4),
        spell('Brainstorm', '{U}', 1, 4),
      ],
      { U: 15, B: 15 },
      19
    )
    expect(colorAdvice(analysis)).toMatchObject({
      kind: 'light',
      cards: ['Atraxa, Grand Unifier'],
      delta: { actual: 0 },
    })
    render(<QuickVerdict analysisResult={analysis} manabaseVerdict={null} />)
    const text = screen.getByTestId('priority-source-deficit').textContent
    expect(text).toContain('no land makes it. Your lands cannot cast Atraxa, Grand Unifier.')
    expect(text).not.toContain('needs the most help')
  })

  it('still warns a player who plays many cards of a color with two lands for it', () => {
    const advice = colorAdvice(
      deck([spell('Shock', '{R}', 1, 8), spell('Llanowar Elves', '{G}', 1, 4)], { R: 2, G: 20 }, 22)
    )
    expect(advice).toMatchObject({ kind: 'add', delta: { color: 'R', actual: 2 } })
  })

  const land = (name: string, producedMana: string[], quantity: number) => ({
    ...spell(name, '', 0, quantity),
    isLand: true,
    producedMana,
  })
  const threeColors = [
    spell('Wrath of God', '{2}{W}{W}', 4, 4),
    spell('Dissolve', '{1}{U}{U}', 3, 4),
    spell('Fatal Push', '{B}', 1, 4),
  ] as never[]

  it('counts the short colors together, and points at the lands that help them all', () => {
    const analysis = deck(
      [
        ...threeColors,
        land('Plains', ['W'], 9),
        land('Island', ['U'], 8),
        land('Watery Grave', ['U', 'B'], 9),
      ] as never[],
      { W: 9, U: 17, B: 9 },
      26
    )
    const advice = colorAdvice(analysis)!
    expect(advice).toMatchObject({ kind: 'together', singleLands: 17, reachable: true })
    if (advice.kind !== 'together') throw new Error('unexpected advice')
    expect(advice.required - advice.actual).toBe(advice.missing)
    render(<QuickVerdict analysisResult={analysis} manabaseVerdict={null} />)
    const text = screen.getAllByTestId('priority-source-deficit').at(-1)!.textContent!
    expect(text).toContain(`${advice.missing} sources short in total (Karsten targets).`)
    expect(text).toContain('17 of your 26 lands make one color at most')
    expect(text).not.toContain('needs the most help')
  })

  it('says when two-color lands could not be enough', () => {
    const analysis = deck(
      [
        ...threeColors,
        land('Plains', ['W'], 1),
        land('Tundra', ['W', 'U'], 7),
        land('Underground Sea', ['U', 'B'], 7),
        land('Scrubland', ['W', 'B'], 7),
      ] as never[],
      { W: 15, U: 14, B: 14 },
      22
    )
    expect(colorAdvice(analysis)).toMatchObject({ kind: 'together', reachable: false })
    render(<QuickVerdict analysisResult={analysis} manabaseVerdict={null} />)
    expect(screen.getAllByTestId('priority-source-deficit').at(-1)!.textContent).toContain(
      'aim for fewer colors or lighter costs.'
    )
  })
})
