import { hasIncompleteLibrary } from '../utils/manaAssessment'
import { ShareContext } from '../components/analyzer/ShareContext'
import { ANALYZER_TABS } from '../data/analyzerTabs'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import AssessmentIcon from '@mui/icons-material/Assessment'
import CasinoIcon from '@mui/icons-material/Casino'
import DownloadIcon from '@mui/icons-material/Download'
import FunctionsIcon from '@mui/icons-material/Functions'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import TerrainIcon from '@mui/icons-material/Terrain'
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  Paper,
  Snackbar,
  Tab,
  Tabs,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { AnalyzerSkeleton } from '../components/analyzer/AnalyzerSkeleton'
import { DeckInputSection } from '../components/analyzer/DeckInputSection'
import { computeColorDeltas, summarizeColorDeltas } from '../components/analyzer/karstenDeltas'
import { QuickVerdict } from '../components/analyzer/QuickVerdict'
import { TabPanel } from '../components/analyzer/TabPanel'
import { ErrorBoundary } from '../components/common/ErrorBoundary'
import { DecisionFeedback } from '../components/feedback/DecisionFeedback'
import { SEO } from '../components/common/SEO'
import { useAcceleration } from '../contexts/accelerationState'
import { SAMPLE_DECKS } from '../data/sampleDecks'
import { CARD_SERVICE_DOWN, CardServiceError, HttpTimeoutError } from '../services/http'
import { PrivacyStorage } from '../lib/privacy'
import { version } from '../../package.json'
import { reportAnalysisCompleted } from '../services/analysisMetrics'
import { AnalysisCancelledError, DeckAnalyzer, type DeckCard } from '../services/deckAnalyzer'
import { AppDispatch, persistor, RootState } from '../store'
import {
  clearAnalyzer,
  hideSnackbar,
  invalidateAnalysis,
  setActiveTab,
  setAnalysisResult,
  setDeckList,
  setDeckName,
  setIsAnalyzing,
  setIsDeckMinimized,
  showSnackbar,
  type DeckRevision,
} from '../store/slices/analyzerSlice'
import { deckColors } from '../utils/deckColors'
import { detectDeckFormatFamily } from '../utils/deckFormat'
import { buildShareUrl, parseShareParams } from '../utils/urlCodec'
import { T, useI18n, msg, msgf } from '../i18n'
import { COLOR_NAMES, type WUBRGColor } from '../constants/manaColors'
import { deckNameText } from '../utils/deckNameText'

// Audit fix perf (2026-04-13): lazy-load PrivacySettings to drop ~14 KB gzip
// from the first AnalyzerPage paint (DOMPurify ships inside this component).
const CompareChange = React.lazy(() =>
  import('../components/analyzer/CompareChange').then((m) => ({ default: m.CompareChange }))
)
const PrivacySettings = React.lazy(() => import('../components/PrivacySettings'))

// Lazy-loaded tabs (only loaded when selected)
const CastabilityTab = React.lazy(() =>
  import('../components/analyzer/CastabilityTab').then((m) => ({ default: m.CastabilityTab }))
)
const MulliganTab = React.lazy(() =>
  import('../components/analyzer/MulliganTab').then((m) => ({ default: m.MulliganTab }))
)
const AnalysisTab = React.lazy(() =>
  import('../components/analyzer/AnalysisTab').then((m) => ({ default: m.AnalysisTab }))
)
const ManabaseFullTab = React.lazy(() =>
  import('../components/analyzer/ManabaseFullTab').then((m) => ({ default: m.ManabaseFullTab }))
)
const ManaBlueprint = React.lazy(() => import('../components/export/ManaBlueprint'))
// Lazy-load Onboarding (includes react-joyride ~50KB)
const Onboarding = React.lazy(() => import('../components/Onboarding'))

// Default fallback for ?sample=1 (back-compat) and the main CTA from home.
const SAMPLE_DECK = SAMPLE_DECKS.midrange.list

