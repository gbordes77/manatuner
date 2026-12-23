import type { AnalysisResult } from '../services/deckAnalyzer'
import { hasIncompleteLibrary, hasVerifiedZeroPayment } from './manaAssessment'
import {
  BLUEPRINT_SOURCE_ACCESS_MODEL,
  getBlueprintSourceAccess,
  SOURCE_ROW_LABEL,
} from './blueprintSourceAccess'
import { COMPARISON_MODEL } from './comparison'
import { SCORE_DEFINITIONS } from '../data/scoreDefinitions'
import { version } from '../../package.json'
import { ENGLISH, type Translator } from '../i18n/core'

/** Zone names stay English: the parser and the saved recipes read them back. */
export function analysisDeckText(result: AnalysisResult): string {
  return (['main', 'commander', 'sideboard'] as const)
    .map((zone) => {
      const cards = result.cards.filter(
        (c) => (c.isSideboard ? 'sideboard' : c.isCommander ? 'commander' : 'main') === zone
      )
      return cards.length
        ? `${zone === 'main' ? 'Deck' : zone === 'commander' ? 'Commander' : 'Sideboard'}\n${cards.map((c) => `${c.quantity} ${c.name}`).join('\n')}`
        : ''
    })
    .filter(Boolean)
    .join('\n\n')
}

export function analysisContextText(
  result: AnalysisResult,
  name?: string,
  i18n: Translator = ENGLISH
): string {
  const { t, tm } = i18n
  const count = (zone: 'commander' | 'sideboard') =>
    result.cards
      .filter((c) => (zone === 'sideboard' ? c.isSideboard : c.isCommander && !c.isSideboard))
      .reduce((n, c) => n + c.quantity, 0)
  const incomplete = hasIncompleteLibrary(result)
  return [
    t('ManaTuner analysis context'),
    t('Original deck snapshot · no post-board swaps.'),
    name ? t('Deck: {name}', { name }) : '',
    t(
      incomplete
        ? 'Library: {cards} cards; {lands} confirmed lands. Commander: {commanders}; sideboard: {side}.'
        : 'Library: {cards} cards; {lands} lands. Commander: {commanders}; sideboard: {side}.',
      {
        cards: result.totalCards,
        lands: result.totalLands,
        commanders: count('commander'),
        side: count('sideboard'),
      }
    ),
    ...(incomplete
      ? [
          t(
            'Library card metadata is incomplete. Land and spell counts include confirmed cards only.'
          ),
        ]
      : []),
    ...(result.inputWarnings ?? []).map(tm),
    t(
      'Question: potential to cast a listed spell by its mana-value turn, excluding the chance of drawing that spell.'
    ),
    t('Model: {model}; report engine {version}.', {
      model: result.spellAnalysisModel || t('Unavailable'),
      version,
    }) +
      ' ' +
      (result.spellAnalysisModel === 'physical-v1'
        ? t(COMPARISON_MODEL)
        : t(
            'Saved comparison contract unavailable. Reanalyze this deck under the current snapshot model.'
          )),
    t(
      'Limits: supported payment mechanics only; unavailable results are not zero. These results do not measure win rate or overall deck quality.'
    ),
    t(
      'Share links contain deck, name and tab only. Interactive model settings are not transported. This text provides context, not a complete interactive scenario.'
    ),
  ]
    .filter(Boolean)
    .join('\n')
}

