import { Alert, Box, Button, Link, Paper, Typography } from '@mui/material'
import React from 'react'
import { HelpHint } from '../common/HelpHint'
import { decisionSummary } from './decisionSummary'
import { CARD_SERVICE_DOWN } from '../../services/http'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { colorAdvice } from './karstenDeltas'
import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { HEALTH_SCORE_BANDS, healthScoreBand } from '../../utils/healthScore'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { T, useI18n, msg } from '../../i18n'

const COLOR_NAMES: Record<string, string> = {
  W: msg('White'),
  U: msg('Blue'),
  B: msg('Black'),
  R: msg('Red'),
  G: msg('Green'),
  C: msg('Colorless'),
}

interface QuickVerdictProps {
  analysisResult: AnalysisResult
  onReviewManabase?: () => void
  onCompare?: () => void
  onViewCurve?: () => void
  onShare?: () => void
  onRetry?: () => void
  /**
   * Rolled-up Karsten verdict from `summarizeColorDeltas`. Null when the deck
   * is land-only or no spells were detected (in which case we skip the color
   * clause entirely).
   */
  manabaseVerdict:
    | {
        verdict: 'ok' | 'warn' | 'short'
        shortCount: number
        warnCount: number
      }
    | null
    | undefined
}

/**
 * Format detection thresholds.
 *   - Limited: 40-card decks (draft / sealed). `<= 45` leaves headroom for
 *     decks with 2-3 extra spells vs the 40-card baseline.
 *   - EDH / Commander: 99 (library only) or 100 (library + commander in
 *     one list) both count. Anything `>= 99` is treated as 100-card
 *     singleton.
 *   - Constructed: 60-89 cards (Standard, Pioneer, Modern, Legacy).
 */
const LIMITED_MAX_CARDS = 45
const EDH_MIN_CARDS = 99

type FormatFamily = 'limited' | 'edh' | 'constructed'

function detectFormatFamily(totalCards: number): FormatFamily {
  if (totalCards <= LIMITED_MAX_CARDS) return 'limited'
  if (totalCards >= EDH_MIN_CARDS) return 'edh'
  return 'constructed'
}

/** Phones keep every action on one line. The accessible name stays complete. */
const ShortLabel: React.FC<{ full: string; short: string }> = ({ full, short }) => (
  <>
    <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
      {full}
    </Box>
    <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
      {short}
    </Box>
  </>
)