const AnalyzerPage: React.FC = () => {
  const i18n = useI18n()
  const { t, tn, tm, href } = i18n
  // Read when an analysis ends. A dependency would restart the work when the language changes.
  const i18nRef = useRef(i18n)
  i18nRef.current = i18n

  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  const isSmallMobile = useMediaQuery('(max-width:375px)')

  // Redux state
  const dispatch = useDispatch<AppDispatch>()
  const analyzerStore = useStore<RootState>()
  const {
    deckList,
    deckName,
    analysisResult,
    analyzedDeck,
    isAnalyzing,
    isDeckMinimized,
    activeTab,
    snackbar,
  } = useSelector((state: RootState) => state.analyzer)

  // Commander preset state — set when arriving via /analyzer?format=commander
  // (the CTA from the Library's Commander Pod track). Drives a persistent
  // info banner so Thibault sees the preset is actually active, and auto-
  // loads the Atraxa EDH sample if no deck is in state yet.
  const shareLinkInput = useRef<HTMLInputElement>(null)
  const [shareFallback, setShareFallback] = useState<{ deck: DeckRevision; url: string } | null>(
    null
  )
  const [multiplayer, setMultiplayer] = useState(false)
  const [curveRequested, setCurveRequested] = useState(false)
  const focusCurve = useCallback((heading: HTMLElement | null) => {
    if (!heading) return
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'start' })
    setCurveRequested(false)
  }, [])
  const [compareOpen, setCompareOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  // Examples and shared links open on their result, without another click.
  const [pendingExample, setPendingExample] = useState<string | null>(null)
  // Someone else's deck is shown, not added to My Analyses. Analyzing it again saves it.
  const [pendingShared, setPendingShared] = useState(false)
  const [hasAnalyzed, setHasAnalyzed] = useState(false)
  const [focusDeckEditor, setFocusDeckEditor] = useState(false)
  const [commanderPreset, setCommanderPreset] = useState(false)
  const commanderCount =
    analysisResult?.cards?.reduce(
      (count: number, c: DeckCard) => count + (c.isCommander && !c.isSideboard ? c.quantity : 0),
      0
    ) ?? 0
  const [exactExample, setExactExample] = useState(false)
  const { suggestFromDeckSize, unlockFormatAuto } = useAcceleration()

  // Banner flag in sessionStorage survives React 18 Strict Mode remount after
  // replaceState clears ?sample=edh / ?format=commander. Deck list lives in
  // Redux; only the local `commanderPreset` boolean needs this bridge.
  const COMMANDER_PRESET_KEY = 'manatuner-commander-preset'

  const clearCommanderPresetFlag = useCallback(() => {
    try {
      sessionStorage.removeItem(COMMANDER_PRESET_KEY)
    } catch {
      /* private mode */
    }
  }, [])

  const markCommanderPreset = useCallback(() => {
    try {
      sessionStorage.setItem(COMMANDER_PRESET_KEY, '1')
    } catch {
      /* private mode */
    }
    setCommanderPreset(true)
  }, [])

  const openSharedDeck = useCallback(() => {
    const shared = parseShareParams((message) =>
      dispatch(showSnackbar({ message, severity: 'error' }))
    )
    if (!shared?.deckList) return
    setCommanderPreset(false)
    clearCommanderPresetFlag()
    dispatch(setDeckList(shared.deckList))
    dispatch(setDeckName(shared.deckName))
    if (shared.tab > 0) dispatch(setActiveTab(shared.tab))
    // The person who receives a link came for the result, not for a form to submit.
    setPendingShared(true)
    setPendingExample(shared.deckList)
    window.history.replaceState({}, '', window.location.pathname)
  }, [clearCommanderPresetFlag, dispatch])

  // A link pasted in a tab already on this page only changes the fragment: nothing reloads.
  useEffect(() => {
    window.addEventListener('hashchange', openSharedDeck)
    return () => window.removeEventListener('hashchange', openSharedDeck)
  }, [openSharedDeck])

  // URL share: hydrate deck from URL params on mount (once).
  // Also handles ?sample=1 shortcut from HomePage to auto-load the sample
  // deck (Léo friction fix — no decklist-pasting required on first visit).
  const hydratedRef = useRef(false)
  useEffect(() => {
    // Always restore banner after Strict Mode remount (even if hydrate already ran
    // on the previous mount instance — that instance's local state is gone).
    try {
      if (sessionStorage.getItem(COMMANDER_PRESET_KEY) === '1') {
        setCommanderPreset(true)
      }
    } catch {
      /* private mode */
    }

    if (hydratedRef.current) return
    hydratedRef.current = true

    const params = new URLSearchParams(window.location.search)

    // ?format=commander → Library → Analyzer handoff. Auto-load the Atraxa
    // EDH sample and flag the session as "Commander preset active" so the
    // banner sticks around until a different sample is chosen. This honors
    // the contract Thibault expects when clicking the Library CTA: the
    // Analyzer DOES know it's analyzing Commander, not a 60-card default.
    const formatParam = params.get('format')
    if (formatParam === 'commander') {
      markCommanderPreset()
      unlockFormatAuto()
      suggestFromDeckSize(100)
      const sample = SAMPLE_DECKS.edh
      if (sample) {
        dispatch(setDeckList(sample.list))
        dispatch(setDeckName(''))
        setPendingExample(sample.list)
      }
      window.history.replaceState({}, '', window.location.pathname)
      return
    }

    // ?sample=1 → default sample (back-compat with HomePage link).
    // ?sample=aggro|control|midrange|edh|limited → specific archetype sample.
    const sampleParam = params.get('sample')
    if (sampleParam) {
      const sample = sampleParam === '1' ? SAMPLE_DECKS.midrange : SAMPLE_DECKS[sampleParam]
      if (sample) {
        setExactExample(sampleParam === 'exact')
        dispatch(setActiveTab(0))
        dispatch(setDeckList(sample.list))
        dispatch(setDeckName(''))
        setPendingExample(sample.list)
        unlockFormatAuto()
        if (sampleParam === 'edh') {
          markCommanderPreset()
          suggestFromDeckSize(100)
        } else if (sampleParam === 'limited') {
          clearCommanderPresetFlag()
          setCommanderPreset(false)
          suggestFromDeckSize(40)
        } else {
          clearCommanderPresetFlag()
          setCommanderPreset(false)
          suggestFromDeckSize(60)
        }
        window.history.replaceState({}, '', window.location.pathname)
        return
      }
    }

    openSharedDeck()
  }, [
    dispatch,
    openSharedDeck,
    unlockFormatAuto,
    suggestFromDeckSize,
    markCommanderPreset,
    clearCommanderPresetFlag,
  ])

  const handleShare = async (tab = activeTab) => {
    if (!analyzedDeck?.deckList) return
    const url = buildShareUrl({ ...analyzedDeck, tab, path: href('/analyzer') })
    if (!url) return
    const isCurrent = () => analyzerStore.getState().analyzer.analyzedDeck === analyzedDeck
    try {
      await navigator.clipboard.writeText(url)
      if (isCurrent()) {
        setShareFallback(null)
        dispatch(
          showSnackbar({
            message: msg('Share link copied — paste in Discord (link includes your deck)'),
            severity: 'success',
          })
        )
      }
    } catch {
      if (isCurrent()) setShareFallback({ deck: analyzedDeck, url })
    }
  }

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setCurveRequested(false)
    dispatch(setActiveTab(newValue))
  }

  // Karsten verdict rollup for the Manabase tab badge — surfaces color
  // shortfalls on the tab label itself so Sarah doesn't have to click
  // Manabase and scroll to discover she's short on a color.
  const manabaseVerdict = useMemo(() => {
    if (!analysisResult) return null
    const deltas = computeColorDeltas(analysisResult)
    if (deltas.length === 0) return null
    return summarizeColorDeltas(deltas)
  }, [analysisResult])

  // Controller identity owns every effect, even when a service ignores abort.
  const analyzeAbortRef = useRef<AbortController | null>(null)

  const cancelAnalysis = useCallback(() => {
    const controller = analyzeAbortRef.current
    // Invalidate ownership before notifying the transport.
    analyzeAbortRef.current = null
    controller?.abort()
    dispatch(setIsAnalyzing(false))
  }, [dispatch])

  // Leaving the route cancels pending work; the persisted draft is retained.
  useEffect(() => () => cancelAnalysis(), [cancelAnalysis])

  const handleDeckListEdit = useCallback(() => {
    cancelAnalysis()
    dispatch(invalidateAnalysis())
    setCompareOpen(false)
  }, [cancelAnalysis, dispatch])

  const handleDeckListChange = useCallback(
    (value: string) => {
      dispatch(setDeckList(value))
    },
    [dispatch]
  )

  const flushDraftPersistence = useCallback(() => {
    void persistor.flush()
  }, [])

  const handleAnalyze = useCallback(
    async (listOverride?: string, save = true) => {
      if (listOverride !== undefined) dispatch(setDeckList(listOverride))
      flushDraftPersistence()
      const { deckList: draft, deckName: name, deckRevision } = analyzerStore.getState().analyzer
      const submittedDeck: DeckRevision = {
        revision: deckRevision,
        deckList: draft.trim(),
        deckName: name,
      }
      if (!submittedDeck.deckList) return

      analyzeAbortRef.current?.abort()
      const abortController = new AbortController()
      analyzeAbortRef.current = abortController
      const ownsAnalysis = () =>
        analyzeAbortRef.current === abortController &&
        !abortController.signal.aborted &&
        analyzerStore.getState().analyzer.deckRevision === submittedDeck.revision

      setCompareOpen(false)
      setCurveRequested(false)
      setMultiplayer(false)
      dispatch(setIsAnalyzing(true))

      try {
        const result = await DeckAnalyzer.analyzeDeck(submittedDeck.deckList, {
          signal: abortController.signal,
        })
        if (!ownsAnalysis()) return
        // P1-9: auto Format from main deck size (exclude sideboard so 60+15 ≠ 75)
        const mainSize =
          result?.cards?.filter((c) => !c.isSideboard).reduce((s, c) => s + (c.quantity || 1), 0) ||
          result?.totalCards
        if (mainSize && mainSize > 0) {
          suggestFromDeckSize(mainSize, result.standardLegal)
          if (
            detectDeckFormatFamily(mainSize) === 'edh' ||
            result.cards.some((c) => c.isCommander && !c.isSideboard)
          ) {
            markCommanderPreset()
          }
        }
        // Generate a descriptive name from colors if user didn't set one
        const { t: translate, date } = i18nRef.current
        const activeColors = deckColors(result).map((color) =>
          translate(COLOR_NAMES[color as WUBRGColor])
        )
        const colorLabel =
          // i18n-ignore: « Deck » is the same word in both languages
          activeColors.length > 0 ? `${activeColors.length}C ${activeColors.join('/')}` : 'Deck'
        const resultName = submittedDeck.deckName.trim()
          ? submittedDeck.deckName
          : (Object.values(SAMPLE_DECKS).find(
              (sample) => sample.list.trim() === submittedDeck.deckList
            )?.name ?? `${colorLabel} - ${date(new Date())}`)
        const resultDeck = { ...submittedDeck, deckName: resultName }
        dispatch(setAnalysisResult(result, resultDeck))
        setHasAnalyzed(true)
        void reportAnalysisCompleted()

        // Auto-minimize deck on mobile to show results
        if (isMobile) {
          dispatch(setIsDeckMinimized(true))
        }

        // P2-11: move focus to verdict for keyboard / SR users after analysis
        requestAnimationFrame(() => {
          if (!ownsAnalysis()) return
          const el = document.getElementById('quick-verdict')
          if (!el) return
          if (typeof el.focus === 'function') {
            el.focus({ preventScroll: false })
          }
          if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
          }
        })

        if (!save) return
        // Auto-save to PrivacyStorage
        try {
          PrivacyStorage.saveAnalysis({
            deckName: resultDeck.deckName,
            deckList: resultDeck.deckList,
            analysis: result,
            consistency: result.consistency,
          })
        } catch (saveErr) {
          // Auto-save failed (most likely quota exceeded). Warn the user
          // — silently losing history is worse than a polite message.
          const warning =
            saveErr instanceof Error && saveErr.name === 'QuotaExceededError'
              ? msg(
                  'Browser storage full. Analysis shown but not saved to history. Clear old analyses in Privacy Settings.'
                )
              : saveErr instanceof Error
                ? saveErr.message
                : msg('Could not save analysis to local history.')
          dispatch(showSnackbar({ message: warning, severity: 'warning' }))
        }
      } catch (error) {
        // Superseded by a newer Analyze click — leave UI as-is (T06)
        if (!ownsAnalysis() || error instanceof AnalysisCancelledError) {
          return
        }
        dispatch(setAnalysisResult(null))
        // Surface a more helpful error message when possible.
        const rawMessage = error instanceof Error ? error.message : ''
        const serviceDown = error instanceof CardServiceError || error instanceof HttpTimeoutError
        const userMessage = serviceDown
          ? CARD_SERVICE_DOWN
          : rawMessage
            ? msgf(
                'Failed to analyze deck: {rawMessage}. Use one quantity and card name per line, then retry.',
                { rawMessage }
              )
            : msg('Failed to analyze deck. Please check the format and try again.')
        dispatch(
          showSnackbar({
            message: userMessage,
            severity: 'error',
          })
        )
      } finally {
        // Only clear analyzing if this controller is still the active one
        if (ownsAnalysis()) {
          dispatch(setIsAnalyzing(false))
        }
      }
    },
    [
      analyzerStore,
      dispatch,
      flushDraftPersistence,
      suggestFromDeckSize,
      markCommanderPreset,
      isMobile,
    ]
  )
  useEffect(() => {
    if (pendingExample === null) return
    setPendingExample(null)
    setPendingShared(false)
    void handleAnalyze(pendingExample, !pendingShared)
  }, [pendingExample, pendingShared, handleAnalyze])

  const handleClear = useCallback(() => {
    setExactExample(false)
    cancelAnalysis()
    setCompareOpen(false)
    setCommanderPreset(false)
    clearCommanderPresetFlag()
    dispatch(clearAnalyzer())
    dispatch(
      showSnackbar({
        message: msg('Interface cleared. Ready for a new deck analysis.'),
        severity: 'info',
      })
    )
  }, [dispatch, clearCommanderPresetFlag, cancelAnalysis])

  const handleLoadSample = useCallback(() => {
    handleDeckListEdit()
    setExactExample(false)
    // Midrange 60-card sample — leave Commander mode if it was active
    setCommanderPreset(false)
    clearCommanderPresetFlag()
    dispatch(setDeckList(SAMPLE_DECK))
    dispatch(setDeckName(''))
    setPendingExample(SAMPLE_DECK)
  }, [dispatch, clearCommanderPresetFlag, handleDeckListEdit])

  const commanderBanner = commanderPreset && (
    <Alert
      severity="info"
      onClose={() => {
        setCommanderPreset(false)
        clearCommanderPresetFlag()
      }}
      closeText={t('Close')}
      sx={{
        mb: 2,
        borderWidth: 1.5,
        borderRadius: 2,
        '& .MuiAlert-message': { width: '100%' },
      }}
      data-testid="commander-preset-banner"
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {analysisResult
          ? commanderCount
            ? tn(
                'Commander · {totalCards} library cards · {n} commander',
                'Commander · {totalCards} library cards · {n} commanders',
                commanderCount,
                { totalCards: analysisResult.totalCards }
              )
            : t('Commander · {totalCards} library cards · no command zone marked', {
                totalCards: analysisResult.totalCards,
              })
          : t(
              'Commander · Mark each commander with *CMDR* or use a Commander section followed by Deck.'
            )}
      </Typography>
      <Box component="details">
        <Typography component="summary" variant="caption" sx={{ cursor: 'pointer' }}>
          {t('Commander settings and limits')}
        </Typography>
        <Typography variant="caption" display="block">
          <T>
            Commanders leave the library only when explicitly marked. Check turns 4–8 first. Playing
            in a pod? Select the turn-one draw in Castability and enable Multiplayer in Mulligan.
            Duel settings remain available. Color identity limits which cards may go in the deck. A
            zone count cannot establish legality.{' '}
            <Box
              component="a"
              href={href('/guide#commander')}
              sx={{ color: 'inherit', fontWeight: 600 }}
            >
              Guide: Commander
            </Box>
          </T>
        </Typography>
      </Box>
    </Alert>
  )

  // Our own names follow the language. A name typed by the player is shown as it is.
  const shownName = deckNameText(analyzedDeck?.deckName ?? '', i18n)

  return (
    <>
      <SEO
        title={t('MTG Deck Analyzer & Mana Curve Calculator | ManaTuner')}
        description={t(
          'Paste an MTG decklist to see your mana curve and estimate mana for each spell by turn. Test land swaps, ramp and mulligans. Free, no account needed.'
        )}
        path="/analyzer"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          '@id': 'https://www.manatuner.app/analyzer#software',
          name: t('ManaTuner Deck Analyzer'),
          url: 'https://www.manatuner.app' + href('/analyzer'),
          applicationCategory: 'UtilityApplication',
          applicationSubCategory: t('Mana Base Analyzer'),
          operatingSystem: t('Any (browser-based)'),
          browserRequirements: t('Requires a modern browser with JavaScript enabled'),
          description: t(
            'Interactive MTG deck analyzer. Paste any decklist (MTGO, MTGA, Moxfield) and get default castability estimates per spell, turn by turn. Exact modes cover only their stated supported model.'
          ),
          featureList: [
            t('Castability analysis with P1/P2 probabilities'),
            t('Post-board sideboard swap editor'),
            t('Monte Carlo mulligan simulation (10,000 hands)'),
            t('Turn-by-turn color requirement probabilities'),
            t('Export blueprint as PNG, PDF, JSON or CSV'),
          ],
          isPartOf: { '@id': 'https://www.manatuner.app/#software' },
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
          },
          author: { '@id': 'https://www.manatuner.app/#author' },
          publisher: { '@id': 'https://www.manatuner.app/#organization' },
          isAccessibleForFree: true,
          license: 'https://opensource.org/licenses/MIT',
        }}
      />
      {tourOpen && !analysisResult && (
        <React.Suspense fallback={null}>
          <Onboarding onFinish={() => setTourOpen(false)} />
        </React.Suspense>
      )}
      <Container
        maxWidth="xl"
        sx={{
          py: isSmallMobile ? 1 : 2,
          px: isSmallMobile ? 0.5 : isMobile ? 1 : 3,
          width: '100%',
          maxWidth: '100% !important',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          margin: '0 auto',
          position: 'relative',
        }}
      >
        {exactExample && (
          <Alert severity="info" sx={{ mb: 2 }}>
            {t(
              'Synthetic model fixture: 24 Plains / 36 Savannah Lions demonstrates a supported exact calculation. This is not a tournament-legal decklist.'
            )}
          </Alert>
        )}

        {/* Commander preset banner — shown whenever the user arrived via
            /analyzer?format=commander (Library → Analyzer handoff) OR loaded
            the ?sample=edh deck. Tells Thibault the Analyzer knows it's
            looking at a Commander deck: n=100, singleton-aware, EDH-widened
            tier bands downstream in QuickVerdict. Can be dismissed with the
            Clear button. */}
        {!analysisResult && commanderBanner}
        {/* Header - Hidden when analysis is displayed */}
        {!analysisResult && (
          <Box sx={{ mb: isMobile ? 3 : 4, textAlign: 'center' }}>
            <Typography
              variant={isMobile ? 'h4' : 'h3'}
              component="h1"
              gutterBottom
              sx={{
                fontWeight: 800,
                fontSize: isMobile ? '1.8rem' : '2.5rem',
                background: 'none',
                color: 'text.primary',
                WebkitTextFillColor: 'currentColor',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
              }}
            >
              <AnalyticsIcon
                sx={{
                  fontSize: isMobile ? 32 : 44,
                  color: '#1976d2',
                }}
              />
              {t('MTG Deck Analyzer')}
            </Typography>
            <Typography
              variant={isMobile ? 'body1' : 'h6'}
              color="text.secondary"
              sx={{
                fontSize: isMobile ? '0.95rem' : '1.1rem',
                px: isMobile ? 1 : 0,
                maxWidth: 600,
                mx: 'auto',
                mb: 2,
              }}
            >
              <T>
                Paste your list, or open an example to see a result right away.{' '}
                <Box
                  component="button"
                  type="button"
                  onClick={() => setTourOpen(true)}
                  sx={{
                    border: 0,
                    p: 0,
                    font: 'inherit',
                    background: 'none',
                    color: 'primary.main',
                    textDecoration: 'underline',
                    cursor: 'pointer',
                  }}
                >
                  Show me how
                </Box>
              </T>
            </Typography>

            {/* Feature Tags */}
            <Box
              sx={{
                display: { xs: 'none', md: 'flex' },
                gap: 1,
                justifyContent: 'center',
                flexWrap: 'wrap',
              }}
            >
              <Chip
                icon={<ShowChartIcon />}
                label={t(ANALYZER_TABS[0])}
                size="small"
                sx={{
                  bgcolor: '#e3f2fd',
                  color: '#1565c0',
                  fontWeight: 600,
                  '& .MuiChip-icon': { color: '#1565c0' },
                }}
              />
              <Chip
                icon={<CasinoIcon />}
                label={t('Mulligan Sim')}
                size="small"
                sx={{
                  bgcolor: '#f3e5f5',
                  color: '#7b1fa2',
                  fontWeight: 600,
                  '& .MuiChip-icon': { color: '#7b1fa2' },
                }}
              />
              <Chip
                icon={<FunctionsIcon />}
                label={t('Karsten Math')}
                size="small"
                sx={{
                  bgcolor: '#fff3e0',
                  color: '#a63b00',
                  fontWeight: 600,
                  '& .MuiChip-icon': { color: '#a63b00' },
                }}
              />
            </Box>
          </Box>
        )}

        {/* Compact deck bar when minimized */}
        {analysisResult && isDeckMinimized && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              px: { xs: 0.5, sm: 1 },
              pb: 1,
            }}
          >
            <Typography variant="body2" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              <strong>{shownName || t('Your deck')}</strong> ·{' '}
              {t('{cards} library cards, {lands} lands', {
                cards: analysisResult.totalCards,
                lands: analysisResult.totalLands,
              })}
            </Typography>
            <Button
              type="button"
              variant="outlined"
              aria-expanded={false}
              aria-controls="deck-editor"
              onClick={() => {
                setFocusDeckEditor(true)
                dispatch(setIsDeckMinimized(false))
              }}
              size="small"
              sx={{
                flex: 'none',
                '&:focus-visible': { outline: '3px solid #1565c0', outlineOffset: '3px' },
              }}
            >
              {t('Edit Deck')}
            </Button>
          </Box>
        )}

        <Grid
          container
          spacing={isSmallMobile || (analysisResult && isDeckMinimized) ? 1 : isMobile ? 2 : 4}
          sx={{
            width: '100%',
            maxWidth: '100%',
            margin: 0,
            overflowX: 'hidden',
            boxSizing: 'border-box',
            '& .MuiGrid-item': {
              paddingLeft: isSmallMobile ? '4px !important' : undefined,
              paddingTop: isSmallMobile ? '4px !important' : undefined,
              maxWidth: '100%',
              boxSizing: 'border-box',
            },
          }}
        >
          {/* Input Section - Hidden when minimized */}
          <Grid
            item
            xs={12}
            lg={isMobile ? 12 : 6}
            id="deck-editor"
            hidden={Boolean(analysisResult && isDeckMinimized)}
            sx={{ display: analysisResult && isDeckMinimized ? 'none' : undefined }}
          >
            {!(analysisResult && isDeckMinimized) && (
              <DeckInputSection
                autoFocusDeckList={focusDeckEditor}
                deckList={deckList}
                deckName={deckName}
                exampleName={deckNameText(
                  Object.values(SAMPLE_DECKS).find((sample) => sample.list === deckList)?.name ??
                    '',
                  i18n
                )}
                setDeckList={handleDeckListChange}
                onDeckListEdit={() => {
                  setExactExample(false)
                  setCommanderPreset(false)
                  clearCommanderPresetFlag()
                  handleDeckListEdit()
                }}
                onPageHide={flushDraftPersistence}
                setDeckName={(value: string) => {
                  handleDeckListEdit()
                  dispatch(setDeckName(value))
                }}
                isAnalyzing={isAnalyzing}
                analysisResult={analysisResult}
                isDeckMinimized={isDeckMinimized}
                setIsDeckMinimized={(value: boolean) => dispatch(setIsDeckMinimized(value))}
                onAnalyze={handleAnalyze}
                onClear={handleClear}
                onLoadSample={handleLoadSample}
                isMobile={isMobile}
                isSmallMobile={isSmallMobile}
              />
            )}
          </Grid>

          {/* Results Section - Full width when minimized */}
          <Grid item xs={12} lg={analysisResult && isDeckMinimized ? 12 : isMobile ? 12 : 6}>
            <Paper
              sx={{
                p: isSmallMobile ? 1.25 : isMobile ? 2 : 3,
                minHeight: isMobile ? 400 : 600,
                transition: 'all 0.3s ease-in-out',
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
              }}
            >
              {!isAnalyzing && Boolean(analysisResult?.inputWarnings?.length) && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <Box component="ul" sx={{ m: 0, pl: 2 }}>
                    {analysisResult?.inputWarnings?.map((warning: string, index: number) => (
                      <li key={index}>{tm(warning)}</li>
                    ))}
                  </Box>
                </Alert>
              )}
              {isAnalyzing ? (
                <Box role="status" aria-live="polite">
                  <Typography variant="body2">
                    {t('Checking cards and calculating mana access. Edit the list to cancel.')}
                  </Typography>
                  <AnalyzerSkeleton variant="results" />
                </Box>
              ) : !analysisResult ? (
                <Box
                  sx={{
                    textAlign: 'center',
                    py: isMobile ? 6 : 10,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 2,
                  }}
                >
                  <Box
                    sx={{
                      width: 100,
                      height: 100,
                      borderRadius: '50%',
                      background: `linear-gradient(135deg, ${theme.palette.info.light}40 0%, ${theme.palette.secondary.light}40 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 1,
                    }}
                  >
                    <AssessmentIcon
                      sx={{
                        fontSize: isMobile ? 48 : 56,
                        color: '#9e9e9e',
                      }}
                    />
                  </Box>
                  <Typography
                    variant={isMobile ? 'body1' : 'h6'}
                    color="text.secondary"
                    sx={{ maxWidth: 360 }}
                  >
                    <T>
                      Paste a decklist and hit <strong>Analyze</strong>.
                    </T>
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      gap: 1,
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                      mt: 2,
                    }}
                  >
                    <Chip
                      label={t(ANALYZER_TABS[0])}
                      size="small"
                      sx={{ bgcolor: '#e3f2fd', color: '#1565c0' }}
                    />
                    <Chip
                      label={t(ANALYZER_TABS[2])}
                      size="small"
                      sx={{ bgcolor: '#f3e5f5', color: '#7b1fa2' }}
                    />
                    <Chip
                      label={t(ANALYZER_TABS[3])}
                      size="small"
                      sx={{ bgcolor: '#e8f5e9', color: '#1b5e20' }}
                    />
                  </Box>
                </Box>
              ) : (
                <div data-testid="analysis-results">
                  {compareOpen && (
                    <Suspense fallback={<Typography>{t('Loading comparison…')}</Typography>}>
                      <CompareChange
                        result={analysisResult}
                        name={shownName}
                        deckList={analyzedDeck?.deckList}
                        onClose={() => setCompareOpen(false)}
                      />
                    </Suspense>
                  )}
                  {/* The answer comes first: verdict, then the one list of spells in Castability. */}
                  <QuickVerdict
                    analysisResult={analysisResult}
                    manabaseVerdict={manabaseVerdict}
                    onCompare={() => setCompareOpen(true)}
                    onShare={() => void handleShare()}
                    onReviewManabase={() => dispatch(setActiveTab(3))}
                    onViewCurve={
                      hasIncompleteLibrary(analysisResult)
                        ? undefined
                        : () => {
                            setCurveRequested(true)
                            dispatch(setActiveTab(1))
                          }
                    }
                    onRetry={
                      analysisResult.cards?.some(
                        (card: DeckCard) => card.resolution === 'unavailable'
                      )
                        ? () => void handleAnalyze()
                        : undefined
                    }
                  />
                  {!isDeckMinimized && !isMobile && (
                    <Chip
                      label={t('Expand full width')}
                      size="small"
                      clickable
                      sx={{ mb: 1 }}
                      onClick={() => dispatch(setIsDeckMinimized(true))}
                    />
                  )}
                  {/* Tabs with improved styling */}
                  <Tabs
                    value={activeTab}
                    onChange={handleTabChange}
                    variant="scrollable"
                    scrollButtons="auto"
                    allowScrollButtonsMobile
                    aria-label={t('Analysis results tabs')}
                    sx={{
                      mb: isMobile ? 0.5 : 1,
                      // P2-5: scroll-snap tabs on narrow screens
                      scrollPaddingInline: 8,
                      '& .MuiTabs-scroller': {
                        scrollSnapType: { xs: 'x mandatory', sm: 'none' },
                      },
                      '& .MuiTab-root': {
                        fontSize: isSmallMobile ? '0.75rem' : isMobile ? '0.85rem' : '0.95rem',
                        fontWeight: 600,
                        textTransform: 'none',
                        minHeight: 48,
                        borderRadius: '8px 8px 0 0',
                        transition: 'all 0.2s ease',
                        scrollSnapAlign: { xs: 'start', sm: 'none' },
                        '&:hover': {
                          bgcolor: 'action.hover',
                        },
                        '&.Mui-selected': {
                          color: 'primary.main',
                        },
                      },
                      '& .MuiTabs-indicator': {
                        height: 3,
                        borderRadius: '3px 3px 0 0',
                        background: 'linear-gradient(90deg, #1976d2 0%, #9c27b0 100%)',
                      },
                    }}
                  >
                    <Tab
                      icon={<ShowChartIcon sx={{ fontSize: 18 }} />}
                      iconPosition="start"
                      label={t(ANALYZER_TABS[0])}
                      aria-label={t('Castability - Spell casting probabilities')}
                      id="analyzer-tab-0"
                      aria-controls="analyzer-tabpanel-0"
                      data-testid="tab-castability"
                    />
                    <Tab
                      icon={<AnalyticsIcon sx={{ fontSize: 18 }} />}
                      iconPosition="start"
                      label={t(ANALYZER_TABS[1])}
                      aria-label={t('Analysis - Detailed spell analysis')}
                      id="analyzer-tab-1"
                      aria-controls="analyzer-tabpanel-1"
                      data-testid="tab-analysis"
                    />
                    <Tab
                      icon={<CasinoIcon sx={{ fontSize: 18 }} />}
                      iconPosition="start"
                      label={t(ANALYZER_TABS[2])}
                      aria-label={t('Mulligan - Hand simulation and strategy')}
                      id="analyzer-tab-2"
                      aria-controls="analyzer-tabpanel-2"
                      data-testid="tab-mulligan"
                    />
                    <Tab
                      icon={<TerrainIcon sx={{ fontSize: 18 }} />}
                      iconPosition="start"
                      label={
                        <Box
                          sx={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.75,
                          }}
                        >
                          <span>{t(ANALYZER_TABS[3])}</span>
                          {manabaseVerdict && manabaseVerdict.verdict !== 'ok' && (
                            <Box
                              component="span"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                minWidth: 18,
                                height: 18,
                                px: 0.6,
                                borderRadius: 9,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                lineHeight: 1,
                                color: 'white',
                                bgcolor:
                                  manabaseVerdict.verdict === 'short' ? '#d32f2f' : '#ed6c02',
                              }}
                              title={
                                manabaseVerdict.verdict === 'short'
                                  ? t('{shortCount} color(s) short of Karsten targets', {
                                      shortCount: manabaseVerdict.shortCount,
                                    })
                                  : t('{warnCount} color(s) close to Karsten targets', {
                                      warnCount: manabaseVerdict.warnCount,
                                    })
                              }
                              aria-label={
                                manabaseVerdict.verdict === 'short'
                                  ? t('{shortCount} colors short', {
                                      shortCount: manabaseVerdict.shortCount,
                                    })
                                  : t('{warnCount} colors close to limit', {
                                      warnCount: manabaseVerdict.warnCount,
                                    })
                              }
                            >
                              {manabaseVerdict.verdict === 'short'
                                ? manabaseVerdict.shortCount
                                : manabaseVerdict.warnCount}
                            </Box>
                          )}
                          {manabaseVerdict && manabaseVerdict.verdict === 'ok' && (
                            <Box
                              component="span"
                              sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: 14,
                                height: 14,
                                borderRadius: '50%',
                                fontSize: '0.6rem',
                                fontWeight: 700,
                                lineHeight: 1,
                                color: 'white',
                                bgcolor: '#2e7d32',
                              }}
                              aria-label={t('All colors meet Karsten targets')}
                            >
                              ✓
                            </Box>
                          )}
                        </Box>
                      }
                      aria-label={
                        manabaseVerdict?.verdict === 'short'
                          ? t('Manabase — {shortCount} colors short of Karsten targets', {
                              shortCount: manabaseVerdict.shortCount,
                            })
                          : manabaseVerdict?.verdict === 'warn'
                            ? t('Manabase — {warnCount} colors close to target', {
                                warnCount: manabaseVerdict.warnCount,
                              })
                            : t('Manabase - Land breakdown')
                      }
                      id="analyzer-tab-3"
                      aria-controls="analyzer-tabpanel-3"
                      data-testid="tab-manabase"
                    />
                    <Tab
                      icon={<DownloadIcon sx={{ fontSize: 18 }} />}
                      iconPosition="start"
                      label={t(ANALYZER_TABS[4])}
                      aria-label={t('Blueprint - Export analysis as PNG, PDF, JSON or CSV')}
                      id="analyzer-tab-4"
                      aria-controls="analyzer-tabpanel-4"
                      data-testid="tab-blueprint"
                    />
                  </Tabs>

                  <>
                    <TabPanel value={activeTab} index={0}>
                      <ErrorBoundary label="AnalyzerTab.Castability">
                        <CastabilityTab
                          multiplayer={multiplayer}
                          setMultiplayer={setMultiplayer}
                          analysisResult={analysisResult}
                          initialModel={exactExample ? 'exact' : 'estimate'}
                        />
                      </ErrorBoundary>
                    </TabPanel>

                    <TabPanel value={activeTab} index={1}>
                      <ErrorBoundary label="AnalyzerTab.Analysis">
                        <AnalysisTab
                          curveRef={curveRequested ? focusCurve : undefined}
                          analysisResult={analysisResult}
                          isMobile={isMobile}
                          cards={analysisResult.cards}
                        />
                      </ErrorBoundary>
                    </TabPanel>

                    <TabPanel value={activeTab} index={2}>
                      <ErrorBoundary label="AnalyzerTab.Mulligan">
                        <MulliganTab
                          multiplayer={multiplayer}
                          setMultiplayer={setMultiplayer}
                          cards={analysisResult.cards || []}
                          isMobile={isMobile}
                        />
                      </ErrorBoundary>
                    </TabPanel>

                    <TabPanel value={activeTab} index={3}>
                      <ErrorBoundary label="AnalyzerTab.Manabase">
                        <ManabaseFullTab
                          deckList={analyzedDeck?.deckList ?? ''}
                          analysisResult={analysisResult}
                          isMobile={isMobile}
                          isSmallMobile={isSmallMobile}
                          onCopyLink={() => void handleShare(3)}
                        />
                      </ErrorBoundary>
                    </TabPanel>

                    <TabPanel value={activeTab} index={4}>
                      <ErrorBoundary label="AnalyzerTab.Blueprint">
                        <ManaBlueprint
                          analysisResult={analysisResult}
                          deckName={shownName || t('Unnamed Deck')}
                        />
                      </ErrorBoundary>
                    </TabPanel>
                  </>
                  <Box sx={{ mt: 3 }}>
                    {commanderBanner}
                    <ShareContext result={analysisResult} name={shownName} />
                    {/* P3-7: engine provenance for screenshots / Discord debates */}
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      display="block"
                      data-testid="engine-stamp"
                    >
                      ManaTuner v{version} · {t('joint land payment · Karsten tables · ramp K=3')}
                    </Typography>
                  </Box>
                  {import.meta.env.VITE_FEEDBACK_ENABLED && hasAnalyzed && <DecisionFeedback />}
                </div>
              )}
            </Paper>
          </Grid>
        </Grid>

        {/* Privacy Settings (lazy-loaded — see import comment above) */}
        <Box sx={{ mt: 4 }}>
          <Suspense fallback={null}>
            <PrivacySettings />
          </Suspense>
        </Box>

        {shareFallback && shareFallback.deck === analyzedDeck && (
          <Dialog
            open
            fullWidth
            onClose={() => setShareFallback(null)}
            aria-labelledby="share-link-title"
            TransitionProps={{
              onEntered: () => {
                shareLinkInput.current?.focus()
                shareLinkInput.current?.select()
              },
            }}
          >
            <DialogTitle
              id="share-link-title"
              sx={{
                color: 'text.primary',
                background: 'none',
                WebkitTextFillColor: 'currentColor',
              }}
            >
              {t('Share deck')}
            </DialogTitle>
            <DialogContent>
              <TextField
                inputRef={shareLinkInput}
                fullWidth
                margin="dense"
                label={t('Share link')}
                value={shareFallback.url}
                helperText={t(
                  'Automatic copying is unavailable. Select and copy this link to share your deck.'
                )}
                InputProps={{ readOnly: true }}
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setShareFallback(null)}>{t('Close')}</Button>
            </DialogActions>
          </Dialog>
        )}

        {/* Snackbar */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={6000}
          onClose={() => dispatch(hideSnackbar())}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={() => dispatch(hideSnackbar())}
            closeText={t('Close')}
            severity={snackbar.severity}
            sx={{
              width: '100%',
              borderRadius: 2,
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}
          >
            {tm(snackbar.message)}
          </Alert>
        </Snackbar>
      </Container>
    </>
  )
}

export default AnalyzerPage
