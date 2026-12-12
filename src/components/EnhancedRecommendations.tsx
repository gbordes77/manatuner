import BalanceIcon from '@mui/icons-material/Balance'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import ErrorIcon from '@mui/icons-material/Error'
import InfoIcon from '@mui/icons-material/Info'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import SecurityIcon from '@mui/icons-material/Security'
import SpeedIcon from '@mui/icons-material/Speed'
import TrendingUpIcon from '@mui/icons-material/TrendingUp'
import WarningIcon from '@mui/icons-material/Warning'
import {
  Alert,
  Box,
  Button,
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
import type { ManaAssessmentNotApplicable } from '../utils/manaAssessment'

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

const EnhancedRecommendations: React.FC<EnhancedRecommendationsProps> = ({
  recommendations,
  analysis,
}) => {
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
        (!analysis.consistencyUnavailable && analysis.consistency < 0.75)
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

  const getHealthScore = () => {
    if (analysis.atRiskSpells == null) return null
    let score = 100

    // Consistency penalty
    if (!analysis.consistencyUnavailable && analysis.consistency < 0.6) score -= 30
    else if (!analysis.consistencyUnavailable && analysis.consistency < 0.75) score -= 15
    else if (analysis.consistency < 0.85) score -= 5

    // At-risk spells penalty (fraction of spells below 80% castability)
    if (analysis.atRiskSpells !== null && analysis.atRiskSpells > 0.3) score -= 20
    else if (analysis.atRiskSpells !== null && analysis.atRiskSpells > 0.15) score -= 10

    // Land ratio penalty
    if (analysis.landRatio < 0.35 || analysis.landRatio > 0.45) score -= 10

    return Math.max(score, 0)
  }

  const healthScore = analysis.consistencyUnavailable ? null : getHealthScore()
  const notApplicable = analysis.manaAssessmentNotApplicable
  const scoreStatus = notApplicable ? 'Not applicable' : 'Unavailable'

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'var(--mtg-green)'
    if (score >= 70) return 'var(--mtg-blue)'
    if (score >= 55) return 'var(--mtg-gold)'
    return 'var(--mtg-red)'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 85) return 'Excellent'
    if (score >= 70) return 'Good'
    if (score >= 55) return 'Average'
    return 'Needs Work'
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
                Heuristic Manabase Score
              </Typography>
              {!notApplicable && (
                <Chip
                  label={healthScore === null ? 'Incomplete data' : getScoreLabel(healthScore)}
                  className={`mtg-chip ${healthScore === null ? '' : getScoreLabel(healthScore).toLowerCase()}`}
                  sx={{ mt: 1 }}
                />
              )}
            </Box>
          </Grid>

          <Grid item xs={12} md={8}>
            <Grid container spacing={2}>
              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <SecurityIcon sx={{ fontSize: 32, color: 'var(--mtg-blue)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {analysis.consistencyUnavailable
                      ? scoreStatus
                      : `${Math.round(analysis.consistency * 100)}%`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Consistency
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <WarningIcon sx={{ fontSize: 32, color: 'var(--mtg-red)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {analysis.atRiskSpells === null
                      ? notApplicable === 'no-spells'
                        ? 'Not applicable'
                        : 'Unavailable'
                      : `${Math.round(analysis.atRiskSpells * 100)}%`}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    At-Risk Spells
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <BalanceIcon sx={{ fontSize: 32, color: 'var(--mtg-green)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {Math.round(analysis.landRatio * 100)}%
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Land Ratio
                  </Typography>
                </Box>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Box textAlign="center">
                  <SpeedIcon sx={{ fontSize: 32, color: 'var(--mtg-gold)', mb: 1 }} />
                  <Typography variant="h6" fontWeight="600">
                    {notApplicable === 'no-spells' ? 'Not applicable' : analysis.avgCMC.toFixed(1)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Avg CMC
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Paper>

      {healthScore === null && !notApplicable && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Spell risk is unavailable. The composite heuristic score cannot be calculated;
          recommendations below only describe the available indicators.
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
                  <Typography variant="h6" fontWeight="600" textTransform="capitalize">
                    {priority} Priority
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
                        primary={rec}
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

      {/* Quick Actions */}
      <Paper className="mtg-card" sx={{ p: 3, mt: 3 }}>
        <Typography variant="h6" fontWeight="600" mb={2}>
          Quick Actions
        </Typography>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<TrendingUpIcon />}
              className="mtg-button secondary"
              sx={{ py: 1.5 }}
            >
              Optimize Lands
            </Button>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<BalanceIcon />}
              className="mtg-button secondary"
              sx={{ py: 1.5 }}
            >
              Fix Curve
            </Button>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<SecurityIcon />}
              className="mtg-button secondary"
              sx={{ py: 1.5 }}
            >
              Add Fixing
            </Button>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<CheckCircleIcon />}
              className="mtg-button secondary"
              sx={{ py: 1.5 }}
            >
              Export List
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Pro Tips */}
      <Alert severity="info" icon={<LightbulbIcon />} sx={{ mt: 3 }} className="animate-slideIn">
        <Typography variant="subtitle2" fontWeight="600" mb={1}>
          Pro Tips from Frank Karsten&apos;s Research
        </Typography>
        <Typography variant="body2">
          • For 2-color decks, aim for 13+ sources of each color • Fetchlands count as 0.5 sources
          for each fetchable color • Consider your curve: aggressive decks need more colored sources
          early • Shocklands are excellent but watch your life total in aggressive metas
        </Typography>
      </Alert>
    </Box>
  )
}

export default EnhancedRecommendations
