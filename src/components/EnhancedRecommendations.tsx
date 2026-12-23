import BalanceIcon from '@mui/icons-material/Balance'
import ErrorIcon from '@mui/icons-material/Error'
import InfoIcon from '@mui/icons-material/Info'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import SpeedIcon from '@mui/icons-material/Speed'
import WarningIcon from '@mui/icons-material/Warning'
import {
  Alert,
  Box,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography,
} from '@mui/material'
import React from 'react'
import { healthScoreBand } from '../utils/healthScore'
import type { ManaAssessmentNotApplicable } from '../utils/manaAssessment'
import { msg, useI18n } from '../i18n'

interface EnhancedRecommendationsProps {
  recommendations: string[]
  analysis: {
    consistency: number
    consistencyUnavailable?: boolean
    manaAssessmentNotApplicable?: ManaAssessmentNotApplicable
    /** Fraction of spells below 80% castability on curve (0-1) */
    atRiskSpells: number | null
    landRatio: number
    avgCMC: number
  }
}

// Displayed capitalized by CSS, which keeps the English title unchanged.
const PRIORITY_TITLE = {
  critical: msg('critical Priority'),
  high: msg('high Priority'),
  medium: msg('medium Priority'),
  low: msg('low Priority'),
}

const EnhancedRecommendations: React.FC<EnhancedRecommendationsProps> = ({
  recommendations,
  analysis,
}) => {
  const { t, pct, num, tm, lang } = useI18n()

  // Categorize recommendations by priority and type
  const categorizeRecommendations = () => {
    const categories = {
      critical: [] as string[],
      high: [] as string[],
      medium: [] as string[],
      low: [] as string[],
    }

    recommendations.forEach((rec) => {
      const lowerRec = rec.toLowerCase()

      if (
        lowerRec.includes('critical') ||
        lowerRec.includes('urgent') ||
        lowerRec.includes('must') ||
        (!analysis.consistencyUnavailable && analysis.consistency < 0.6)
      ) {
        categories.critical.push(rec)
      } else if (
        lowerRec.includes('important') ||
        lowerRec.includes('should') ||
        (!analysis.consistencyUnavailable && analysis.consistency < 0.7)
      ) {
        categories.high.push(rec)
      } else if (lowerRec.includes('consider') || lowerRec.includes('might')) {
        categories.medium.push(rec)
      } else {
        categories.low.push(rec)
      }
    })

    return categories
  }

  const categories = categorizeRecommendations()

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <ErrorIcon sx={{ color: 'var(--mtg-red)' }} />
      case 'high':
        return <WarningIcon sx={{ color: '#ff9800' }} />
      case 'medium':
        return <InfoIcon sx={{ color: 'var(--mtg-blue)' }} />
      case 'low':
        return <LightbulbIcon sx={{ color: 'var(--mtg-green)' }} />
      default:
        return <InfoIcon />
    }
  }

  const getPriorityColor = (priority: string): 'error' | 'warning' | 'info' | 'success' => {
    switch (priority) {
      case 'critical':
        return 'error'
      case 'high':
        return 'warning'
      case 'medium':
        return 'info'
      case 'low':
        return 'success'
      default:
        return 'info'
    }
  }

  const healthScore = analysis.consistencyUnavailable
    ? null
    : Math.round(analysis.consistency * 100)
  const notApplicable = analysis.manaAssessmentNotApplicable
  const scoreStatus = notApplicable ? t('Not applicable') : t('Unavailable')

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'var(--mtg-green)'
    if (score >= 70) return 'var(--mtg-blue)'
    if (score >= 60) return 'var(--mtg-gold)'
    return 'var(--mtg-red)'
  }

  return (
    <Box className="animate-fadeIn">
      {/* Health Score Overview */}
      <Paper className="mtg-card" sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3} alignItems="center">
          <Grid item xs={12} md={4}>
            <Box textAlign="center">
              <Typography
                variant={healthScore === null ? 'h5' : 'h2'}
                component="h2"
                fontWeight="700"
                color={healthScore === null ? 'text.secondary' : getScoreColor(healthScore)}
              >
                {healthScore === null ? scoreStatus : healthScore}
              </Typography>
              <Typography variant="h6" color="text.secondary">
                {t('Health Score')}
              </Typography>
              {!notApplicable && (
                <Chip
                  label={
                    healthScore === null
                      ? t('Incomplete data')
                      : t(healthScoreBand(healthScore).label)
                  }
                  className={`mtg-chip ${healthScore === null ? '' : healthScoreBand(healthScore).label.toLowerCase()}`}
                  sx={{ mt: 1 }}
                />
              )}
            </Box>
          </Grid>

          <Grid item xs={12} md={8}>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <WarningIcon sx={{ fontSize: 32, color: 'var(--mtg-red)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {analysis.atRiskSpells === null
                      ? notApplicable === 'no-spells'
                        ? t('Not applicable')
                        : t('Unavailable')
                      : pct(Math.round(analysis.atRiskSpells * 100))}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('At-Risk Spells')}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <BalanceIcon sx={{ fontSize: 32, color: 'var(--mtg-green)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {pct(Math.round(analysis.landRatio * 100))}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('Land Ratio')}
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <SpeedIcon sx={{ fontSize: 32, color: 'var(--mtg-gold)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {notApplicable === 'no-spells' ? t('Not applicable') : num(analysis.avgCMC, 1)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t('Avg CMC')}
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Paper>

      {analysis.atRiskSpells == null && !notApplicable && (
        <Alert severity="info" sx={{ mb: 3 }}>
          {t(
            'The share of fragile spells is unavailable, because some costs or lands are outside the exact model.'
          )}
        </Alert>
      )}

      {/* Recommendations by Priority */}
      <Grid container spacing={3}>
        {Object.entries(categories).map(([priority, recs]) => {
          if (recs.length === 0) return null

          return (
            <Grid item xs={12} lg={6} key={priority}>
              <Paper className="mtg-card" sx={{ p: 3, height: '100%' }}>
                <Box display="flex" alignItems="center" gap={2} mb={2}>
                  {getPriorityIcon(priority)}
                  <Typography
                    variant="h6"
                    fontWeight="600"
                    textTransform={lang === 'en' ? 'capitalize' : undefined}
                  >
                    {t(PRIORITY_TITLE[priority as keyof typeof PRIORITY_TITLE])}
                  </Typography>
                  <Chip label={recs.length} size="small" color={getPriorityColor(priority)} />
                </Box>

                <List dense>
                  {recs.map((rec, index) => (
                    <ListItem key={index} sx={{ px: 0 }}>
                      <ListItemIcon sx={{ minWidth: 32 }}>
                        <Box
                          sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: getScoreColor(
                              priority === 'critical'
                                ? 20
                                : priority === 'high'
                                  ? 50
                                  : priority === 'medium'
                                    ? 75
                                    : 90
                            ),
                          }}
                        />
                      </ListItemIcon>
                      <ListItemText
                        primary={tm(rec)}
                        primaryTypographyProps={{
                          variant: 'body2',
                          sx: { lineHeight: 1.4 },
                        }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>
          )
        })}
      </Grid>
    </Box>
  )
}

export default EnhancedRecommendations