export function analysisTextReport(
  result: AnalysisResult,
  name: string,
  i18n: Translator = ENGLISH
): string {
  const { t, tn, tm, num } = i18n
  const incomplete = hasIncompleteLibrary(result)
  const notApplicable = incomplete ? undefined : result.manaAssessmentNotApplicable
  const scoreStatus = notApplicable ? t('Not applicable') : t('Unavailable')
  const averageManaValue = incomplete
    ? t('Unavailable')
    : notApplicable === 'no-spells'
      ? t('Not applicable')
      : num(result.averageCMC, 2)
  const percent = (n: number | undefined) =>
    typeof n === 'number' && Number.isFinite(n) ? i18n.pct(n, 2) : t('Unavailable')
  const pct = (n: number | undefined) =>
    typeof n === 'number' ? percent(n * 100) : t('Unavailable')
  const lines = [
    analysisContextText(result, name, i18n),
    '',
    t('HEALTH SCORE'),
    ...Object.values(SCORE_DEFINITIONS).map((text) => t(text)),
    t('Health: {v}', {
      v: incomplete || result.consistencyUnavailable ? scoreStatus : pct(result.consistency),
    }),
    t('Average mana value: {averageManaValue}; land ratio: {v}', {
      averageManaValue,
      v: pct(incomplete ? undefined : result.landRatio),
    }),
    '',
    t('OPENING HAND ANALYSIS — classification heuristic, not a keep recommendation'),
    t('Perfect (2–4 lands + early play): {v}', {
      v: percent(incomplete ? undefined : result.mulliganAnalysis.perfectHand),
    }),
    t('Good (2–4 lands): {v}', {
      v: percent(incomplete ? undefined : result.mulliganAnalysis.goodHand),
    }),
    t('Borderline (1 or 5 lands): {v}', {
      v: percent(incomplete ? undefined : result.mulliganAnalysis.averageHand),
    }),
    t('Poor (0 or 6 lands): {v}', {
      v: percent(incomplete ? undefined : result.mulliganAnalysis.poorHand),
    }),
    t('Terrible (7 lands, or 0 lands without an early play): {v}', {
      v: percent(incomplete ? undefined : result.mulliganAnalysis.terribleHand),
    }),
    t('These categories overlap; they do not sum to 100%. Seven-card starting hand, no mulligans.'),
    '',
    t('COLOR SOURCE PROBABILITIES'),
    t(BLUEPRINT_SOURCE_ACCESS_MODEL),
  ]
  const access = getBlueprintSourceAccess(result)
  if (!access) lines.push(t('Unavailable — incomplete library card metadata'))
  else {
    if (access.unsupportedPayments) lines.push(t('Some payments use symbols outside this matrix.'))
    if (!access.rows.length) lines.push(t('No color source rows.'))
    for (const row of access.rows) {
      const turns = [0, 1, 2, 3].map(
        (i) => `T${i + 1} ${row.probabilities ? pct(row.probabilities[i]) : '—'}`
      )
      lines.push(
        tn(
          '{colors} ({status}, {n} source): {turns}',
          '{colors} ({status}, {n} sources): {turns}',
          row.sources,
          {
            colors: row.colors.join('/'),
            status: t(SOURCE_ROW_LABEL[row.status]),
            turns: turns.join(i18n.lang === 'fr' ? ' ; ' : '; '),
          }
        )
      )
    }
  }
  lines.push('', t('SAVED SPELL POTENTIAL — percentage, under the model above'))
  for (const card of result.cards.filter((c) => !c.isLand && !c.isCommander && !c.isSideboard)) {
    const n =
      result.spellAnalysisModel === 'physical-v1' && (!incomplete || hasVerifiedZeroPayment(card))
        ? result.spellAnalysis?.[card.name]?.percentage
        : undefined
    lines.push(
      t('{label}: {value}', {
        label: card.name,
        value:
          typeof n === 'number' && Number.isFinite(n)
            ? i18n.pct(n, 2)
            : t('Unavailable') +
              ' — ' +
              (tm(result.unsupportedSpellAnalysis?.[card.name]) || t('No saved result')),
      })
    )
  }
  lines.push(
    '',
    t('SUGGESTIONS — heuristics only, not mathematical certainties'),
    ...(incomplete
      ? [t('Unavailable until all library cards are identified.')]
      : result.recommendations.map(tm))
  )
  lines.push('', t('DECK BY ZONE'), analysisDeckText(result))
  return lines.join('\n')
}

/** Text cells only: retain numeric fields and ordinary card names unchanged. */
export function csvText(value: unknown): string {
  const raw = String(value ?? '')
  const text = /^[\s]*[=+\-@]/.test(raw) ? `'${raw}` : raw
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Keep metadata a single physical comment line, with its value in a real CSV cell. */
export function csvDeckComment(name: string, label = '# Deck:'): string {
  const singleLine = name.replace(/\r/g, '\\r').replace(/\n/g, '\\n')
  return `${label},${csvText(singleLine)}`
}
