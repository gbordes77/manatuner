import type { CompareControls } from '../../utils/compareControls'
import { DecisionPanel } from './DecisionPanel'
import React from 'react'
import { Alert, Box, Button, Chip, Paper, Typography } from '@mui/material'
import CompareIcon from '@mui/icons-material/CompareArrows'
import type { AnalysisRecord } from '../../lib/privacy'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { deckColors } from '../../utils/deckColors'
import { hasCurrentHealth, healthScoreBand, OLDER_HEALTH } from '../../utils/healthScore'
import {
  getManaAssessmentNotApplicable,
  hasIncompleteLibrary,
  type ManaAssessmentNotApplicable,
} from '../../utils/manaAssessment'
import {
  formatComparisonDelta,
  comparisonBlockReason,
  sameHealthQuestion,
} from '../../utils/comparison'
import { useI18n } from '../../i18n'
import { deckNameText } from '../../utils/deckNameText'

// ─── Delta Display Helper ───────────────────────────────────────────────────

const DeltaChip: React.FC<{ value: number; suffix?: string }> = ({ value, suffix = '' }) => {
  const i18n = useI18n()
  if (value === 0) return <Chip label="=" size="small" variant="outlined" />
  const positive = value > 0
  return (
    <Chip
      label={formatComparisonDelta(value, suffix, i18n)}
      size="small"
      sx={{
        fontWeight: 'bold',
        bgcolor: positive ? '#e8f5e9' : '#ffebee',
        color: positive ? '#2e7d32' : '#c62828',
      }}
    />
  )
}

// ─── Health Badge ───────────────────────────────────────────────────────────

const HealthBadge: React.FC<{
  consistency: number
  unavailable?: boolean
  outdated?: boolean
  notApplicable?: ManaAssessmentNotApplicable
  size?: 'small' | 'large'
}> = ({ consistency, unavailable, outdated, notApplicable, size = 'large' }) => {
  const { t, pct } = useI18n()
  if (notApplicable)
    return <Typography color="text.secondary">{t('Health Score not applicable')}</Typography>
  if (unavailable)
    return <Typography color="text.secondary">{t('Health Score unavailable')}</Typography>
  if (outdated) return <Typography color="text.secondary">{t(OLDER_HEALTH)}</Typography>
  const percent = Math.round(consistency * 100)
  const { label, severity } = healthScoreBand(percent)
  const color = severity === 'info' ? 'primary' : severity

  return (
    <Box sx={{ textAlign: 'center' }}>
      <Typography
        variant={size === 'large' ? 'h4' : 'h5'}
        fontWeight="bold"
        color={`${color}.main`}
      >
        {pct(percent)}
      </Typography>
      <Chip
        label={t(label)}
        color={color as 'success' | 'primary' | 'warning' | 'error'}
        size="small"
      />
    </Box>
  )
}

// ─── Compare View ───────────────────────────────────────────────────────────

