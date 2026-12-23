import { Alert, Box, Button, Link, Paper, Typography } from '@mui/material'
import React from 'react'
import { HelpHint } from '../common/HelpHint'
import { decisionSummary } from './decisionSummary'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { computeColorDeltas } from './karstenDeltas'
import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { HEALTH_SCORE_BANDS, healthScoreBand } from '../../utils/healthScore'
import { AnalysisResult } from '../../services/deckAnalyzer'

const COLOR_NAMES: Record<string, string> = {
  W: 'White',
  U: 'Blue',
  B: 'Black',
  R: 'Red',
  G: 'Green',
  C: 'Colorless',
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

const karstenHelp = <HelpHint id="karsten-target" label="What is a Karsten target?" />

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
  if (hasIncompleteLibrary(analysisResult)) {
    return (
      <Alert
        id="quick-verdict"
        tabIndex={-1}
        severity="warning"
        action={
          onRetry ? (
            <Button color="inherit" onClick={onRetry}>
              Retry analysis
            </Button>
          ) : undefined
        }
        sx={{ mb: 2 }}
      >
        <strong>Health Score unavailable</strong>
        <Typography variant="body2">
          Some library cards could not be identified. Confirmed quantities:{' '}
          {analysisResult.totalCards} library cards, including {analysisResult.totalLands} confirmed
          lands.
        </Typography>
      </Alert>
    )
  }

  const deficit = computeColorDeltas(analysisResult)
    .filter((d) => d.delta < 0)
    .sort((a, b) => a.delta - b.delta)[0]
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
  const { measured, unavailable, total } = decisionSummary(analysisResult)
  const shortColors = manabaseVerdict?.verdict === 'short' ? manabaseVerdict.shortCount : 0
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
            ? 'Health Score not applicable'
            : scored
              ? `Health Score ${percent}% · ${band}`
              : 'Health Score unavailable'}
        </Typography>
        <Typography variant="body1" sx={{ lineHeight: 1.45 }}>
          {notApplicable === 'no-spells'
            ? 'The main deck contains no spells.'
            : notApplicable === 'zero-mana-costs'
              ? 'The modeled spell costs require no mana.'
              : scored
                ? `On average, your lands alone pay for a spell on its turn ${percent}% of the time.`
                : 'No spell payment could be measured. Review individual spell limitations.'}
        </Typography>
        {commanders > 0 && (
          <Typography variant="body2" data-testid="commander-verdict">
            {`Commander · ${analysisResult.totalCards} library cards · ${commanders} commander${commanders === 1 ? '' : 's'}`}
          </Typography>
        )}
        {conflicts.length > 0 && (
          <Typography variant="body2" sx={{ mt: 0.5 }} data-testid="identity-conflicts">
            <strong>{`Outside your commander's colors: ${conflicts.join(', ')}`}</strong>
          </Typography>
        )}
        {deficit && (
          <Typography variant="body1" sx={{ mt: 0.5 }} data-testid="priority-source-deficit">
            <strong>
              {COLOR_NAMES[deficit.color] ?? deficit.color} needs the most help: {deficit.actual}{' '}
              sources for a Karsten target of {deficit.required}.
            </strong>
            {karstenHelp}
            {shortColors > 1 && ` ${shortColors} colors short in total.`}
            {shortColors === 1 && ' 1 color short.'}
          </Typography>
        )}
        {scored && manabaseVerdict && !deficit && (
          <Typography variant="body1" sx={{ mt: 0.5 }}>
            Every color has enough lands (Karsten target).
            {karstenHelp}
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
            aria-label="Compare a change"
          >
            <ShortLabel full="Compare a change" short="Compare" />
          </Button>
        )}
        {deficit && onReviewManabase && (
          <Button
            variant="outlined"
            size="small"
            onClick={onReviewManabase}
            aria-label="Review mana sources"
          >
            <ShortLabel full="Review mana sources" short="Sources" />
          </Button>
        )}
        {onViewCurve && (
          <Button size="small" onClick={onViewCurve} aria-label="View mana curve">
            <ShortLabel full="View mana curve" short="Curve" />
          </Button>
        )}
        {onShare && (
          <Button
            size="small"
            onClick={onShare}
            title="Copy a link containing the full deck, name and tab"
          >
            Share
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
            How this is calculated
          </Typography>
          <Box sx={{ '& > *': { mt: 0.75 } }}>
            <Typography variant="body2">
              {SCORE_DEFINITIONS.health} {HEALTH_SCORE_BANDS}.
            </Typography>
            {scored && manabaseVerdict && (
              <Typography variant="body2">
                Karsten targets count the lands that make a color
                {deficit?.wasScaled ? ', scaled to your deck size' : ''}
                {deficit?.wasClamped ? ' and extrapolated beyond the published table' : ''}. They
                answer another question than the Health Score.
              </Typography>
            )}
            {analysisResult.colorAccessNotes?.map((note) => (
              <Typography key={note} variant="body2">
                {note}
              </Typography>
            ))}
            <Typography variant="body2">
              {SCORE_DEFINITIONS.hands} {SCORE_DEFINITIONS.limitation}
            </Typography>
            {format === 'edh' && (
              <Typography variant="body2">
                Commander: the Health Score leaves ramp out, so four-color or ramp-heavy lists score
                lower than they play. Commanders count only when explicitly marked, and their
                payment is shown in Castability.{' '}
                <Link href="/guide#commander" color="inherit">
                  Guide
                </Link>
              </Typography>
            )}
            {format === 'limited' && (
              <Typography variant="body2">
                Limited: Karsten targets are scaled down from the 60-card tables. Aim for about 17
                lands and at most a 10/7 color split.
              </Typography>
            )}
            {total > 0 && !notApplicable && (
              <Box data-testid="decision-summary">
                <Typography variant="body2">
                  Exact calculation available for {measured.length} of {total} spells, offered as a
                  second choice in Compare a change.
                </Typography>
                {unavailable.map(({ name, turn, reason }) => (
                  <Typography key={name} variant="caption" display="block">
                    {name}
                    {turn && ` · T${turn}`} — {reason}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        </Box>
        {recommendations.length > 0 && (
          <Box component="details" data-testid="top-recommendations">
            <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>
              Suggestions ({recommendations.length})
            </Typography>
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {recommendations.map((text) => (
                <Typography component="li" variant="body2" key={text} sx={{ mt: 0.5 }}>
                  {text}
                </Typography>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Paper>
  )
}
