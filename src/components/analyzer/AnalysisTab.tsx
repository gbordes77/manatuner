import BarChartIcon from '@mui/icons-material/BarChart'
import BoltIcon from '@mui/icons-material/Bolt'
import LightbulbIcon from '@mui/icons-material/Lightbulb'
import { Alert, Box, CircularProgress, Tab, Tabs } from '@mui/material'
import React, { Suspense, memo, useMemo, useState } from 'react'
import { AnalysisResult, DeckCard } from '../../services/deckAnalyzer'
import EnhancedRecommendations from '../EnhancedRecommendations'

import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { computeAtRiskSpells } from '../../services/spellSummary'

// Lazy-load heavy Recharts components to reduce initial bundle size
const EnhancedCharts = React.lazy(() => import('../EnhancedCharts'))
const EnhancedSpellAnalysis = React.lazy(() => import('../EnhancedSpellAnalysis'))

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
    const [subTab, setSubTab] = useState(curveRef ? 1 : 0)
    React.useEffect(() => {
      if (curveRef) setSubTab(1)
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
            icon={<BoltIcon />}
            iconPosition="start"
            label="Spells & Tempo"
            data-testid="analysis-subtab-spells"
          />
          <Tab
            icon={<BarChartIcon />}
            iconPosition="start"
            label="Probabilities"
            data-testid="analysis-subtab-probabilities"
          />
          <Tab
            icon={<LightbulbIcon />}
            iconPosition="start"
            label="Recommendations"
            data-testid="analysis-subtab-recommendations"
          />
        </Tabs>

        {/* Spells & Tempo */}
        {subTab === 0 && (
          <Suspense fallback={<ChartLoader />}>
            <EnhancedSpellAnalysis
              spellAnalysis={analysisResult.spellAnalysis}
              model={analysisResult.spellAnalysisModel}
              unsupportedSpellAnalysis={analysisResult.unsupportedSpellAnalysis}
              tempoSpellAnalysis={analysisResult.tempoSpellAnalysis}
              tempoImpactByColor={analysisResult.tempoImpactByColor}
            />
          </Suspense>
        )}

        {incomplete && subTab !== 0 && (
          <Alert severity="info">Unavailable until all library cards are identified.</Alert>
        )}

        {/* Probabilities */}
        {subTab === 1 && !incomplete && (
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
        {subTab === 2 && !incomplete && (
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
