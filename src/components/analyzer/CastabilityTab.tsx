import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import TimelineIcon from '@mui/icons-material/Timeline'
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'
import { hasVerifiedZeroPayment, isUnresolvedCard } from '../../utils/manaAssessment'
import React, { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react'
import { useAcceleration } from '../../contexts/accelerationState'
import { aggregateDeckCards } from '../../services/deckCardAggregation'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { manaProducerService, producerCacheService } from '../../services/manaProducerService'
import type { Card, ManaColor } from '../../types'
import type { ProducerInDeck, UnconditionalMultiManaGroup } from '../../types/manaProducers'
import {
  castabilityHorizon,
  commanderCaveats,
  findSingletonViolations,
  isInCastabilityHorizon,
  landCountGuidance,
} from '../../utils/deckFormat'
import { landPaymentGroups } from '../../services/castability/jointPayment'
import ManaCostRow from '../ManaCostRow'
import { CommanderIdentity } from './CommanderIdentity'
import { RampCoverage } from './RampCoverage'
import { AccelerationSettings } from './AccelerationSettings'
import { SideboardSwapEditor, type SideboardSwap } from './SideboardSwapEditor'

import {
  applySwaps,
  recipeModels,
  recipeSchema,
  readControls,
  type RecipeRow,
} from '../../utils/castabilityRecipe'
import { analysisDeckText } from '../../utils/analysisText'
import { version } from '../../../package.json'

interface CastabilityTabProps {
  multiplayer: boolean
  setMultiplayer: (value: boolean) => void
  analysisResult: AnalysisResult
  initialModel?: 'estimate' | 'exact'
}

const PaymentPolicyPanel = lazy(() => import('./PaymentPolicyPanel'))

type BoardScope = 'main' | 'postboard'

export const CastabilityTab: React.FC<CastabilityTabProps> = memo(
  ({ multiplayer, setMultiplayer, analysisResult, initialModel = 'estimate' }) => {
    // Get acceleration context
    const {
      settings,
      accelContext,
      detectedFamily,
      suggestFromDeckSize,
      setPlayDraw,
      setCustomRemovalRate,
      setFormat,
      setShowAcceleration,
    } = useAcceleration()

    // P1-8: board scope — main only vs post-board (swaps)
    const [showPolicy, setShowPolicy] = useState(false)
    const [probabilityModel, setProbabilityModel] = useState<'estimate' | 'exact'>(initialModel)
    // Goldfish is a calculation assumption, not a mutation of the user's estimate settings.
    const probabilityContext = useMemo(
      () =>
        probabilityModel === 'exact'
          ? { ...accelContext, removalRate: 0, defaultRockSurvival: 1 }
          : accelContext,
      [accelContext, probabilityModel]
    )
    const [boardScope, setBoardScope] = useState<BoardScope>('main')
    const [activeSwaps, setActiveSwaps] = useState<SideboardSwap[]>([])

    // Coalesce repeated lines in snapshots saved before analysis aggregated copies.
    const groupedCards = useMemo(
      () => aggregateDeckCards(analysisResult?.cards || []),
      [analysisResult?.cards]
    )
    const maindeckCards = useMemo(() => groupedCards.filter((c) => !c.isSideboard), [groupedCards])
    const sideboardCards = useMemo(() => groupedCards.filter((c) => c.isSideboard), [groupedCards])

    // Apply sideboard swaps only in post-board scope
    const effectiveCards = useMemo(
      () => (boardScope === 'main' ? maindeckCards : applySwaps(groupedCards, activeSwaps)),
      [boardScope, maindeckCards, groupedCards, activeSwaps]
    )

    const mainCount = useMemo(
      () => maindeckCards.reduce((s, c) => s + (c.quantity || 1), 0),
      [maindeckCards]
    )
    const sbCount = useMemo(
      () => sideboardCards.reduce((s, c) => s + (c.quantity || 1), 0),
      [sideboardCards]
    )
    // The full list identifies the format. Only its library supplies draw probabilities.
    const effectiveDeckSize = useMemo(
      () => effectiveCards.reduce((s, c) => s + (c.quantity || 1), 0),
      [effectiveCards]
    )
    const libraryCards = useMemo(
      () => effectiveCards.filter((c) => !c.isCommander),
      [effectiveCards]
    )
    const librarySize = useMemo(
      () => libraryCards.reduce((s, c) => s + (c.quantity || 1), 0),
      [libraryCards]
    )
    const effectiveLands = useMemo(
      () => libraryCards.filter((c) => c.isLand).reduce((s, c) => s + (c.quantity || 1), 0),
      [libraryCards]
    )

    const effectiveSources = useMemo(
      () =>
        Object.fromEntries(
          ['W', 'U', 'B', 'R', 'G', 'C'].map((color) => [
            color,
            libraryCards
              .filter((card) => card.isLand && card.producedMana?.includes(color as ManaColor))
              .reduce((sum, card) => sum + (card.quantity ?? 1), 0),
          ])
        ),
      [libraryCards]
    )

    // P1-9: auto format from main deck size (not main+side = 75)
    useEffect(() => {
      if (mainCount > 0) suggestFromDeckSize(mainCount)
    }, [mainCount, suggestFromDeckSize])

    // Command zone cards in effective board
    const commanderCards = useMemo(
      () => effectiveCards.filter((c) => c.isCommander && !c.isLand),
      [effectiveCards]
    )
    const commanderNames = useMemo(() => commanderCards.map((c) => c.name), [commanderCards])

    const listSize = effectiveDeckSize || mainCount || 60

    // Filter out lands; commanders first, then format horizon, then CMC
    const nonLandCards = useMemo(() => {
      const spells = effectiveCards.filter((card) => card.isLand !== true)
      if (!detectedFamily) {
        return [...spells].sort((a, b) => {
          if (!!a.isCommander !== !!b.isCommander) return a.isCommander ? -1 : 1
          return (a.cmc ?? 0) - (b.cmc ?? 0)
        })
      }
      return [...spells].sort((a, b) => {
        if (!!a.isCommander !== !!b.isCommander) return a.isCommander ? -1 : 1
        const aIn = isInCastabilityHorizon(a.cmc ?? 0, detectedFamily) ? 0 : 1
        const bIn = isInCastabilityHorizon(b.cmc ?? 0, detectedFamily) ? 0 : 1
        if (aIn !== bIn) return aIn - bIn
        return (a.cmc ?? 0) - (b.cmc ?? 0)
      })
    }, [effectiveCards, detectedFamily])

    const horizon = detectedFamily ? castabilityHorizon(detectedFamily) : null
    const horizonCount = useMemo(() => {
      if (!detectedFamily) return 0
      return nonLandCards.filter((c) => isInCastabilityHorizon(c.cmc ?? 0, detectedFamily)).length
    }, [nonLandCards, detectedFamily])

    const singletonViolations = useMemo(() => {
      if (detectedFamily !== 'edh') return []
      return findSingletonViolations(effectiveCards)
    }, [detectedFamily, effectiveCards])

    const edhCaveat = useMemo(() => {
      if (detectedFamily !== 'edh') return null
      return commanderCaveats({
        commanderNames,
        librarySize,
        listSize,
      })
    }, [detectedFamily, commanderNames, librarySize, listSize])

    const [resolvedFor, setResolvedFor] = useState<typeof libraryCards>()
    // Detect mana producers in the deck (sync seed/cache + async Scryfall fallback)
    const [producersInDeck, setProducersInDeck] = useState<ProducerInDeck[]>([])

    useEffect(() => {
      // Use effective board (main or post-board), not raw analysis list
      if (!libraryCards.length) {
        setResolvedFor(libraryCards)
        setProducersInDeck([])
        return
      }

      // Phase 1: Sync lookup from seed/cache (instant)
      const syncProducers: ProducerInDeck[] = []
      const unknownCards: { name: string; quantity: number }[] = []

      for (const card of libraryCards) {
        if (card.isLand) continue
        const cached = producerCacheService.get(card.name)
        if (cached) {
          syncProducers.push({ def: cached, copies: card.quantity || 1 })
        } else {
          unknownCards.push({ name: card.name, quantity: card.quantity || 1 })
        }
      }

      setProducersInDeck(syncProducers)
      setResolvedFor(unknownCards.length ? undefined : libraryCards)

      // Phase 2: Async Scryfall lookup for cards not in seed/cache.
      // Audit fix M1 (2026-04-13): cleanup flag + Promise.all so that fast
      // deck-switching cannot leak stale producers into the new deck's state.
      const controller = new AbortController()
      if (unknownCards.length > 0) {
        Promise.all(
          unknownCards.map((card) =>
            manaProducerService
              .getProducer(card.name, controller.signal)
              .then((def) => (def ? { def, copies: card.quantity } : null))
              .catch(() => null)
          )
        ).then((results) => {
          if (controller.signal.aborted) return
          setResolvedFor(libraryCards)
          const fresh = results.filter((r): r is ProducerInDeck => r !== null)
          if (fresh.length > 0) {
            setProducersInDeck((prev) => [...prev, ...fresh])
          }
        })
      }
      return () => {
        controller.abort()
      }
    }, [libraryCards])

    const policyCards = useMemo(
      () =>
        effectiveCards.map((card) => ({
          ...card,
          producesMana: card.producesMana || producersInDeck.some((p) => p.def.name === card.name),
        })),
      [effectiveCards, producersInDeck]
    )

    // v1.1: Extract unconditional multi-mana lands for probabilistic handling
    // Groups lands by their delta (bonus mana per land)
    // e.g., Ancient Tomb (δ=1), Bounce lands (δ=1)
    const unconditionalMultiMana = useMemo<UnconditionalMultiManaGroup | undefined>(() => {
      if (!libraryCards.length) return undefined

      let totalCount = 0
      let totalDelta = 0

      for (const card of libraryCards) {
        if (!card.isLand || !card.landMetadata) continue

        const producesAmount = card.landMetadata.producesAmount ?? 1
        if (producesAmount > 1) {
          const delta = producesAmount - 1
          const quantity = card.quantity || 1
          totalCount += quantity
          totalDelta += delta * quantity
        }
      }

      if (totalCount === 0) return undefined

      const avgDelta = totalDelta / totalCount

      return {
        count: totalCount,
        delta: avgDelta,
      }
    }, [libraryCards])

    const landGroups = useMemo(
      () => ({
        spell: landPaymentGroups(libraryCards),
        creature: landPaymentGroups(libraryCards, true),
      }),
      [libraryCards]
    )

    // Calculate extra colored sources available only for creature spells
    const creatureOnlyExtraSources = useMemo<Record<string, number>>(() => {
      const extra: Record<string, number> = {}
      if (!effectiveCards.length) return extra

      const deckColors = new Set<string>()
      for (const card of effectiveCards) {
        if (!card.isLand) {
          for (const c of card.colors) deckColors.add(c)
        }
      }

      const LAND_COLORS = ['W', 'U', 'B', 'R', 'G', 'C'] as const
      const isLandManaColor = (c: string): c is (typeof LAND_COLORS)[number] =>
        (LAND_COLORS as readonly string[]).includes(c)
      for (const card of libraryCards) {
        if (!card.isLand || !card.landMetadata) continue
        if (card.landMetadata.producesAny && card.landMetadata.producesAnyForCreaturesOnly) {
          const qty = card.quantity || 1
          for (const color of deckColors) {
            if (isLandManaColor(color) && !card.landMetadata.produces.includes(color)) {
              extra[color] = (extra[color] || 0) + qty
            }
          }
        }
      }

      return extra
    }, [effectiveCards, libraryCards])

    const physicalLands = useMemo(() => {
      // An unresolved library card might itself be a mana source.
      if (libraryCards.some((card) => card.resolved !== true)) return null
      const lands = libraryCards.filter((card) => card.isLand)
      if (lands.some((card) => !card.landMetadata || card.resolved !== true)) return null
      return lands.flatMap((card) =>
        Array.from({ length: card.quantity ?? 1 }, () => card.landMetadata!)
      )
    }, [libraryCards])

    // Build Card objects from DeckCard to pass as initialCardData (avoids N+1 Scryfall calls)
    const cardDataMap = useMemo(() => {
      const map = new Map<string, Card>()
      for (const card of effectiveCards) {
        if (card.isLand) continue
        map.set(card.name, {
          id: '',
          name: card.name,
          mana_cost: card.resolved === true ? card.manaCost : '',
          cmc: card.cmc,
          type_line: '',
          colors: card.colors,
          color_identity: card.colors,
          set: '',
          set_name: '',
          rarity: '',
          legalities: {},
          layout: 'normal',
        })
      }
      return map
    }, [effectiveCards])

    const incomplete = libraryCards.some(isUnresolvedCard)
    const freeSpells =
      incomplete && librarySize >= 7
        ? libraryCards.filter((card) => !card.isLand && hasVerifiedZeroPayment(card))
        : []

    // Each batch owns its own row registry. Never mix a pending worker with a previous board.
    const rows = new Map<number, RecipeRow>()
    const [recipeStatus, setRecipeStatus] = useState('')
    const [editorRevision, setEditorRevision] = useState(0)
    const [restoredProducers, setRestoredProducers] = useState<string>()
    const [file, setFile] = useState<File>()
    useEffect(() => {
      if (!file) return
      let cancelled = false
      const restore = async () => {
        try {
          if (file.size > 5_000_000) throw new Error('Recipe exceeds 5 MB.')
          const raw = await file.text()
          if (cancelled) return
          const restored = readControls(raw, groupedCards)
          setRestoredProducers(restored.producerRevision)
          setActiveSwaps(restored.swaps)
          setBoardScope(restored.scope)
          setEditorRevision((v) => v + 1)
          setProbabilityModel(restored.model)
          setFormat(restored.settings.format)
          setCustomRemovalRate(restored.settings.customRemovalRate)
          setPlayDraw(restored.settings.playDraw)
          setShowAcceleration(restored.settings.showAcceleration)
          setRecipeStatus('Settings and applied swaps loaded. Results are recomputed locally.')
        } catch (e) {
          if (!cancelled)
            setRecipeStatus(
              e instanceof SyntaxError
                ? 'Invalid recipe JSON.'
                : e instanceof Error
                  ? e.message
                  : 'Could not load this recipe.'
            )
        } finally {
          if (!cancelled) setFile(undefined)
        }
      }
      void restore()
      return () => {
        cancelled = true
      }
    }, [file, groupedCards, setFormat, setCustomRemovalRate, setPlayDraw, setShowAcceleration])

    const downloadRecipe = () => {
      const results = nonLandCards.map((card, index) => {
        const row: RecipeRow = incomplete
          ? freeSpells.includes(card)
            ? { status: 'exact', turn: 1, probability: 1 }
            : { status: 'unavailable', reason: 'Incomplete library metadata' }
          : (rows.get(index) ?? { status: 'pending' })
        return {
          name: card.name,
          zone: card.isCommander ? 'commander' : 'library',
          manaCost: card.manaCost,
          ...row,
        }
      })
      if (resolvedFor !== libraryCards || results.some((r) => r.status === 'pending')) {
        setRecipeStatus('Download deferred. Try again once all rows finish.')
        return
      }
      const recipe = {
        schema: recipeSchema,
        version,
        originalDeck: analysisDeckText(analysisResult),
        originalCards: groupedCards,
        scope: boardScope,
        swaps: activeSwaps,
        effectiveCards,
        librarySize,
        model: probabilityModel,
        settings,
        effectiveContext: probabilityContext,
        modelVersion: recipeModels[probabilityModel],
        event: 'Mana available on target turn, excluding target draw and mulligans',
        mulligans: false,
        targetSpellDrawIncluded: false,
        xValue: 2,
        priorityHorizon: horizon,
        multiplayer: 'No table simulation. DRAW includes a turn-one draw.',
        budget: probabilityModel === 'exact' ? { states: 1_000_000 } : { maxOnlineProducers: 3 },
        producers: producersInDeck,
        rampApplied: settings.showAcceleration && producersInDeck.length > 0 && !incomplete,
        coverage: {
          calculated: results.filter((r) => r.probability !== undefined).length,
          total: results.length,
        },
        results,
      }
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(recipe, null, 2)], { type: 'application/json' })
      )
      const link = document.createElement('a')
      link.href = url
      link.download = `manatuner-${boardScope}-${probabilityModel}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setRecipeStatus('Castability recipe prepared with the complete original deck.')
    }

    return (
      <>
        <Typography
          variant="h6"
          gutterBottom
          sx={{
            fontSize: { xs: '1.1rem', sm: '1.25rem' },
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <TimelineIcon fontSize="small" color="primary" aria-hidden />
          Castability Analysis
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 2, display: { xs: 'none', sm: 'block' } }}
        >
          Real-time mana costs from Scryfall with probability calculations
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ mb: 1.5, display: { xs: 'block', sm: 'none' } }}
          data-testid="castability-mobile-hint"
        >
          Each card shows on-curve cast % — scroll the list. Priority horizon spells are
          highlighted.
        </Typography>

        <Button
          variant="outlined"
          onClick={() => setShowPolicy((v) => !v)}
          aria-expanded={showPolicy}
        >
          Searches & special mana — policy model
        </Button>
        {showPolicy && (
          <Suspense fallback={<Typography role="status">Loading policy model…</Typography>}>
            <PaymentPolicyPanel cards={policyCards} />
          </Suspense>
        )}
        {/* Acceleration Settings Panel */}
        {!incomplete && (
          <AccelerationSettings producersInDeck={producersInDeck} deckSize={librarySize} />
        )}

        {!incomplete && detectedFamily && analysisResult && (
          <Alert severity="info" sx={{ mb: 2 }} data-testid="format-family-banner">
            <Typography variant="body2" fontWeight={600}>
              Detected:{' '}
              {detectedFamily === 'edh'
                ? 'Commander'
                : detectedFamily === 'limited'
                  ? 'Limited'
                  : 'Constructed'}{' '}
              — {landCountGuidance(detectedFamily, effectiveLands, librarySize)}
              {horizon ? ` · Priority horizon ${horizon.label}` : ''}
            </Typography>
            {horizon && (
              <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.9 }}>
                {horizon.description}
                {horizonCount > 0
                  ? ` ${horizonCount} spell line${horizonCount === 1 ? '' : 's'} in range listed first.`
                  : ''}
              </Typography>
            )}
            {detectedFamily === 'edh' && edhCaveat && (
              <Typography
                variant="caption"
                display="block"
                sx={{ mt: 0.5, opacity: 0.9, fontStyle: 'italic' }}
                data-testid="edh-command-zone-note"
              >
                {edhCaveat.commandZone} Use Draw for a first-turn draw in multiplayer. Table
                interactions are excluded. The priority horizon sorts rows without changing target
                turns.{' '}
                <Box component="a" href="/guide#commander" sx={{ color: 'inherit' }}>
                  Details in the Guide
                </Box>
                .
              </Typography>
            )}
            {singletonViolations.length > 0 && (
              <Typography
                variant="caption"
                display="block"
                sx={{ mt: 0.5, color: 'warning.dark' }}
                data-testid="singleton-violations"
              >
                Singleton heads-up: {singletonViolations.slice(0, 5).join(', ')}
                {singletonViolations.length > 5
                  ? ` (+${singletonViolations.length - 5} more)`
                  : ''}{' '}
                appear more than once (basics excluded).
              </Typography>
            )}
            <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.9 }}>
              Format controls above set ramp/removal model. Change Format anytime; click the Auto
              chip if you locked a format and want detection again.
            </Typography>
          </Alert>
        )}

        {(detectedFamily === 'edh' || commanderCards.length > 0) && (
          <Box>
            <Paper variant="outlined" sx={{ p: 1.5, mb: 1 }}>
              <strong>
                Pod settings ·{' '}
                {settings.playDraw === 'DRAW' ? 'Draw on turn one' : 'Skip first draw'}
              </strong>
              <Typography variant="body2">
                Castability uses {settings.format} ramp settings. Table effects and commander tax
                are excluded. Mulligan ·{' '}
                {multiplayer ? 'free redraw and turn-one draw' : 'duel on the play'}. Compare uses
                duel rules.
              </Typography>
              <Button
                onClick={() => {
                  setPlayDraw('DRAW')
                  setMultiplayer(true)
                }}
              >
                Use pod rules · draw on turn one + free mulligan
              </Button>
              <Button
                onClick={() => {
                  setPlayDraw('PLAY')
                  setMultiplayer(false)
                }}
              >
                Reset both to duel on the play
              </Button>
            </Paper>
            <CommanderIdentity
              key={JSON.stringify(
                effectiveCards.map((c) => [c.name, c.quantity, c.isCommander, c.resolved])
              )}
              cards={effectiveCards}
            />
          </Box>
        )}

        {/* P1-8: Main vs post-board scope */}
        {sideboardCards.length > 0 && (
          <Paper
            sx={{ p: 1.5, mb: 2, border: 1, borderColor: 'divider' }}
            data-testid="sideboard-scope"
          >
            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1.5,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="subtitle2" fontWeight={700}>
                  Board analyzed
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Sideboard auto-detected: {mainCount} main · {sbCount} side
                </Typography>
              </Box>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={boardScope}
                onChange={(_, v) => {
                  if (v) {
                    setBoardScope(v)
                    if (v === 'main') setActiveSwaps([])
                  }
                }}
                aria-label="Main deck or post-board analysis"
              >
                <ToggleButton value="main" sx={{ textTransform: 'none' }}>
                  Main only
                </ToggleButton>
                <ToggleButton value="postboard" sx={{ textTransform: 'none' }}>
                  Post-board
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
            {boardScope === 'postboard' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Apply equal IN/OUT quantities below. Only Castability changes. Blueprint, saved
                analysis and deck links keep the original list.
              </Typography>
            )}
            {boardScope === 'main' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Showing maindeck only — sideboard cards are ignored for odds.
              </Typography>
            )}
          </Paper>
        )}

        {/* Sideboard swap editor — only when analyzing post-board */}
        {sideboardCards.length > 0 && boardScope === 'postboard' && (
          <SideboardSwapEditor
            key={editorRevision}
            initialSwaps={activeSwaps}
            maindeckCards={maindeckCards.filter((card) => !card.isCommander)}
            sideboardCards={sideboardCards}
            onSwapsChange={setActiveSwaps}
          />
        )}
        {boardScope === 'postboard' && activeSwaps.length > 0 && (
          <Box sx={{ mt: 1, p: 1.5, bgcolor: 'info.main', borderRadius: 1, opacity: 0.9 }}>
            <Typography variant="caption" color="info.contrastText" fontWeight={600}>
              Post-board castability — {activeSwaps.reduce((s, sw) => s + sw.quantity, 0)} card(s)
              swapped in from sideboard
            </Typography>
          </Box>
        )}
        {boardScope === 'postboard' && activeSwaps.length === 0 && sideboardCards.length > 0 && (
          <Chip
            size="small"
            sx={{ mt: 1 }}
            label="No applied swaps · main deck odds"
            variant="outlined"
          />
        )}
        {Object.keys(analysisResult.unsupportedSpellAnalysis ?? {}).length > 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            The saved lands-only calculation excludes some mechanics in this deck:{' '}
            {[...new Set(Object.values(analysisResult.unsupportedSpellAnalysis ?? {}))].join('; ')}.
            Exact mode also has coverage limits. Keep Mana estimates for an approximation, or{' '}
            <a href="/analyzer?sample=exact">try the basic-land exact example</a>.
          </Alert>
        )}
        <ToggleButtonGroup
          exclusive
          value={probabilityModel}
          aria-label="Probability model"
          onChange={(_, value: 'estimate' | 'exact' | null) => {
            if (value) setProbabilityModel(value)
          }}
          sx={{ mb: 2 }}
        >
          <ToggleButton value="estimate">Mana estimates</ToggleButton>
          <ToggleButton value="exact">Exact goldfish potential</ToggleButton>
        </ToggleButtonGroup>
        <Box
          component="details"
          sx={{ mb: 2, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 2 }}
        >
          <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 600 }}>
            Save or restore Castability · {boardScope === 'main' ? 'Main deck' : 'Post-board'} ·{' '}
            {librarySize} in library
          </Box>
          <Typography variant="body2" sx={{ mt: 1 }}>
            This JSON includes your complete deck, card data, applied swaps, settings and unrounded
            results. Blueprint and ordinary deck links omit these settings and swaps. To replay,
            analyze the original list in the same order, then restore here. Restoring replaces your
            format and ramp preferences. Data or engine changes can affect results.
          </Typography>
          <Button disabled={resolvedFor !== libraryCards} onClick={downloadRecipe}>
            Download recipe
          </Button>
          <Box component="label" sx={{ display: 'block', fontSize: '0.875rem' }}>
            Restore recipe
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'block', maxWidth: '100%' }}
              onChange={(event) => {
                setFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </Box>
          <Typography role="status" variant="body2">
            {recipeStatus}
          </Typography>
          {restoredProducers &&
            resolvedFor === libraryCards &&
            restoredProducers !== JSON.stringify(producersInDeck) && (
              <Alert severity="warning">
                Current ramp data differs from the imported recipe. The result may differ.
              </Alert>
            )}
        </Box>
        {boardScope === 'postboard' &&
          activeSwaps.map((swap, i) => (
            <Typography key={i} variant="body2">
              IN {swap.quantity} × {swap.cardIn} · OUT {swap.quantity} × {swap.cardOut}
            </Typography>
          ))}
        <Alert severity="warning" sx={{ mb: 2 }}>
          {probabilityModel === 'estimate'
            ? 'Estimates pay every colored symbol at once, each with a different land, and count tapped lands. Conditional lands and ramp are approximated with the selected settings. Perfect land drops conditions on having enough lands. Neither number includes mulligans or drawing the target spell.'
            : 'Exact potential within the supported goldfish model: at least one legal mana sequence. Choices may use the complete drawn history, so this is an upper bound for play without foresight. No mulligans or chance of drawing the target spell. This mode applies 0% removal and 100% ramp survival, regardless of the estimate settings above. Unsupported cards or calculations exceeding the budget still show no percentage.'}
        </Alert>
        {!incomplete && resolvedFor === libraryCards && (
          <RampCoverage
            cards={libraryCards}
            producers={producersInDeck}
            enabled={settings.showAcceleration}
            exact={probabilityModel === 'exact'}
          />
        )}

        {incomplete && (
          <Alert severity="info" sx={{ my: 2 }}>
            Mana-dependent castability is unavailable until all cards in this library are
            identified.
            {freeSpells.length > 0 && (
              <Typography variant="body2">
                Verified zero-cost payment: {freeSpells.map(({ name }) => name).join(', ')} (100%
                mana-only potential).
              </Typography>
            )}
          </Alert>
        )}
        {nonLandCards.length > 0 ? (
          <Box>
            {/* P1-1: permanent legend ABOVE the % wall (sticky) — Leo/Sarah must see
              Perfect vs Realistic without scrolling past every spell. */}
            <Box
              data-testid="castability-legend"
              sx={{
                mb: 1.5,
                p: { xs: 1.25, sm: 1.5 },
                bgcolor: 'action.hover',
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                position: 'sticky',
                top: { xs: 0, md: 8 },
                zIndex: 2,
                backdropFilter: 'blur(6px)',
              }}
            >
              <Typography
                variant="body2"
                color="text.primary"
                sx={{
                  fontSize: { xs: '0.8rem', sm: '0.875rem' },
                  lineHeight: 1.5,
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'flex-start', sm: 'center' },
                  flexWrap: 'wrap',
                  gap: { xs: 0.5, sm: 1 },
                }}
              >
                {probabilityModel === 'estimate'
                  ? 'Mana availability: chance that your lands and ramp can pay the whole cost on that turn.'
                  : 'Potential castability: one legal sequence must pay every cost using distinct physical sources.'}
              </Typography>
            </Box>

            <Grid container spacing={1} sx={{ mb: 2, display: { xs: 'none', md: 'flex' } }}>
              <Grid item md={4}>
                <Typography variant="subtitle2" color="text.secondary">
                  Card
                </Typography>
              </Grid>
              <Grid item md={2}>
                <Typography variant="subtitle2" color="text.secondary">
                  Mana Cost
                </Typography>
              </Grid>
              <Grid item md={6}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <Typography
                    variant="subtitle2"
                    component="a"
                    href="/mathematics#probabilities"
                    sx={{
                      color: 'text.secondary',
                      textDecoration: 'none',
                      cursor: 'pointer',
                      '&:hover': {
                        textDecoration: 'underline',
                        color: 'primary.main',
                      },
                    }}
                  >
                    Probabilities
                  </Typography>
                  <Tooltip
                    title={
                      probabilityModel === 'estimate'
                        ? 'Estimated chance to pay the whole cost; no mulligan or drawing the target spell.'
                        : 'Exact potential castability in the supported goldfish model; not a mulligan-adjusted win probability.'
                    }
                    arrow
                    placement="top"
                  >
                    <IconButton
                      size="small"
                      sx={{ p: 0 }}
                      component="a"
                      href="/mathematics#probabilities"
                    >
                      <HelpOutlineIcon sx={{ fontSize: 16, opacity: 0.5 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              </Grid>
            </Grid>

            {!incomplete &&
              nonLandCards.map((card, index) => (
                <ManaCostRow
                  key={`${card.name}-${index}`}
                  reportRow={(row) => rows.set(index, row)}
                  probabilityModel={probabilityModel}
                  cardName={card.name}
                  quantity={card.quantity || 1}
                  physicalLands={physicalLands}
                  deckSources={effectiveSources}
                  totalLands={physicalLands?.length ?? effectiveLands}
                  // Commander sits in the command zone: library size excludes commander copies
                  // for all castability rows (including the commander row — mana-only odds).
                  totalCards={librarySize}
                  producers={producersInDeck}
                  accelContext={probabilityContext}
                  showAcceleration={settings.showAcceleration && producersInDeck.length > 0}
                  unconditionalMultiMana={unconditionalMultiMana}
                  landGroups={card.isCreature ? landGroups.creature : landGroups.spell}
                  initialCardData={cardDataMap.get(card.name) ?? null}
                  isCreature={card.isCreature}
                  creatureOnlyExtraSources={creatureOnlyExtraSources}
                  isCommander={!!card.isCommander}
                  inFormatHorizon={
                    !!card.isCommander ||
                    (!!detectedFamily && isInCastabilityHorizon(card.cmc ?? 0, detectedFamily))
                  }
                  horizonLabel={card.isCommander ? 'Command zone' : horizon?.label}
                />
              ))}
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" color="text.secondary">
              No nonland spells on this board.
            </Typography>
          </Box>
        )}

        {/* Footer echo kept short — primary legend is sticky at top (P1-1) */}
        <Box sx={{ mt: 2, px: 0.5 }}>
          <Typography variant="caption" color="text.secondary">
            {probabilityModel === 'estimate'
              ? 'Estimates use the selected board. Missing metadata and costs outside this model remain unavailable.'
              : 'Unsupported cards or rules are explicitly reported; no estimated fallback is displayed in these rows.'}
          </Typography>
        </Box>
      </>
    )
  }
)
