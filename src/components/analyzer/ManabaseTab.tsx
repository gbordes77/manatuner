import { Box, Grid, Typography } from '@mui/material'
import React, { useMemo } from 'react'
import { COLOR_NAMES, MANA_COLORS, MANA_COLOR_STYLES } from '../../constants/manaColors'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { KarstenTargetDelta } from './KarstenTargetDelta'
import { LandBreakdownList } from './LandBreakdownList'
import { ManaDistributionChart } from './ManaDistributionChart'
import { ManabaseStats } from './ManabaseStats'
import { categorizeLandFromMetadata } from './landUtils'
import { useI18n } from '../../i18n'

interface ManabaseTabProps {
  analysisResult: AnalysisResult
  isMobile: boolean
  isSmallMobile: boolean
}

export const ManabaseTab: React.FC<ManabaseTabProps> = ({
  analysisResult,
  isMobile,
  isSmallMobile,
}) => {
  const { t } = useI18n()

  // Use analysisResult.cards which has accurate Scryfall-based land detection
  const landTypes = useMemo(() => {
    const types: Record<string, string[]> = {}

    // Filter lands from analysisResult.cards (verified via Scryfall API)
    const lands = analysisResult.cards.filter(
      (card) => card.isLand && !card.isSideboard && !card.isCommander
    )

    lands.forEach((card) => {
      // Use landMetadata if available for accurate categorization
      const category = categorizeLandFromMetadata(card.name, card.landMetadata)
      if (!types[category]) types[category] = []
      types[category].push(`${card.quantity}x ${card.name}`)
    })

    return types
  }, [analysisResult.cards])

  // Memoized color data for chart
  const colorData = useMemo(
    () =>
      MANA_COLORS.map((color) => {
        const style = MANA_COLOR_STYLES[color]
        return {
          symbol: color,
          name: t(COLOR_NAMES[color]),
          value: analysisResult.colorDistribution[color] || 0,
          color: style.bg,
          textColor: style.text,
        }
      }).filter((item) => item.value > 0),
    [analysisResult.colorDistribution, t]
  )

  const totalMana = useMemo(() => colorData.reduce((sum, item) => sum + item.value, 0), [colorData])

  return (
    <>
      <Typography variant="h6" gutterBottom>
        {t('Manabase Analysis')}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {t(
          'Detailed analysis of your land base and mana production capabilities. Click on any land name to view it on Scryfall.'
        )}
      </Typography>

      <Grid container spacing={4}>
        {/* Liste des terrains */}
        <Grid item xs={12} md={6}>
          <LandBreakdownList landTypes={landTypes} isMobile={isMobile} />
        </Grid>

        {/* Graphique de distribution */}
        <Grid item xs={12} md={6}>
          <ManaDistributionChart
            colorData={colorData}
            totalMana={totalMana}
            isMobile={isMobile}
            isSmallMobile={isSmallMobile}
          />
        </Grid>

        {/* Statistiques de la manabase */}
        <Grid item xs={12}>
          <ManabaseStats analysisResult={analysisResult} isMobile={isMobile} />
        </Grid>

        {/* Karsten target check — per-color delta with color-coded verdict */}
        <Grid item xs={12}>
          <KarstenTargetDelta analysisResult={analysisResult} isMobile={isMobile} />
        </Grid>
      </Grid>

      <Box sx={{ mt: isMobile ? 2 : 3, px: isMobile ? 1 : 0 }}>
        <Typography
          variant={isMobile ? 'caption' : 'body2'}
          color="text.secondary"
          sx={{
            fontSize: isMobile ? '0.75rem' : undefined,
            textAlign: isMobile ? 'center' : 'left',
          }}
        >
          {t(
            'This manabase analysis helps you understand your land distribution and mana production capabilities for optimal deck performance.'
          )}
        </Typography>
      </Box>
    </>
  )
}
