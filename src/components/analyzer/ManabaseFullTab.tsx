import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import TerrainIcon from '@mui/icons-material/Terrain'
import ViewListIcon from '@mui/icons-material/ViewList'
import { Alert, Box, Button, Tab, Tabs } from '@mui/material'
import React, { memo, useState } from 'react'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { hasIncompleteLibrary } from '../../utils/manaAssessment'
import { DeckListTab } from './DeckListTab'
import { ManabaseTab } from './ManabaseTab'
import { useI18n } from '../../i18n'

interface ManabaseFullTabProps {
  deckList: string
  analysisResult: AnalysisResult
  isMobile: boolean
  isSmallMobile: boolean
  onCopyLink: () => void
}

export const ManabaseFullTab: React.FC<ManabaseFullTabProps> = memo(
  ({ deckList, analysisResult, isMobile, isSmallMobile, onCopyLink }) => {
    const { t } = useI18n()

    const [subTab, setSubTab] = useState(0)

    return (
      <Box>
        {/* Top row: subtab + copy-link button (Sarah ask — shareable manabase) */}
        <Box
          sx={{
            display: 'flex',
            alignItems: isMobile ? 'stretch' : 'center',
            flexDirection: isMobile ? 'column' : 'row',
            justifyContent: 'space-between',
            gap: 1,
            mb: 3,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Tabs
            value={subTab}
            onChange={(_, v) => setSubTab(v)}
            variant={isMobile ? 'fullWidth' : 'standard'}
            sx={{
              flex: 1,
              minWidth: 0,
              width: isMobile ? '100%' : undefined,
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 'medium',
                fontSize: isMobile ? '0.8rem' : '0.9rem',
              },
            }}
          >
            <Tab icon={<TerrainIcon />} iconPosition="start" label={t('Lands Analysis')} />
            <Tab icon={<ViewListIcon />} iconPosition="start" label={t('Full Deck List')} />
          </Tabs>
          <Button
            variant="outlined"
            size="small"
            startIcon={<ContentCopyIcon />}
            onClick={onCopyLink}
            sx={{
              ml: isMobile ? 0 : 1,
              alignSelf: isMobile ? 'flex-end' : undefined,
              mb: 1,
              textTransform: 'none',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
            aria-label={t('Copy shareable link to this manabase analysis')}
          >
            {isSmallMobile ? t('Copy') : t('Copy link')}
          </Button>
        </Box>

        {/* Manabase Analysis */}
        {subTab === 0 && hasIncompleteLibrary(analysisResult) && (
          <Alert severity="info">
            {t('Land analysis is unavailable until all library cards are identified.')}
          </Alert>
        )}
        {subTab === 0 && !hasIncompleteLibrary(analysisResult) && (
          <ManabaseTab
            analysisResult={analysisResult}
            isMobile={isMobile}
            isSmallMobile={isSmallMobile}
          />
        )}

        {/* Full Deck List */}
        {subTab === 1 && <DeckListTab deckList={deckList} />}
      </Box>
    )
  }
)