export const QuickVerdict: React.FC<QuickVerdictProps> = ({
  analysisResult,
  manabaseVerdict,
  onReviewManabase,
  onCompare,
  onViewCurve,
  onShare,
  onRetry,
}) => {
  const { t, tn, tm, href } = useI18n()
  const karstenHelp = <HelpHint id="karsten-target" label={t('What is a Karsten target?')} />

  if (hasIncompleteLibrary(analysisResult)) {
    const serviceDown = analysisResult.cards?.some((card) => card.resolution === 'unavailable')
    return (
      <Alert
        id="quick-verdict"
        tabIndex={-1}
        severity="warning"
        action={
          onRetry ? (
            <Button color="inherit" onClick={onRetry}>
              {t('Retry analysis')}
            </Button>
          ) : undefined
        }
        sx={{ mb: 2 }}
      >
        <strong>{t('Health Score unavailable')}</strong>
        {serviceDown && <Typography variant="body2">{t(CARD_SERVICE_DOWN)}</Typography>}
        <Typography variant="body2">
          {t(
            'Some library cards could not be identified. Confirmed quantities: {cards} library cards, including {lands} confirmed lands.',
            { cards: analysisResult.totalCards, lands: analysisResult.totalLands }
          )}
        </Typography>
      </Alert>
    )
  }

  const advice = colorAdvice(analysisResult)
  const deficit = advice?.delta
  const adviceColor = deficit ? t(COLOR_NAMES[deficit.color] ?? deficit.color) : ''
  const percent = Math.round((analysisResult.consistency || 0) * 100)
  const notApplicable = analysisResult.manaAssessmentNotApplicable
  const scored = !notApplicable && !analysisResult.consistencyUnavailable
  const format = analysisResult.cards?.some((card) => card.isCommander && !card.isSideboard)
    ? 'edh'
    : detectFormatFamily(analysisResult.totalCards || 0)
  const commanders = (analysisResult.cards ?? [])
    .filter((card) => card.isCommander && !card.isSideboard)
    .reduce((sum, card) => sum + card.quantity, 0)
  const conflicts = analysisResult.commanderIdentity?.conflicts ?? []
  const { label: band, severity } = healthScoreBand(percent)
  // Two names keep the verdict short. The Castability list below shows every spell.
  const lightCards =
    advice?.kind === 'light'
      ? advice.cards.slice(0, 2).join(', ') + (advice.cards.length > 2 ? '…' : '')
      : ''
  const { measured, unavailable, total } = decisionSummary(analysisResult)
  const recommendations = Array.isArray(analysisResult.recommendations)
    ? analysisResult.recommendations.slice(0, 3)
    : []

  return (
    <Paper
      variant="outlined"
      sx={{
        mb: 1.5,
        p: { xs: 1.5, sm: 2 },
        borderWidth: 2,
        borderColor: scored ? `${severity}.main` : 'divider',
      }}
    >
      <Box
        id="quick-verdict"
        tabIndex={-1}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="quick-verdict"
        // Focus lands here after an analysis for screen readers. It is not a control.
        sx={{ outline: 'none' }}
      >
        <Typography
          id="health-score-label"
          component="h2"
          color="text.primary"
          sx={{
            fontSize: { xs: '1.25rem', sm: '1.5rem' },
            fontWeight: 700,
            lineHeight: 1.25,
            mb: 0.5,
            background: 'none',
            WebkitTextFillColor: 'currentColor',
          }}
        >
          {notApplicable
            ? t('Health Score not applicable')
            : scored
              ? t('Health Score {percent}% · {band}', { percent, band: t(band) })
              : t('Health Score unavailable')}
        </Typography>
        <Typography variant="body1" sx={{ lineHeight: 1.45 }}>
          {notApplicable === 'no-spells'
            ? t('The main deck contains no spells.')
            : notApplicable === 'zero-mana-costs'
              ? t('The modeled spell costs require no mana.')
              : scored
                ? t(
                    'On average, your lands alone pay for a spell on its turn {percent}% of the time.',
                    { percent }
                  )
                : t('No spell payment could be measured. Review individual spell limitations.')}
        </Typography>
        {commanders > 0 && (
          <Typography variant="body2" data-testid="commander-verdict">
            {tn(
              'Commander · {totalCards} library cards · {n} commander',
              'Commander · {totalCards} library cards · {n} commanders',
              commanders,
              { totalCards: analysisResult.totalCards }
            )}
          </Typography>
        )}
        {conflicts.length > 0 && (
          <Typography variant="body2" sx={{ mt: 0.5 }} data-testid="identity-conflicts">
            <strong>
              {t("Outside your commander's colors: {v}", { v: conflicts.join(', ') })}
            </strong>
          </Typography>
        )}
        {deficit && (
          <Typography variant="body1" sx={{ mt: 0.5 }} data-testid="priority-source-deficit">
            <strong>
              {advice?.kind === 'add' &&
                t(
                  '{color} needs the most help: {actual} sources for a Karsten target of {required}.',
                  { color: adviceColor, actual: deficit.actual, required: deficit.required }
                )}
              {advice?.kind === 'together' &&
                (advice.reachable
                  ? t('{colors}: {missing} sources short in total (Karsten targets).', {
                      colors: advice.colors.map((color) => t(COLOR_NAMES[color])).join(', '),
                      missing: advice.missing,
                    })
                  : t(
                      'Your colors ask for {required} sources (Karsten targets). Your {lands} lands give {actual}.',
                      {
                        required: advice.required,
                        lands: analysisResult.totalLands,
                        actual: advice.actual,
                      }
                    ))}
              {advice?.kind === 'outOfReach' &&
                t(
                  '{card} sets a Karsten target of {required} sources ({color}), out of reach with {lands} lands. You have {actual}.',
                  {
                    card: deficit.pivotCard,
                    required: deficit.required,
                    color: adviceColor,
                    lands: analysisResult.totalLands,
                    actual: deficit.actual,
                  }
                )}
              {advice?.kind === 'light' &&
                (deficit.actual === 0
                  ? t('{color}: no land makes it. Your lands cannot cast {cards}.', {
                      color: adviceColor,
                      cards: lightCards,
                    })
                  : tn(
                      '{color}: only {n} land makes it, for {cards}.',
                      '{color}: only {n} lands make it, for {cards}.',
                      deficit.actual,
                      { color: adviceColor, cards: lightCards }
                    ))}
            </strong>
            {advice?.kind !== 'light' && karstenHelp}
            {advice?.kind === 'add' && advice.short && ' ' + t('1 color short.')}
            {advice?.kind === 'together' &&
              ' ' +
                (advice.reachable
                  ? tn(
                      '{n} of your {lands} lands makes one color at most: two-color lands would help.',
                      '{n} of your {lands} lands make one color at most: two-color lands would help.',
                      advice.singleLands,
                      { lands: analysisResult.totalLands }
                    )
                  : t(
                      'Two-color lands alone would not be enough: aim for fewer colors or lighter costs.'
                    ))}
          </Typography>
        )}
        {scored && manabaseVerdict && !deficit && (
          <Typography variant="body1" sx={{ mt: 0.5 }}>
            {t('Every color has enough lands (Karsten target).')} {karstenHelp}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: { xs: 0.5, sm: 1 },
          mt: 1,
          '& .MuiButton-root': { px: { xs: 1.25, sm: 2.5 }, minWidth: 0, whiteSpace: 'nowrap' },
        }}
      >
        {onCompare && (
          <Button
            variant="contained"
            size="small"
            onClick={onCompare}
            aria-label={t('Compare a change')}
          >
            <ShortLabel full={t('Compare a change')} short={t('Compare')} />
          </Button>
        )}
        {deficit && onReviewManabase && (
          <Button
            variant="outlined"
            size="small"
            onClick={onReviewManabase}
            aria-label={t('Review mana sources')}
          >
            <ShortLabel full={t('Review mana sources')} short={t('Sources')} />
          </Button>
        )}
        {onViewCurve && (
          <Button size="small" onClick={onViewCurve} aria-label={t('View mana curve')}>
            <ShortLabel full={t('View mana curve')} short={t('Curve')} />
          </Button>
        )}
        {onShare && (
          <Button
            size="small"
            onClick={onShare}
            title={t('Copy a link containing the full deck, name and tab')}
          >
            {t('Share')}
          </Button>
        )}
      </Box>
      {/* Side by side while closed, so that the spells stay on a phone's first screen. */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: 2,
          mt: 1,
          '& > details[open]': { flexBasis: '100%' },
        }}
      >
        <Box component="details" data-testid="verdict-method">
          <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>
            {t('How this is calculated')}
          </Typography>
          <Box sx={{ '& > *': { mt: 0.75 } }}>
            <Typography variant="body2">
              {t(SCORE_DEFINITIONS.health)} {t(HEALTH_SCORE_BANDS)}.
            </Typography>
            {scored && manabaseVerdict && (
              <Typography variant="body2">
                {deficit?.wasScaled && deficit.wasClamped
                  ? t(
                      'Karsten targets count the lands that make a color, scaled to your deck size and extrapolated beyond the published table.'
                    )
                  : deficit?.wasScaled
                    ? t(
                        'Karsten targets count the lands that make a color, scaled to your deck size.'
                      )
                    : deficit?.wasClamped
                      ? t(
                          'Karsten targets count the lands that make a color and extrapolated beyond the published table.'
                        )
                      : t('Karsten targets count the lands that make a color.')}{' '}
                {t('They answer another question than the Health Score.')}
              </Typography>
            )}
            {analysisResult.colorAccessNotes?.map((note) => (
              <Typography key={note} variant="body2">
                {tm(note)}
              </Typography>
            ))}
            <Typography variant="body2">
              {t(SCORE_DEFINITIONS.hands)} {t(SCORE_DEFINITIONS.limitation)}
            </Typography>
            {format === 'edh' && (
              <Typography variant="body2">
                <T>
                  Commander: the Health Score leaves ramp out, so four-color or ramp-heavy lists
                  score lower than they play. Commanders count only when explicitly marked, and
                  their payment is shown in Castability.{' '}
                  <Link href={href('/guide#commander')} color="inherit">
                    Guide
                  </Link>
                </T>
              </Typography>
            )}
            {format === 'limited' && (
              <Typography variant="body2">
                {t(
                  'Limited: Karsten targets are scaled down from the 60-card tables. Aim for about 17 lands and at most a 10/7 color split.'
                )}
              </Typography>
            )}
            {total > 0 && !notApplicable && (
              <Box data-testid="decision-summary">
                <Typography variant="body2">
                  {t(
                    'Exact calculation available for {n} of {total} spells, offered as a second choice in Compare a change.',
                    { n: measured.length, total }
                  )}
                </Typography>
                {unavailable.map(({ name, turn, reason }) => (
                  <Typography key={name} variant="caption" display="block">
                    {name}
                    {turn && ` · T${turn}`} — {tm(reason)}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        </Box>
        {recommendations.length > 0 && (
          <Box component="details" data-testid="top-recommendations">
            <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>
              {t('Suggestions ({n})', { n: recommendations.length })}
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {recommendations.map((text) => (
                <Typography component="li" variant="body2" key={text} sx={{ mt: 0.5 }}>
                  {tm(text)}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Paper>
  )
}
