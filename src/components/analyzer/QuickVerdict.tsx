import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import { Alert, Box, List, ListItem, ListItemText, Tooltip, Typography } from '@mui/material'
import React from 'react'
import { decisionSummary, displayOdds } from './decisionSummary'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { computeColorDeltas } from './karstenDeltas'
import { Button } from '@mui/material'
import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { healthScoreBand } from '../../utils/healthScore'
import { AnalysisResult } from '../../services/deckAnalyzer'

const HEALTH_SCORE_HELP =
  'Health Score is a heuristic average of turn-two access to each fixed color or hybrid alternative group. It is not a probability of casting spells on curve. Land sequencing, simultaneous pips and ramp are not measured by this score.'

interface QuickVerdictProps {
  analysisResult: AnalysisResult
  onReviewManabase?: () => void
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

export const QuickVerdict: React.FC<QuickVerdictProps> = ({
  analysisResult,
  manabaseVerdict,
  onReviewManabase,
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
  const consistencyPct = Math.round((analysisResult.consistency || 0) * 100)
  const notApplicable = analysisResult.manaAssessmentNotApplicable
  const format = analysisResult.cards?.some((card) => card.isCommander && !card.isSideboard)
    ? 'edh'
    : detectFormatFamily(analysisResult.totalCards || 0)
  const isEDH = format === 'edh'
  const isLimited = format === 'limited'

  const { label: healthBand, severity } = healthScoreBand(consistencyPct)
  const { measured, unavailable, total } = decisionSummary(analysisResult)
  const lowest = measured[0]
  const firstMissing = unavailable[0]

  const colorClause = (() => {
    if (!manabaseVerdict || manabaseVerdict.verdict === 'ok') return null
    if (manabaseVerdict.verdict === 'short') {
      const n = manabaseVerdict.shortCount
      return `${n} color${n > 1 ? 's' : ''} short of Karsten target`
    }
    const n = manabaseVerdict.warnCount
    return `${n} color${n > 1 ? 's' : ''} close to limit`
  })()

  const phrase = (
    <>
      Average turn-two access to required colors. Even excellent access can leave you short of lands
      or multiple symbols of one color. This score measures neither spell payment nor win rate.
      {colorClause && <strong> {colorClause}.</strong>}
    </>
  )

  return (
    <Alert
      id="quick-verdict"
      tabIndex={-1}
      severity={analysisResult.consistencyUnavailable ? 'info' : severity}
      variant="outlined"
      sx={{
        mb: 2,
        borderWidth: 1.5,
        outline: 'none',
        '&:focus-visible': {
          boxShadow: (t) => `0 0 0 3px ${t.palette.primary.main}55`,
        },
        '& .MuiAlert-message': { width: '100%' },
      }}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-testid="quick-verdict"
    >
      <Typography
        variant="caption"
        id="health-score-label"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          fontWeight: 700,
          letterSpacing: 0.4,
          mb: 0.5,
          opacity: 0.9,
        }}
      >
        {notApplicable
          ? 'Health Score not applicable'
          : analysisResult.consistencyUnavailable
            ? 'Health Score unavailable'
            : `Health Score ${consistencyPct}% · ${healthBand}`}
        <Tooltip title={HEALTH_SCORE_HELP}>
          <HelpOutlineIcon
            fontSize="inherit"
            sx={{ fontSize: '1rem', cursor: 'help', opacity: 0.8 }}
            aria-label="What Health Score means"
            aria-describedby="health-score-label"
          />
        </Tooltip>
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.5 }}>
        {notApplicable === 'no-spells'
          ? 'The main deck contains no spells.'
          : notApplicable === 'zero-mana-costs'
            ? 'The modeled spell costs require no mana.'
            : analysisResult.consistencyUnavailable
              ? 'Unrepresented payment symbols prevent a meaningful color access score. Review individual spell limitations.'
              : phrase}
      </Typography>
      {total > 0 && !notApplicable && (
        <Box sx={{ mt: 1, overflowWrap: 'anywhere' }} data-testid="decision-summary">
          <Typography variant="body2" fontWeight={700}>
            {lowest
              ? `Lowest exact mana chance · ${lowest.name} by T${lowest.turn} · ${displayOdds(lowest.percentage)}`
              : `Check ${firstMissing.name}${firstMissing.turn ? ` by T${firstMissing.turn}` : ''} in Castability. Exact result unavailable.`}
          </Typography>
          <Typography variant="caption" display="block">
            Initial calculation · {measured.length}/{total} distinct library spells · lands only, on
            the play, no mulligan, X = 2. Measures mana availability, not drawing the spell.
          </Typography>
          {unavailable.length > 0 && (
            <Box component="details">
              <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>
                {unavailable.length} unavailable · check Mana estimates in Castability
              </Typography>
              {unavailable.map(({ name, turn, reason }) => (
                <Typography key={name} variant="caption" display="block">
                  {name}
                  {turn && ` · T${turn}`} — {reason}
                </Typography>
              ))}
            </Box>
          )}
          {(unavailable.length > 0 || lowest?.percentage < 100) && (
            <Typography variant="body2" sx={{ mt: 0.5 }}>
              Try replacing a flexible spell with a land that pays this cost. Use{' '}
              <strong>Compare a change</strong> to check the trade-off.
            </Typography>
          )}
        </Box>
      )}
      {deficit && (
        <Typography variant="body2" sx={{ mt: 1 }} data-testid="priority-source-deficit">
          Priority: {deficit.color} has {deficit.actual} sources against a Karsten target of{' '}
          {deficit.required} ({-deficit.delta} short)
          {deficit.wasScaled ? ' · scaled to deck size' : ''}
          {deficit.wasClamped ? ' · extrapolated beyond the published table' : ''}. Review candidate
          land swaps in Manabase, then compare a new build.
          {onReviewManabase && (
            <Button size="small" onClick={onReviewManabase}>
              Review mana sources
            </Button>
          )}
        </Typography>
      )}
      <Box component="details" sx={{ mt: 1 }}>
        <Typography component="summary" variant="body2" sx={{ cursor: 'pointer' }}>
          Why the three scores differ
        </Typography>
        {Object.values(SCORE_DEFINITIONS).map((text) => (
          <Typography key={text} variant="caption" display="block">
            {text}
          </Typography>
        ))}
      </Box>
      {analysisResult.colorAccessNotes?.map((note) => (
        <Typography key={note} variant="caption" sx={{ display: 'block', mt: 1 }}>
          {note}
        </Typography>
      ))}
      {Array.isArray(analysisResult.recommendations) &&
        analysisResult.recommendations.length > 0 && (
          <Box component="details" sx={{ mt: 1.25 }} data-testid="top-recommendations">
            <Typography
              component="summary"
              variant="caption"
              sx={{ fontWeight: 700, letterSpacing: 0.3, cursor: 'pointer', mb: 0.25 }}
            >
              Top recommendations
            </Typography>
            <List dense disablePadding>
              {analysisResult.recommendations.slice(0, 3).map((rec, i) => (
                <ListItem key={i} disableGutters sx={{ py: 0.15, alignItems: 'flex-start' }}>
                  <ListItemText
                    primary={`${i + 1}. ${rec}`}
                    primaryTypographyProps={{
                      variant: 'caption',
                      sx: { lineHeight: 1.4 },
                    }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}
      {isEDH && (
        <Typography
          variant="caption"
          sx={{ display: 'block', mt: 0.5, opacity: 0.85, fontStyle: 'italic' }}
        >
          EDH: priority horizon T4–T8 · Karsten color targets scaled to {analysisResult.totalCards}{' '}
          cards · command zone only when explicitly marked; commander payment is shown separately in
          Castability.{' '}
          <a href="/guide#commander" style={{ color: 'inherit' }}>
            Guide
          </a>
          .
        </Typography>
      )}
      {isLimited && (
        <Typography
          variant="caption"
          sx={{ display: 'block', mt: 0.5, opacity: 0.85, fontStyle: 'italic' }}
        >
          Note: in Limited (40-card), Karsten targets are scaled down from the 60-card tables (N/60)
          — a 2-pip spell still eats most of a draft fixing pool. Aim for ~17 lands and at most a
          10/7 colour split.
        </Typography>
      )}
    </Alert>
  )
}
