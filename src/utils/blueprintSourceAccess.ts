import { hypergeom } from '../services/castability/hypergeom'
import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import type { AnalysisResult } from '../services/deckAnalyzer'
import { MANA_COLORS, type ManaColor } from '../types'
import { hasIncompleteLibrary } from './manaAssessment'
import { msg } from '../i18n/message'

export const BLUEPRINT_SOURCE_ACCESS_MODEL = msg(
  'Chance to see at least one land producing a listed color by that turn, on the play without mulligans. T1–T4 see 7–10 cards. Hybrid rows count either color once per land. Other mana costs, land timing and simultaneous payment are outside this calculation.'
)

export interface BlueprintSourceRow {
  colors: ManaColor[]
  status: 'required' | 'either-color' | 'alternative-only' | 'not-required'
  sources: number
  probabilities: [number, number, number, number] | null
}

export const SOURCE_ROW_LABEL: Record<BlueprintSourceRow['status'], string> = {
  required: msg('Required'),
  'either-color': msg('Either color'),
  'alternative-only': msg('Alternative only'),
  'not-required': msg('Not required'),
}

export function getBlueprintSourceAccess(result: AnalysisResult) {
  if (hasIncompleteLibrary(result)) return null
  const library = result.cards.filter((card) => !card.isCommander && !card.isSideboard)
  const lands = library.filter((card) => card.isLand)
  const fixed = new Set<ManaColor>()
  const alternatives = new Set<number>()
  let unsupportedPayments = false
  for (const card of library) {
    if (card.isLand) continue
    const cost = parsePhysicalCost(card.manaCost ?? '')
    unsupportedPayments ||= Boolean(cost.unsupportedSymbols)
    for (const color of MANA_COLORS) {
      if (cost.pips[color]) fixed.add(color)
    }
    cost.hybrid?.forEach((mask) => alternatives.add(mask))
  }
  const colorsInMask = (mask: number) => MANA_COLORS.filter((_, i) => (mask & (1 << i)) !== 0)
  const hybridColors = new Set([...alternatives].flatMap(colorsInMask))
  const countSources = (colors: ManaColor[]) =>
    lands.reduce(
      (sum, land) =>
        land.producedMana?.some((color) => colors.includes(color)) ? sum + land.quantity : sum,
      0
    )
  const row = (
    colors: ManaColor[],
    status: BlueprintSourceRow['status'],
    sources: number
  ): BlueprintSourceRow => {
    const probability = (seen: number) =>
      hypergeom.atLeast(result.totalCards, sources, Math.min(seen, result.totalCards), 1)
    return {
      colors,
      status,
      sources,
      probabilities:
        status === 'required' || status === 'either-color'
          ? [probability(7), probability(8), probability(9), probability(10)]
          : null,
    }
  }
  const rows = MANA_COLORS.flatMap((color) => {
    const sources = countSources([color])
    const status = fixed.has(color)
      ? 'required'
      : hybridColors.has(color)
        ? 'alternative-only'
        : 'not-required'
    return sources || status !== 'not-required' ? [row([color], status, sources)] : []
  })
  for (const mask of [...alternatives].sort((a, b) => a - b)) {
    const colors = colorsInMask(mask)
    rows.push(row(colors, 'either-color', countSources(colors)))
  }
  return { rows, unsupportedPayments }
}
