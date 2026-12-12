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
} from '@mui/material'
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

interface EnhancedChartsProps {
  analysis: DeckAnalysis
  consistencyUnavailable?: boolean
  manaAssessmentNotApplicable?: ManaAssessmentNotApplicable
  cards?: DeckCard[]
}

const EnhancedCharts: React.FC<EnhancedChartsProps> = ({
  analysis,
  consistencyUnavailable,
  manaAssessmentNotApplicable,
}) => {
  const hasSpells = manaAssessmentNotApplicable !== 'no-spells'
  const scoreLabel = manaAssessmentNotApplicable ? 'Not applicable' : 'Unavailable'
  // Theme available via CSS variables, no need for useTheme here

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
        ? [{ metric: 'Health Score', value: analysis.consistency ?? 0 }]
        : []),
      {
        metric: 'Land Ratio',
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
                {entry.name}: {entry.value}
                {entry.name.includes('probability') || entry.name.includes('percentage') ? '%' : ''}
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
            {data.color} Mana
          </Typography>
          <Typography variant="body2">Count: {data.count}</Typography>
          <Typography variant="body2">Percentage: {data.percentage}%</Typography>
        </Paper>
      )
    }
    return null
  }

  const colorData = prepareColorDistribution()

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
              color="var(--mtg-blue-dark)"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <DonutLargeIcon fontSize="small" aria-hidden />
              Color Distribution
            </Typography>
            {colorData.length === 0 ? (
              <Typography color="text.secondary">No land mana sources.</Typography>
            ) : (
              <ResponsiveContainer width="100%" height="85%">
                <PieChart>
                  <Pie
                    data={colorData}
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    innerRadius={60}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="color"
                    animationBegin={0}
                    animationDuration={800}
                  >
                    {colorData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} stroke="#fff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value, entry) => (
                      <span style={{ fontWeight: 600 }}>
                        {value} ({(entry.payload as { percentage?: number })?.percentage ?? 0}%)
                      </span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </Paper>
        </Grid>

        {/* Mana Curve */}
        <Grid item xs={12} lg={8}>
          <Paper className="mtg-card" sx={{ p: 3, height: 350 }}>
            <Typography
              variant="h6"
              fontWeight="600"
              mb={2}
              color="var(--mtg-blue-dark)"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <BarChartIcon fontSize="small" aria-hidden />
              Mana Curve Analysis
            </Typography>
            {!hasSpells ? (
              <Typography color="text.secondary">The main deck contains no spells.</Typography>
            ) : (
              <ResponsiveContainer width="100%" height="85%">
                <BarChart data={prepareCurveData()}>
                  <defs>
                    <linearGradient id="curveGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--mtg-green)" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="var(--mtg-green)" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="cmc" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="count"
                    fill="url(#curveGradient)"
                    radius={[4, 4, 0, 0]}
                    stroke="var(--mtg-green)"
                    strokeWidth={1}
                  />
                </BarChart>
              </ResponsiveContainer>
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
              color="var(--mtg-blue-dark)"
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <TrackChangesIcon fontSize="small" aria-hidden />
              {consistencyUnavailable ? 'Land Ratio' : 'Health Score and Land Ratio'}
            </Typography>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={prepareConsistencyData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="metric" />
                <YAxis domain={[0, 100]} />
                <Bar name="percentage" dataKey="value" maxBarSize={80} fill="var(--mtg-blue)" />
                <Tooltip content={<CustomTooltip />} />
              </BarChart>
            </ResponsiveContainer>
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
                  color={consistencyUnavailable ? 'text.secondary' : 'var(--mtg-blue)'}
                >
                  {consistencyUnavailable ? scoreLabel : `${analysis.consistency ?? 0}%`}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  Health Score
                  <MuiTooltip
                    title="Heuristic average of turn-two access to required colors. It does not measure joint spell castability."
                    arrow
                  >
                    <IconButton size="small" sx={{ ml: 0.5, p: 0 }}>
                      <HelpOutlineIcon fontSize="small" sx={{ fontSize: 14, opacity: 0.7 }} />
                    </IconButton>
                  </MuiTooltip>
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper className="mtg-card" sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="h4" fontWeight="700" color="var(--mtg-red)">
                  {hasSpells
                    ? analysis.atRiskSpells == null
                      ? 'Unavailable'
                      : `${analysis.atRiskSpells}%`
                    : 'Not applicable'}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  At-Risk Spells
                  <MuiTooltip
                    title="Fraction of spell copies below 80% potential castability in the lands-only model. Unavailable when any spell cannot be calculated. This excludes the probability of drawing the spell."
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
                        ? 'Unavailable'
                        : analysis.atRiskSpells <= 10
                          ? 'Low'
                          : (analysis.atRiskSpells || 0) <= 25
                            ? 'Moderate'
                            : 'High'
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
                  {hasSpells ? (analysis.avgCMC?.toFixed(2) ?? 'Unavailable') : 'Not applicable'}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  Average CMC
                  <MuiTooltip
                    title="Average mana value of nonland cards in the main deck, weighted by number of copies."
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
