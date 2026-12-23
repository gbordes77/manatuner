import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import DonutLargeIcon from '@mui/icons-material/DonutLarge'
import BarChartIcon from '@mui/icons-material/BarChart'
import TrackChangesIcon from '@mui/icons-material/TrackChanges'
import {
  Box,
  Chip,
  Grid,
  IconButton,
  Tooltip as MuiTooltip,
  Paper,
  Typography,
  useTheme,
} from '@mui/material'
import { SCORE_DEFINITIONS } from '../data/scoreDefinitions'
import React from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DeckCard } from '../services/deckAnalyzer'
import { DeckAnalysis } from '../types'
import type { ManaAssessmentNotApplicable } from '../utils/manaAssessment'
import { msg, useI18n } from '../i18n'

interface EnhancedChartsProps {
  curveRef?: React.RefCallback<HTMLElement>
  analysis: DeckAnalysis
  consistencyUnavailable?: boolean
  manaAssessmentNotApplicable?: ManaAssessmentNotApplicable
  cards?: DeckCard[]
}

const EnhancedCharts: React.FC<EnhancedChartsProps> = ({
  analysis,
  curveRef,
  consistencyUnavailable,
  manaAssessmentNotApplicable,
}) => {
  const { t, num, pct } = useI18n()

  const hasSpells = manaAssessmentNotApplicable !== 'no-spells'
  const scoreLabel = manaAssessmentNotApplicable ? t('Not applicable') : t('Unavailable')
  const theme = useTheme()

  // MTG Color Palette
  const MTG_COLORS = {
    W: '#FFFBF0',
    U: '#4A90E2',
    B: '#2C2C2C',
    R: '#E74C3C',
    G: '#27AE60',
    Generic: '#95A5A6',
  }

  const prepareColorDistribution = () => {
    const colors = analysis.colorDistribution || {}
    const totalCount = Object.values(colors).reduce((a: number, b: number) => a + b, 0)
    return Object.entries(colors)
      .filter(([, count]) => count > 0)
      .map(([color, count]) => ({
        color,
        count: count as number,
        percentage: Math.round(((count as number) / totalCount) * 100),
        fill: MTG_COLORS[color as keyof typeof MTG_COLORS] || MTG_COLORS.Generic,
      }))
  }

  const prepareCurveData = () => {
    const curve = analysis.manaCurve || {}
    return Object.entries(curve).map(([cmc, count]) => ({
      cmc,
      count,
    }))
  }

  const prepareConsistencyData = () => {
    return [
      ...(!consistencyUnavailable
        ? [{ metric: t('Health Score'), value: analysis.consistency ?? 0 }]
        : []),
      {
        metric: t('Land Ratio'),
        value: analysis.totalCards > 0 ? (analysis.totalLands / analysis.totalCards) * 100 : 0,
      },
    ]
  }

  // Recharts tooltip types
  interface TooltipPayloadEntry {
    color: string
    name: string
    value: number
    payload?: Record<string, unknown>
  }

  interface CustomTooltipProps {
    active?: boolean
    payload?: TooltipPayloadEntry[]
    label?: string | number
  }

  // Custom tooltip components
  const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
    if (active && payload && payload.length) {
      return (
        <Paper className="mtg-card" sx={{ p: 2, maxWidth: 250 }}>
          <Typography variant="subtitle2" fontWeight="600" mb={1}>
            {label}
          </Typography>
          {payload.map((entry: TooltipPayloadEntry, index: number) => (
            <Box key={index} display="flex" alignItems="center" gap={1}>
              <Box
                sx={{
                  width: 12,
                  height: 12,
                  backgroundColor: entry.color,
                  borderRadius: '50%',
                }}
              />
              <Typography variant="body2">
                {t('{label}: {value}', {
                  label: t(entry.name),
                  value: entry.name === 'percentage' ? pct(Math.round(entry.value)) : entry.value,
                })}
              </Typography>
            </Box>
          ))}
        </Paper>
      )
    }
    return null
  }

  interface PiePayloadEntry {
    payload: {
      color: string
      count: number
      percentage: number
    }
  }

  interface CustomPieTooltipProps {
    active?: boolean
    payload?: PiePayloadEntry[]
  }

  const CustomPieTooltip = ({ active, payload }: CustomPieTooltipProps) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <Paper className="mtg-card" sx={{ p: 2 }}>
          <Typography variant="subtitle2" fontWeight="600">
            {t('{color} Mana', { color: data.color })}
          </Typography>
          <Typography variant="body2">{t('Count: {n}', { n: data.count })}</Typography>
          <Typography variant="body2">{t('Percentage: {n}%', { n: data.percentage })}</Typography>
        </Paper>
      )
    }
    return null
  }

  const colorData = prepareColorDistribution()
  const colorNames: Record<string, string> = {
    W: msg('White'),
    U: msg('Blue'),
    B: msg('Black'),
    R: msg('Red'),
    G: msg('Green'),
    C: msg('Colorless'),
    Generic: msg('Generic'),
  }
  const colorOrder = Object.keys(colorNames)
  colorData.sort((a, b) => colorOrder.indexOf(a.color) - colorOrder.indexOf(b.color))
  const curveData = prepareCurveData()
  const consistencyData = prepareConsistencyData()
  const screenReaderOnly = {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  } as const

  return (
    <Box className="animate-fadeIn">
      <Grid container spacing={3}>
        {/* Color Distribution */}
        <Grid item xs={12} lg={4}>
          <Paper className="mtg-card" sx={{ p: 3, height: 350 }}>
            <Typography
              variant="h6"
              fontWeight="600"
              mb={2}
              color="text.primary"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <DonutLargeIcon fontSize="small" aria-hidden />
              {t('Color Distribution')}
            </Typography>
            {colorData.length === 0 ? (
              <Typography color="text.secondary">{t('No land mana sources.')}</Typography>
            ) : (
              <>
                <Box component="ul" aria-label={t('Land sources by color')} sx={screenReaderOnly}>
                  {colorData.map(({ color, count, percentage }) => (
                    <li key={color}>
                      {t('{label}: {value}', {
                        label: t(colorNames[color] ?? color),
                        value: `${count} (${pct(percentage)})`,
                      })}
                    </li>
                  ))}
                </Box>
                <Box aria-hidden="true" sx={{ height: '85%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart accessibilityLayer={false}>
                      <Pie
                        data={colorData}
                        cx="50%"
                        cy="50%"
                        outerRadius={120}
                        innerRadius={60}
                        rootTabIndex={-1}
                        paddingAngle={2}
                        dataKey="count"
                        nameKey="color"
                        animationBegin={0}
                        animationDuration={800}
                      >
                        {colorData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                            stroke={theme.palette.text.primary}
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomPieTooltip />} />
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        formatter={(value, entry) => (
                          <span style={{ fontWeight: 600, color: theme.palette.text.primary }}>
                            {value} (
                            {pct((entry.payload as { percentage?: number })?.percentage ?? 0)})
                          </span>
                        )}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              </>
            )}
          </Paper>
        </Grid>

        {/* Mana Curve */}
        <Grid item xs={12} lg={8}>
          <Paper className="mtg-card" sx={{ p: 3, height: 350 }}>
            <Typography
              variant="h6"
              ref={curveRef}
              tabIndex={-1}
              fontWeight="600"
              mb={2}
              color="text.primary"
              sx={{ display: 'flex', alignItems: 'center', gap: 1, scrollMarginTop: 92 }}
            >
              <BarChartIcon fontSize="small" aria-hidden />
              {t('Mana Curve Analysis')}
            </Typography>
            {!hasSpells ? (
              <Typography color="text.secondary">
                {t('The main deck contains no spells.')}
              </Typography>
            ) : (
              <>
                <Box
                  component="ul"
                  aria-label={t('Spell counts by mana value')}
                  sx={screenReaderOnly}
                >
                  {curveData.map(({ cmc, count }) => (
                    <li key={cmc}>{t('Mana value {cmc}: {count}', { cmc, count })}</li>
                  ))}
                </Box>
                <Box aria-hidden="true" sx={{ height: '85%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={curveData} accessibilityLayer={false}>
                      <defs>
                        <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--mtg-green)" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="var(--mtg-green)" stopOpacity={0.3} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="cmc" stroke={theme.palette.text.secondary} fontSize={12} />
                      <YAxis stroke={theme.palette.text.secondary} fontSize={12} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar
                        name={msg('count')}
                        dataKey="count"
                        fill="url(#curveGradient)"
                        radius={[4, 4, 0, 0]}
                        stroke="var(--mtg-green)"
                        strokeWidth={1}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </>
            )}
          </Paper>
        </Grid>

        {/* Health score and land ratio */}
        <Grid item xs={12} lg={4}>
          <Paper className="mtg-card" sx={{ p: 3, height: 350 }}>
            <Typography
              variant="h6"
              fontWeight="600"
              mb={2}
              color="text.primary"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <TrackChangesIcon fontSize="small" aria-hidden />
              {consistencyUnavailable ? t('Land Ratio') : t('Health Score and Land Ratio')}
            </Typography>
            <Box
              component="ul"
              aria-label={t('Health score and land ratio values')}
              sx={screenReaderOnly}
            >
              {consistencyData.map(({ metric, value }) => (
                <li key={metric}>
                  {t('{label}: {value}', { label: metric, value: pct(Math.round(value)) })}
                </li>
              ))}
            </Box>
            <Box aria-hidden="true" sx={{ height: '85%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={consistencyData} accessibilityLayer={false}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="metric" stroke={theme.palette.text.secondary} />
                  <YAxis domain={[0, 100]} stroke={theme.palette.text.secondary} />
                  <Bar
                    name={msg('percentage')}
                    dataKey="value"
                    maxBarSize={80}
                    fill={theme.palette.primary.main}
                  />
                  <Tooltip content={<CustomTooltip />} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          </Paper>
        </Grid>

        {/* Summary Cards */}
        <Grid item xs={12} lg={8}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Paper
                className="mtg-card"
                sx={{ p: 2, textAlign: 'center' }}
                data-testid="chart-health-score"
              >
                <Typography
                  variant="h4"
                  fontWeight="700"
                  color={consistencyUnavailable ? 'text.secondary' : 'text.primary'}
                >
                  {consistencyUnavailable ? scoreLabel : pct(analysis.consistency ?? 0)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {t('Health Score')}
                  <MuiTooltip title={t(SCORE_DEFINITIONS.health)} arrow>
                    <IconButton size="small" sx={{ ml: 0.5, p: 0 }}>
                      <HelpOutlineIcon fontSize="small" sx={{ fontSize: 14, opacity: 0.7 }} />
                    </IconButton>
                  </MuiTooltip>
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper className="mtg-card" sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h4" fontWeight="700" color="text.primary">
                  {hasSpells
                    ? analysis.atRiskSpells == null
                      ? t('Unavailable')
                      : pct(analysis.atRiskSpells)
                    : t('Not applicable')}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {t('At-Risk Spells')}
                  <MuiTooltip
                    title={t(
                      'Fraction of spell copies below 80% potential castability in the lands-only model. Unavailable when any spell cannot be calculated. This excludes the probability of drawing the spell.'
                    )}
                    arrow
                  >
                    <IconButton size="small" sx={{ ml: 0.5, p: 0 }}>
                      <HelpOutlineIcon fontSize="small" sx={{ fontSize: 14, opacity: 0.7 }} />
                    </IconButton>
                  </MuiTooltip>
                </Typography>
                {hasSpells && (
                  <Chip
                    label={
                      analysis.atRiskSpells == null
                        ? t('Unavailable')
                        : analysis.atRiskSpells <= 10
                          ? t('Low')
                          : (analysis.atRiskSpells || 0) <= 25
                            ? t('Moderate')
                            : t('High')
                    }
                    size="small"
                    className={`mtg-chip ${analysis.atRiskSpells == null ? '' : analysis.atRiskSpells <= 10 ? 'excellent' : (analysis.atRiskSpells || 0) <= 25 ? 'average' : 'poor'}`}
                    sx={{ mt: 1 }}
                  />
                )}
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper
                className="mtg-card"
                sx={{ p: 2, textAlign: 'center' }}
                data-testid="chart-average-mana-value"
              >
                <Typography variant="h4" fontWeight="700" color="text.primary">
                  {hasSpells
                    ? analysis.avgCMC == null
                      ? t('Unavailable')
                      : num(analysis.avgCMC, 2)
                    : t('Not applicable')}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {t('Average CMC')}
                  <MuiTooltip
                    title={t(
                      'Average mana value of nonland cards in the main deck, weighted by number of copies.'
                    )}
                    arrow
                  >
                    <IconButton size="small" sx={{ ml: 0.5, p: 0 }}>
                      <HelpOutlineIcon fontSize="small" sx={{ fontSize: 14, opacity: 0.7 }} />
                    </IconButton>
                  </MuiTooltip>
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Box>
  )
}

export default EnhancedCharts
