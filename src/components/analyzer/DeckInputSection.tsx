import AnalyticsIcon from '@mui/icons-material/Analytics'
import ClearIcon from '@mui/icons-material/Clear'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck'
import SpeedIcon from '@mui/icons-material/Speed'
import { Box, Button, LinearProgress, Paper, TextField, Typography } from '@mui/material'
import React, { memo, useCallback, useEffect, useId, useRef, useState } from 'react'
import { DECK_NAME_MAX_LENGTH } from '../../lib/deckName'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { useI18n } from '../../i18n'

/** Debounce before writing decklist keystrokes into redux-persist (T01). */
export const DECKLIST_PERSIST_DEBOUNCE_MS = 300

interface DeckInputSectionProps {
  autoFocusDeckList?: boolean
  deckList: string
  deckName: string
  exampleName?: string
  setDeckList: (value: string) => void
  onDeckListEdit?: () => void
  onPageHide?: () => void
  setDeckName: (value: string) => void
  isAnalyzing: boolean
  analysisResult: AnalysisResult | null
  isDeckMinimized: boolean
  setIsDeckMinimized: (value: boolean) => void
  /** Receives the flushed local draft so analyze never runs on a stale redux value. */
  onAnalyze: (deckList: string) => void
  onClear: () => void
  onLoadSample: () => void
  isMobile: boolean
  isSmallMobile: boolean
}