export const CompareView: React.FC<{
  a: AnalysisRecord
  b: AnalysisRecord
  controls?: CompareControls
  onLoad?: (record: AnalysisRecord) => void
}> = ({ a, b, onLoad, controls }) => {
  const i18n = useI18n()
  const { t, href, pct, num, tm } = i18n

  const getStats = (record: AnalysisRecord) => ({
    name: record.deckName ? deckNameText(record.deckName, i18n) : t('Unnamed Deck'),
    incomplete: hasIncompleteLibrary(record.analysis),
    unavailable:
      Boolean(record.analysis?.consistencyUnavailable) || hasIncompleteLibrary(record.analysis),
    outdated: !hasCurrentHealth(record.analysis),
    notApplicable: getManaAssessmentNotApplicable(record.analysis),
    consistency: record.consistency ?? record.analysis?.consistency ?? 0,
    totalCards: record.analysis?.totalCards || 0,
    totalLands: record.analysis?.totalLands || 0,
    avgCMC: record.analysis?.averageCMC ?? 0,
    landRatio: record.analysis?.landRatio || 0,
    colors: deckColors(record.analysis),
    probabilities: record.analysis?.probabilities || null,
    cards: record.analysis?.cards || [],
  })

  const blocked = comparisonBlockReason(a, b)
  const healthComparable = sameHealthQuestion(a, b)
  const sa = getStats(a)
  const sb = getStats(b)

  const StatRow: React.FC<{
    label: string
    va: string
    vb: string
    delta?: number
    suffix?: string
    independent?: boolean
  }> = ({ label, va, vb, delta, suffix = '', independent = false }) => (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        py: 1.5,
        px: 2,
        '&:nth-of-type(odd)': { bgcolor: 'action.hover' },
        borderRadius: 1,
      }}
    >
      <Typography variant="body2" sx={{ flex: 1, fontWeight: 500 }}>
        {label}
      </Typography>
      <Typography variant="body2" sx={{ width: { xs: 54, sm: 80 }, textAlign: 'center' }}>
        {va}
      </Typography>
      <Box sx={{ width: { xs: 68, sm: 100 }, textAlign: 'center' }}>
        {(!blocked || independent) && delta !== undefined ? (
          <DeltaChip value={delta} suffix={suffix} />
        ) : null}
      </Box>
      <Typography variant="body2" sx={{ width: { xs: 54, sm: 80 }, textAlign: 'center' }}>
        {vb}
      </Typography>
    </Box>
  )

  const consistencyDelta = (sb.consistency - sa.consistency) * 100
  const scoreAvailable =
    !sa.unavailable && !sb.unavailable && !sa.notApplicable && !sb.notApplicable
  const scoreValue = (stats: typeof sa) =>
    stats.notApplicable
      ? t('Not applicable')
      : stats.unavailable
        ? t('Unavailable')
        : stats.outdated
          ? t('Older score')
          : pct(stats.consistency * 100, 1)
  const averageValue = (stats: typeof sa) =>
    stats.incomplete
      ? t('Unavailable')
      : stats.notApplicable === 'no-spells'
        ? t('Not applicable')
        : num(stats.avgCMC, 2)

  return (
    <Box
      role="region"
      aria-label={t('Saved build comparison')}
      tabIndex={0}
      sx={{ overflowX: 'auto', overflowWrap: 'anywhere' }}
    >
      {[sa, sb].every(
        (s) =>
          s.cards.length > 0 &&
          s.cards.every(
            (c: { quantity: number }) => Number.isSafeInteger(c.quantity) && c.quantity > 0
          )
      ) ? (
        <DecisionPanel a={a} b={b} controls={controls} />
      ) : (
        <Alert severity="info">
          {t(
            'Reanalyze both decks to compare individual payments. Saved summaries remain available below.'
          )}
        </Alert>
      )}
      <Box sx={{ minWidth: 0 }}>
        {blocked && (
          <Alert severity="warning">
            {tm(blocked)} {t('Exact and score deltas are hidden.')}
          </Alert>
        )}
        {/* Header */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 3,
            p: 2,
            bgcolor: 'action.hover',
            borderRadius: 2,
          }}
        >
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography variant="h6" fontWeight="bold">
              {sa.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('Version A')}
            </Typography>
          </Box>
          <CompareIcon sx={{ mx: 2, color: 'text.secondary' }} />
          <Box sx={{ flex: 1, textAlign: 'center' }}>
            <Typography variant="h6" fontWeight="bold">
              {sb.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('Version B')}
            </Typography>
          </Box>
        </Box>

        {!healthComparable && !sa.incomplete && !sb.incomplete && (
          <Alert severity="info">
            {sa.outdated || sb.outdated
              ? t(
                  'A saved Health Score uses the older method. Analyze both lists again to compare it.'
                )
              : t(
                  'The two lists have different spell costs, so the Health Score delta is hidden. It would mix the effect of the lands with a different curve.'
                )}
          </Alert>
        )}
        {/* Health Score comparison */}
        <Paper sx={{ p: 3, mb: 3, textAlign: 'center' }}>
          <Typography variant="caption">{t(SCORE_DEFINITIONS.health)}</Typography>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            {t('Health Score')}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <HealthBadge
              consistency={sa.consistency}
              unavailable={sa.unavailable}
              outdated={sa.outdated}
              notApplicable={sa.notApplicable}
            />
            <Box>
              {!blocked && healthComparable && scoreAvailable && (
                <DeltaChip value={consistencyDelta} suffix={' ' + t('points')} />
              )}
            </Box>
            <HealthBadge
              consistency={sb.consistency}
              unavailable={sb.unavailable}
              outdated={sb.outdated}
              notApplicable={sb.notApplicable}
            />
          </Box>
        </Paper>

        {/* Stats comparison */}
        <Paper sx={{ mb: 3, overflow: 'hidden' }}>
          <Box sx={{ display: 'flex', py: 1.5, px: 2, bgcolor: 'primary.main', color: 'white' }}>
            <Typography variant="subtitle2" sx={{ flex: 1 }}>
              {t('Metric')}
            </Typography>
            <Typography variant="subtitle2" sx={{ width: { xs: 54, sm: 80 }, textAlign: 'center' }}>
              A
            </Typography>
            <Typography
              variant="subtitle2"
              sx={{ width: { xs: 68, sm: 100 }, textAlign: 'center' }}
            >
              {t('Delta')}
            </Typography>
            <Typography variant="subtitle2" sx={{ width: { xs: 54, sm: 80 }, textAlign: 'center' }}>
              B
            </Typography>
          </Box>
          <StatRow
            label={t('Total Cards')}
            va={String(sa.totalCards)}
            vb={String(sb.totalCards)}
            delta={sb.totalCards - sa.totalCards}
            independent
          />
          <StatRow
            label={t('Total Lands')}
            va={sa.incomplete ? t('{n} confirmed', { n: sa.totalLands }) : String(sa.totalLands)}
            vb={sb.incomplete ? t('{n} confirmed', { n: sb.totalLands }) : String(sb.totalLands)}
            delta={sb.totalLands - sa.totalLands}
          />
          <StatRow
            label={t('Land Ratio')}
            va={sa.incomplete ? t('Unavailable') : pct(sa.landRatio * 100, 1)}
            vb={sb.incomplete ? t('Unavailable') : pct(sb.landRatio * 100, 1)}
            delta={(sb.landRatio - sa.landRatio) * 100}
            suffix={' ' + t('points')}
          />
          <StatRow
            label={t('Avg CMC')}
            va={averageValue(sa)}
            vb={averageValue(sb)}
            delta={
              sa.notApplicable === 'no-spells' || sb.notApplicable === 'no-spells'
                ? undefined
                : sb.avgCMC - sa.avgCMC
            }
          />
          <StatRow
            label={t('Health Score')}
            va={scoreValue(sa)}
            vb={scoreValue(sb)}
            delta={healthComparable && scoreAvailable ? consistencyDelta : undefined}
            suffix={' ' + t('points')}
          />
        </Paper>

        {/* Turn probabilities comparison */}
        {!sa.incomplete && !sb.incomplete && sa.probabilities && sb.probabilities && (
          <Paper sx={{ mb: 3, overflow: 'hidden' }}>
            <Box sx={{ py: 1.5, px: 2, bgcolor: 'secondary.main', color: 'white' }}>
              <Typography variant="subtitle2">
                {t('Color Probability by Turn (Any Color)')}
              </Typography>
            </Box>
            {(['turn1', 'turn2', 'turn3', 'turn4'] as const).map((turn) => {
              const pa = sa.probabilities?.[turn]?.anyColor
              const pb = sb.probabilities?.[turn]?.anyColor
              if (!Number.isFinite(pa) || !Number.isFinite(pb)) return null
              return (
                <StatRow
                  key={turn}
                  label={t('Turn {turn}', { turn: turn.replace('turn', '') })}
                  va={pct(pa * 100, 1)}
                  vb={pct(pb * 100, 1)}
                  delta={(pb - pa) * 100}
                  suffix={' ' + t('points')}
                />
              )
            })}
          </Paper>
        )}

        <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {onLoad && <Button onClick={() => onLoad(a)}>{t('Load A in Analyzer')}</Button>}
          {onLoad && <Button onClick={() => onLoad(b)}>{t('Load B in Analyzer')}</Button>}
          <Button href={href('/analyzer?sample=exact')}>
            {t('Try the basic-land exact example')}
          </Button>
        </Box>
      </Box>
    </Box>
  )
}
