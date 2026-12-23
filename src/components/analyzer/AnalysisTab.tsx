import BarChartIcon from '@mui/icons-material/BarChart'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import { Alert, Box, CircularProgress, Tab, Tabs } from '@mui/material'
import React, { Suspense, memo, useMemo, useState } from 'react'
import { AnalysisResult, DeckCard } from '../../services/deckAnalyzer'
import EnhancedRecommendations from '../EnhancedRecommendations'

import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { computeAtRiskSpells } from '../../services/spellSummary'
import { useI18n } from '../../i18n'

// Lazy-load heavy Recharts components to reduce initial bundle size
const EnhancedCharts = React.lazy(() => import('../EnhancedCharts'))

// Loading fallback for lazy components
const ChartLoader = () => (
  <Box display="flex" justifyContent="center" alignItems="center" minHeight={300}>
    <CircularProgress size={40} />
  </Box>
)

interface AnalysisTabProps {
  curveRef?: React.RefCallback<HTMLElement>
  analysisResult: AnalysisResult
  isMobile: boolean
  cards?: DeckCard[]
}

export const AnalysisTab: React.FC<AnalysisTabProps> = memo(
  ({ analysisResult, isMobile, cards, curveRef }) => {
    const { t } = useI18n()

    const [subTab, setSubTab] = useState(0)
    React.useEffect(() => {
      if (curveRef) setSubTab(0)
    }, [curveRef])
    const atRiskSpells = useMemo(() => computeAtRiskSpells(analysisResult), [analysisResult])

    const incomplete = hasIncompleteLibrary(analysisResult)

    return (
      <Box>
        {/* Sub-navigation */}
        <Tabs
          value={subTab}
          onChange={(_, v) => setSubTab(v)}
          variant="fullWidth"
          sx={{
            mb: 3,
            borderBottom: 1,
            borderColor: 'divider',
            '& .MuiTab-root': {
              textTransform: 'none',
              fontWeight: 'medium',
              fontSize: isMobile ? '0.8rem' : '0.9rem',
            },
          }}
        >
          <Tab
            icon={<BarChartIcon />}
            iconPosition="start"
            label={t('Probabilities')}
            data-testid="analysis-subtab-probabilities"
          />
          <Tab
            icon={<LightbulbIcon />}
            iconPosition="start"
            label={t('Recommendations')}
            data-testid="analysis-subtab-recommendations"
          />
        </Tabs>

        {incomplete && (
          <Alert severity="info">{t('Unavailable until all library cards are identified.')}</Alert>
        )}

        {/* Probabilities */}
        {subTab === 0 && !incomplete && (
          <Suspense fallback={<ChartLoader />}>
            <EnhancedCharts
              curveRef={curveRef}
              cards={cards}
              consistencyUnavailable={analysisResult.consistencyUnavailable}
              manaAssessmentNotApplicable={analysisResult.manaAssessmentNotApplicable}
              analysis={{
                id: 'current-analysis',
                deckId: 'current-deck',
                format: 'modern',
                totalCards: analysisResult.totalCards,
                totalLands: analysisResult.totalLands,
                colorDistribution: analysisResult.colorDistribution,
                manaCurve: analysisResult.manaCurve,
                mulliganAnalysis: analysisResult.mulliganAnalysis,
                consistency: Math.round(analysisResult.consistency * 100),
                atRiskSpells: atRiskSpells === null ? null : Math.round(atRiskSpells * 100),
                avgCMC: analysisResult.averageCMC,
                recommendations: [],
                probabilities: {
                  turn1: {
                    anyColor: analysisResult.probabilities.turn1.anyColor,
                    specificColors: analysisResult.probabilities.turn1.specificColors,
                    multipleColors: {},
                  },
                  turn2: {
                    anyColor: analysisResult.probabilities.turn2.anyColor,
                    specificColors: analysisResult.probabilities.turn2.specificColors,
                    multipleColors: {},
                  },
                  turn3: {
                    anyColor: analysisResult.probabilities.turn3.anyColor,
                    specificColors: analysisResult.probabilities.turn3.specificColors,
                    multipleColors: {},
                  },
                  turn4: {
                    anyColor: analysisResult.probabilities.turn4.anyColor,
                    specificColors: analysisResult.probabilities.turn4.specificColors,
                    multipleColors: {},
                  },
                  overall: {
                    consistency: analysisResult.consistency,
                    atRiskSpells,
                  },
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }}
            />
          </Suspense>
        )}

        {/* All Recommendations */}
        {subTab === 1 && !incomplete && (
          <EnhancedRecommendations
            recommendations={analysisResult.recommendations}
            analysis={{
              consistency: analysisResult.consistency,
              consistencyUnavailable: analysisResult.consistencyUnavailable,
              manaAssessmentNotApplicable: analysisResult.manaAssessmentNotApplicable,
              atRiskSpells,
              landRatio: analysisResult.landRatio,
              avgCMC: analysisResult.averageCMC,
            }}
          />
        )}
      </Box>
    )
  }
)