export const DeckInputSection: React.FC<DeckInputSectionProps> = memo(
  ({
    autoFocusDeckList = false,
    deckList,
    deckName,
    exampleName,
    setDeckList,
    onDeckListEdit,
    onPageHide,
    setDeckName,
    isAnalyzing,
    analysisResult,
    isDeckMinimized,
    setIsDeckMinimized,
    onAnalyze,
    onClear,
    onLoadSample,
    isMobile,
    isSmallMobile: _isSmallMobile,
  }) => {
    const { t } = useI18n()

    const editorId = useId()
    const deckInputRef = useRef<HTMLTextAreaElement>(null)
    const focusOnExpand = useRef(false)
    useEffect(() => {
      if (!isDeckMinimized && (autoFocusDeckList || focusOnExpand.current)) {
        deckInputRef.current?.focus()
        focusOnExpand.current = false
      }
    }, [autoFocusDeckList, isDeckMinimized])

    // Local draft for immediate TextField feedback; Redux/persist lags by 300 ms.
    const [localDeckList, setLocalDeckList] = useState(deckList)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    // Track last value pushed to parent to avoid redundant dispatches.
    const lastFlushedRef = useRef(deckList)
    const pendingDraftRef = useRef<string | null>(null)
    const setDeckListRef = useRef(setDeckList)
    useEffect(() => {
      setDeckListRef.current = setDeckList
    }, [setDeckList])

    // Sync from parent when external sources update deckList (sample, clear, share URL).
    useEffect(() => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
      pendingDraftRef.current = null
      setLocalDeckList(deckList)
      lastFlushedRef.current = deckList
    }, [deckList])

    useEffect(() => {
      const flushPendingDraft = () => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = null
        // SPA route departure must not discard the last <300 ms of typing.
        // Only pending edits flush: initial StrictMode cleanup and explicit
        // Clear/sample actions never replay an older draft.
        const draft = pendingDraftRef.current
        pendingDraftRef.current = null
        if (draft !== null && draft !== lastFlushedRef.current) {
          lastFlushedRef.current = draft
          setDeckListRef.current(draft)
        }
      }
      const handlePageHide = () => {
        flushPendingDraft()
        onPageHide?.()
      }
      window.addEventListener('pagehide', handlePageHide)
      return () => {
        window.removeEventListener('pagehide', handlePageHide)
        flushPendingDraft()
      }
    }, [onPageHide])

    const flushDeckList = useCallback((value: string) => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
      pendingDraftRef.current = null
      if (value !== lastFlushedRef.current) {
        lastFlushedRef.current = value
        setDeckListRef.current(value)
      }
    }, [])

    const handleDeckListChange = useCallback(
      (value: string) => {
        onDeckListEdit?.()
        setLocalDeckList(value)
        pendingDraftRef.current = value
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
          debounceRef.current = null
          pendingDraftRef.current = null
          lastFlushedRef.current = value
          setDeckListRef.current(value)
        }, DECKLIST_PERSIST_DEBOUNCE_MS)
      },
      [onDeckListEdit]
    )

    const handleClearClick = useCallback(() => {
      // Clear also cancels an unpersisted draft when the parent is already empty.
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
        debounceRef.current = null
      }
      pendingDraftRef.current = null
      lastFlushedRef.current = ''
      setLocalDeckList('')
      onClear()
    }, [onClear])

    const handleLoadSampleClick = useCallback(() => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = null
      pendingDraftRef.current = null
      // Reset local typing even if the selected example equals the parent value.
      setLocalDeckList(deckList)
      onLoadSample()
    }, [deckList, onLoadSample])

    const handleAnalyzeClick = useCallback(() => {
      const value = localDeckList
      flushDeckList(value)
      onAnalyze(value)
    }, [localDeckList, flushDeckList, onAnalyze])

    return (
      <Paper
        sx={{
          p: isMobile ? 2 : 3,
          height: 'fit-content',
        }}
      >
        <Typography
          variant={isMobile ? 'h6' : 'h5'}
          gutterBottom
          sx={{
            fontSize: isMobile ? '1.1rem' : undefined,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <DescriptionOutlinedIcon fontSize="small" color="action" aria-hidden />
          {t('Your Deck')}
        </Typography>

        <Box id={editorId} hidden={Boolean(isDeckMinimized && analysisResult)}>
          {(!isDeckMinimized || !analysisResult) && (
            <Box sx={{ mb: 3 }}>
              <TextField
                fullWidth
                size="small"
                label={t('Deck Name (optional)')}
                placeholder={
                  localDeckList === deckList && exampleName
                    ? exampleName
                    : t('e.g. Rakdos Midrange')
                }
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                inputProps={{ maxLength: DECK_NAME_MAX_LENGTH }}
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                multiline
                inputRef={deckInputRef}
                rows={isMobile ? 7 : 12}
                label={t('Deck List')}
                placeholder={t(
                  'Paste your decklist here...\nFormat: 4 Lightning Bolt\n3 Counterspell\n...'
                )}
                value={localDeckList}
                onChange={(e) => handleDeckListChange(e.target.value)}
                onBlur={(e) => flushDeckList(e.target.value)}
                // Audit fix UX/WCAG (2026-04-13): proper accessibility labels for
                // screen readers + maxLength to prevent multi-MB paste pathology.
                inputProps={{
                  'aria-label': t(
                    'Paste your decklist in MTGA, Moxfield, Archidekt, or plain text format. Each line should be quantity followed by card name, e.g. "4 Lightning Bolt".'
                  ),
                  'aria-describedby': 'deck-format-hint',
                  maxLength: 20000,
                }}
                FormHelperTextProps={{ id: 'deck-format-hint' }}
                helperText={t(
                  'One card per line, e.g. 4 Lightning Bolt. Use Sideboard for your reserve and *CMDR* after each commander.'
                )}
                sx={{
                  mb: 2,
                  '& .MuiInputBase-root': {
                    fontSize: isMobile ? '0.875rem' : undefined,
                  },
                }}
              />

              <Box
                sx={{
                  display: 'flex',
                  gap: isMobile ? 1 : 2,
                  mb: 2,
                  flexWrap: 'wrap',
                  flexDirection: isMobile ? 'column' : 'row',
                }}
              >
                <Button
                  data-tour="analyze"
                  variant="contained"
                  size={isMobile ? 'medium' : 'large'}
                  onClick={handleAnalyzeClick}
                  disabled={!localDeckList.trim() || isAnalyzing}
                  startIcon={isAnalyzing ? <SpeedIcon /> : <AnalyticsIcon />}
                  sx={{
                    flexGrow: 1,
                    minWidth: isMobile ? 'auto' : '200px',
                    fontSize: isMobile ? '0.875rem' : undefined,
                  }}
                >
                  {isAnalyzing ? t('Analyzing...') : t('Analyze Manabase')}
                </Button>

                <Box
                  sx={{
                    display: 'flex',
                    gap: isMobile ? 1 : 2,
                    flexWrap: 'wrap',
                  }}
                >
                  <Button
                    variant="outlined"
                    size={isMobile ? 'medium' : 'large'}
                    onClick={handleClearClick}
                    startIcon={<ClearIcon />}
                    sx={{
                      color: (theme) =>
                        theme.palette.mode === 'dark' ? theme.palette.error.main : 'var(--mtg-red)',
                      borderColor: (theme) =>
                        theme.palette.mode === 'dark' ? theme.palette.error.main : 'var(--mtg-red)',
                      minWidth: isMobile ? 'auto' : '120px',
                      fontSize: isMobile ? '0.875rem' : '1rem',
                      fontWeight: 600,
                      '&:hover': {
                        borderColor: (theme) =>
                          theme.palette.mode === 'dark'
                            ? theme.palette.error.main
                            : 'var(--mtg-red)',
                        backgroundColor: 'rgba(220, 53, 69, 0.1)',
                      },
                    }}
                  >
                    {t('Clear')}
                  </Button>

                  <Button
                    variant="outlined"
                    size={isMobile ? 'medium' : 'large'}
                    onClick={handleLoadSampleClick}
                    startIcon={<PlaylistAddCheckIcon />}
                    sx={{
                      minWidth: isMobile ? 'auto' : '140px',
                      fontSize: isMobile ? '0.875rem' : '1rem',
                      fontWeight: 600,
                    }}
                  >
                    {t('Try Example')}
                  </Button>
                </Box>
              </Box>

              {isAnalyzing && (
                <Box sx={{ mb: 2 }}>
                  <LinearProgress />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{
                      mt: 1,
                      fontSize: isMobile ? '0.75rem' : undefined,
                    }}
                  >
                    {t('Looking up cards and checking mana payments…')}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </Box>

        {/* Version minimisée - affichage du résumé */}
        {isDeckMinimized && analysisResult && (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {t('{cards} cards • {lands} lands', {
                cards: analysisResult.totalCards,
                lands: analysisResult.totalLands,
              })}
            </Typography>
            <Button
              type="button"
              aria-expanded={false}
              aria-controls={editorId}
              onClick={() => {
                focusOnExpand.current = true
                setIsDeckMinimized(false)
              }}
              sx={{ '&:focus-visible': { outline: '3px solid #1565c0', outlineOffset: '3px' } }}
            >
              {t('Edit Deck')}
            </Button>
          </Box>
        )}
      </Paper>
    )
  }
)

DeckInputSection.displayName = 'DeckInputSection'
