import {
  Alert,
  Box,
  Button,
  Chip,
  Link,
  Paper,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material'
import { hasVerifiedZeroPayment, isUnresolvedCard } from '../../utils/manaAssessment'
import React, { lazy, memo, Suspense, useEffect, useMemo, useState } from 'react'
import { useAcceleration } from '../../contexts/accelerationState'
import { aggregateDeckCards } from '../../services/deckCardAggregation'
import { AnalysisResult, type DeckCard } from '../../services/deckAnalyzer'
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
import { landGroupsBySpell, withDeckLandColors } from '../../services/castability/jointPayment'
import ManaCostRow from '../ManaCostRow'
import { estimateCastability, type CastabilityEstimate } from '../manaCostHooks'
import { oddsColumns } from '../oddsColumns'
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
import { costNotes } from '../../utils/spellCost'
import { analysisDeckText } from '../../utils/analysisText'
import { version } from '../../../package.json'
import { T, V, useI18n, msg } from '../../i18n'
import { FileInput } from '../common/FileInput'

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
    const { t, tn, tm, href } = useI18n()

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
      () => withDeckLandColors(effectiveCards.filter((c) => !c.isCommander)),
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
      if (mainCount > 0) suggestFromDeckSize(mainCount, analysisResult.standardLegal)
    }, [mainCount, analysisResult.standardLegal, suggestFromDeckSize])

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

    // Some lands only pay for one kind of spells, so the groups depend on the spell.
    const landGroups = useMemo(() => landGroupsBySpell(libraryCards), [libraryCards])

    const landLimits = useMemo(
      () =>
        libraryCards.flatMap(({ isLand, name, landMetadata }) =>
          isLand && landMetadata?.limits?.length ? [{ name, limits: landMetadata.limits }] : []
        ),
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

    // Spells that miss most often come first, counting copies. `index` keeps the recipe order.
    // Spells rarely paid at their printed cost go last: they would point at a false problem.
    const listed = useMemo(() => {
      const ramp = settings.showAcceleration && producersInDeck.length > 0
      const missed = ({ card, result }: { card: DeckCard; result: CastabilityEstimate | null }) =>
        result ? (card.quantity || 1) * (1 - (ramp ? result.withAcceleration : result.base).p2) : -1
      return nonLandCards
        .map((card, index) => {
          const sources = { ...effectiveSources }
          if (card.isCreature)
            for (const [color, count] of Object.entries(creatureOnlyExtraSources))
              sources[color] = (sources[color] || 0) + count
          return {
            card,
            index,
            result: estimateCastability(
              cardDataMap.get(card.name) ?? null,
              sources,
              physicalLands?.length ?? effectiveLands,
              librarySize,
              producersInDeck,
              accelContext,
              ramp,
              unconditionalMultiMana,
              landGroups(card)
            ),
          }
        })
        .sort(
          (a, b) =>
            Number(!!b.card.isCommander) - Number(!!a.card.isCommander) ||
            Number(!!a.card.realCost) - Number(!!b.card.realCost) ||
            missed(b) - missed(a)
        )
    }, [
      nonLandCards,
      effectiveSources,
      creatureOnlyExtraSources,
      cardDataMap,
      physicalLands,
      effectiveLands,
      librarySize,
      producersInDeck,
      accelContext,
      settings.showAcceleration,
      unconditionalMultiMana,
      landGroups,
    ])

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
          if (file.size > 5_000_000) throw new Error(msg('Recipe exceeds 5 MB.'))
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
          setRecipeStatus(msg('Settings and applied swaps loaded. Results are recomputed locally.'))
        } catch (e) {
          if (!cancelled)
            setRecipeStatus(
              e instanceof SyntaxError
                ? msg('Invalid recipe JSON.')
                : e instanceof Error
                  ? e.message
                  : msg('Could not load this recipe.')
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
            : // i18n-ignore: the JSON recipe is identical in both languages
              { status: 'unavailable', reason: 'Incomplete library metadata' }
          : (rows.get(index) ?? { status: 'pending' })
        return {
          name: card.name,
          zone: card.isCommander ? 'commander' : 'library',
          manaCost: card.manaCost,
          ...row,
        }
      })
      if (resolvedFor !== libraryCards || results.some((r) => r.status === 'pending')) {
        setRecipeStatus(msg('Download deferred. Try again once all rows finish.'))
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
        // i18n-ignore: the JSON recipe is identical in both languages
        event: 'Mana available on target turn, excluding target draw and mulligans',
        mulligans: false,
        targetSpellDrawIncluded: false,
        xValue: 2,
        priorityHorizon: horizon,
        // i18n-ignore: the JSON recipe is identical in both languages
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
      setRecipeStatus(msg('Castability recipe prepared with the complete original deck.'))
    }

    const modelToggle = (
      <ToggleButtonGroup
        exclusive
        value={probabilityModel}
        aria-label={t('Probability model')}
        onChange={(_, value: 'estimate' | 'exact' | null) => {
          if (value) setProbabilityModel(value)
        }}
        size="small"
        sx={{ '& button': { textTransform: 'none' } }}
      >
        <ToggleButton value="estimate">{t('Mana estimates')}</ToggleButton>
        <ToggleButton value="exact">{t('Exact goldfish potential')}</ToggleButton>
      </ToggleButtonGroup>
    )
    const podSettings = (detectedFamily === 'edh' || commanderCards.length > 0) && (
      <Box>
        <Paper variant="outlined" sx={{ px: 1.5, py: 0.5, mb: 1.5 }}>
          <strong>
            {t('Pod settings')} ·{' '}
            {settings.playDraw === 'DRAW' ? t('Draw on turn one') : t('Skip first draw')} ·{' '}
            {multiplayer ? t('Mulligan with free redraw') : t('Mulligan duel rules')}
          </strong>
          <Button
            onClick={() => {
              setPlayDraw('DRAW')
              setMultiplayer(true)
            }}
          >
            {t('Use pod rules · draw on turn one + free mulligan')}
          </Button>
          <Button
            onClick={() => {
              setPlayDraw('PLAY')
              setMultiplayer(false)
            }}
          >
            {t('Reset both to duel on the play')}
          </Button>
        </Paper>
      </Box>
    )

    return (
      <>
        {/* Acceleration Settings Panel */}
        {!incomplete ? (
          <AccelerationSettings producersInDeck={producersInDeck} deckSize={librarySize}>
            {modelToggle}
            {podSettings}
          </AccelerationSettings>
        ) : (
          <>
            {modelToggle}
            {podSettings}
          </>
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
                  {t('Board analyzed')}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {t('Sideboard auto-detected: {mainCount} main · {sbCount} side', {
                    mainCount,
                    sbCount,
                  })}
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
                aria-label={t('Main deck or post-board analysis')}
              >
                <ToggleButton value="main" sx={{ textTransform: 'none' }}>
                  {t('Main only')}
                </ToggleButton>
                <ToggleButton value="postboard" sx={{ textTransform: 'none' }}>
                  {t('Post-board')}
                </ToggleButton>
              </ToggleButtonGroup>
            </Box>
            {boardScope === 'postboard' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                {t(
                  'Apply equal IN/OUT quantities below. Only Castability changes. Blueprint, saved analysis and deck links keep the original list.'
                )}
              </Typography>
            )}
            {boardScope === 'main' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                {t('Showing maindeck only — sideboard cards are ignored for odds.')}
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
              {t('Post-board castability — {n} card(s) swapped in from sideboard', {
                n: activeSwaps.reduce((s, sw) => s + sw.quantity, 0),
              })}
            </Typography>
          </Box>
        )}
        {boardScope === 'postboard' && activeSwaps.length === 0 && sideboardCards.length > 0 && (
          <Chip
            size="small"
            sx={{ mt: 1 }}
            label={t('No applied swaps · main deck odds')}
            variant="outlined"
          />
        )}
        {boardScope === 'postboard' &&
          activeSwaps.map((swap, i) => (
            <Typography key={i} variant="body2">
              {t('IN {quantity} × {cardIn} · OUT {quantity} × {cardOut}', { ...swap })}
            </Typography>
          ))}
        {incomplete && (
          <Alert severity="info" sx={{ my: 2 }}>
            {t(
              'Mana-dependent castability is unavailable until all cards in this library are identified.'
            )}{' '}
            {freeSpells.length > 0 && (
              <Typography variant="body2">
                {t('Verified zero-cost payment: {names} (100% mana-only potential).', {
                  names: freeSpells.map(({ name }) => name).join(', '),
                })}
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
                mb: 0.75,
                px: { xs: 1, sm: 1.5 },
                py: 0.5,
                bgcolor: 'background.paper',
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                position: 'sticky',
                top: { xs: 0, md: 8 },
                zIndex: 2,
                backdropFilter: 'blur(6px)',
              }}
            >
              <Typography variant="body2" sx={{ fontSize: { xs: '0.8rem', sm: '0.875rem' } }}>
                {probabilityModel === 'estimate' ? (
                  <>
                    <T>
                      <strong>Best case:</strong> no missed land drop. Low best case: add colors.
                      Wide gap: add lands.
                    </T>
                  </>
                ) : (
                  t(
                    'Exact: one legal sequence must pay the whole cost with distinct lands. No mulligan.'
                  )
                )}
              </Typography>
              <Typography
                component="div"
                variant="caption"
                sx={{ ...oddsColumns, mt: 0.5, fontWeight: 700 }}
              >
                <span>{t('Chance on its turn')}</span>
                <Box component="span" sx={{ display: { xs: 'none', sm: 'block' } }} />
                <Box component="span" textAlign="right">
                  {probabilityModel === 'exact' ? t('Exact') : t('Realistic')}
                </Box>
                <Box component="span" textAlign="right">
                  {t('Best case')}
                </Box>
              </Typography>
            </Box>

            <Box
              role="list"
              aria-label={t('Spells, costliest misses first')}
              data-testid="spell-odds"
            >
              {!incomplete &&
                listed.map(({ card, index, result }) => (
                  <ManaCostRow
                    precomputed={result}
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
                    landGroups={landGroups(card)}
                    initialCardData={cardDataMap.get(card.name) ?? null}
                    isCreature={card.isCreature}
                    creatureOnlyExtraSources={creatureOnlyExtraSources}
                    isCommander={!!card.isCommander}
                    notes={costNotes(card)}
                    inFormatHorizon={
                      !!card.isCommander ||
                      (!!detectedFamily && isInCastabilityHorizon(card.cmc ?? 0, detectedFamily))
                    }
                    horizonLabel={
                      card.isCommander ? t('commander-card::Commander') : horizon?.label
                    }
                  />
                ))}
            </Box>
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <Typography variant="body1" color="text.secondary">
              {t('No nonland spells on this board.')}
            </Typography>
          </Box>
        )}

        {!incomplete && detectedFamily && (
          <Typography variant="body2" sx={{ mt: 2 }} data-testid="format-family-banner">
            <strong>
              {detectedFamily === 'edh'
                ? t('Commander')
                : detectedFamily === 'limited'
                  ? t('Limited')
                  : t('Constructed')}
            </strong>{' '}
            · {tm(landCountGuidance(detectedFamily, effectiveLands, librarySize))}
            {horizon ? ' · ' + t('{label} spells highlighted', { label: horizon.label }) : ''}
            {singletonViolations.length > 0 && (
              <Box
                component="span"
                sx={{ color: 'warning.dark' }}
                data-testid="singleton-violations"
              >
                ·{' '}
                {t('More than one copy: {names}', {
                  names: singletonViolations.slice(0, 5).join(', '),
                })}
                {singletonViolations.length > 5
                  ? ' ' + t('(+{v} more)', { v: singletonViolations.length - 5 })
                  : ''}
              </Box>
            )}
          </Typography>
        )}
        {!incomplete && detectedFamily === 'edh' && edhCaveat && (
          <Typography variant="body2" sx={{ mt: 2 }} data-testid="edh-command-zone-note">
            {edhCaveat.commandZoneSentences.map(tm).join(' ')}{' '}
            <T>
              Use Draw for a first-turn draw in multiplayer. Table interactions are excluded.{' '}
              <Link href={href('/guide#commander')} color="inherit">
                Details in the Guide
              </Link>
              .
            </T>
          </Typography>
        )}
        <Box component="details" sx={{ mt: 2 }} data-testid="castability-method">
          <Typography component="summary" sx={{ cursor: 'pointer', fontWeight: 600 }}>
            {t('How this is calculated')}
          </Typography>
          <Box sx={{ '& > *': { mt: 1 } }}>
            <Typography variant="body2">
              {probabilityModel === 'estimate'
                ? t(
                    'Estimates pay every colored symbol at once, each with a different land, and count tapped lands. A search land makes any color of the lands it can find. Conditional lands and ramp are approximated with the selected settings. Best case conditions on having enough lands, with the same ramp.'
                  )
                : t(
                    'Exact potential within the supported goldfish model: at least one legal mana sequence. Choices may use the complete drawn history, so this is an upper bound for play without foresight. This mode applies 0% removal and 100% ramp survival, regardless of the settings above. Unsupported cards or calculations exceeding the budget still show no percentage.'
                  )}{' '}
              {t('No number includes mulligans or drawing the target spell.')}
            </Typography>
            {landLimits.map(({ name, limits }) => (
              <Typography key={name} variant="body2" data-testid="land-limit">
                <strong>{name}</strong> · {limits.map(tm).join(' ')}
              </Typography>
            ))}
            {effectiveCards.some((card) => card.cheapestMode) && (
              <Typography variant="body2">
                {t(
                  'Spells marked “Cheapest mode” have Spree: they must pay for at least one mode. The cost and turn shown include the cheapest one.'
                )}
              </Typography>
            )}
            {effectiveCards.some((card) => card.realCost) && (
              <Typography variant="body2">
                {t(
                  'Spells marked “Real cost is lower” or “Can be cast another way” show the odds of their printed cost and come last. The reduction is not estimated. Only the first group is left out of the Health Score.'
                )}
              </Typography>
            )}
            {!incomplete && horizon && (
              <Typography variant="body2">
                {tm(horizon.description)}
                {horizonCount > 0
                  ? ' ' + tn('{n} spell line in range.', '{n} spell lines in range.', horizonCount)
                  : ''}{' '}
                {t(
                  'Format sets the ramp and removal model. Click the Auto chip to detect it again.'
                )}
              </Typography>
            )}
            {Object.keys(analysisResult.unsupportedSpellAnalysis ?? {}).length > 0 && (
              <Typography variant="body2">
                <T>
                  Exact mode excludes some mechanics in this deck:{' '}
                  <V>
                    {[
                      ...new Set(
                        Object.values(analysisResult.unsupportedSpellAnalysis ?? {}).map(tm)
                      ),
                    ].join('; ')}
                  </V>
                  . Keep Mana estimates for an approximation, or{' '}
                  <Link href={href('/analyzer?sample=exact')} color="inherit">
                    try the basic-land exact example
                  </Link>
                  .
                </T>
              </Typography>
            )}
          </Box>
        </Box>
        {(detectedFamily === 'edh' || commanderCards.length > 0) && (
          <CommanderIdentity
            key={JSON.stringify(
              effectiveCards.map((c) => [c.name, c.quantity, c.isCommander, c.resolved])
            )}
            cards={effectiveCards}
          />
        )}
        <Box sx={{ mt: 2 }}>
          {!incomplete && resolvedFor === libraryCards && (
            <RampCoverage
              cards={libraryCards}
              producers={producersInDeck}
              enabled={settings.showAcceleration}
              exact={probabilityModel === 'exact'}
            />
          )}
        </Box>
        <Box component="details" sx={{ mt: 1 }}>
          <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 600 }}>
            {t('Save or restore Castability')} ·{' '}
            {boardScope === 'main' ? t('Main deck') : t('Post-board')} ·{' '}
            {t('{librarySize} in library', { librarySize })}
          </Box>
          <Typography variant="body2" sx={{ mt: 1 }}>
            {t(
              'This JSON includes your complete deck, card data, applied swaps, settings and unrounded results. Blueprint and ordinary deck links omit these settings and swaps. To replay, analyze the original list in the same order, then restore here. Restoring replaces your format and ramp preferences. Data or engine changes can affect results.'
            )}
          </Typography>
          <Button disabled={resolvedFor !== libraryCards} onClick={downloadRecipe}>
            {t('Download recipe')}
          </Button>
          <Box component="label" sx={{ display: 'block', fontSize: '0.875rem' }}>
            {t('Restore recipe')}
            <FileInput
              accept=".json,application/json"
              onChange={(event) => {
                setFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </Box>
          <Typography role="status" variant="body2">
            {tm(recipeStatus)}
          </Typography>
          {restoredProducers &&
            resolvedFor === libraryCards &&
            restoredProducers !== JSON.stringify(producersInDeck) && (
              <Alert severity="warning">
                {t('Current ramp data differs from the imported recipe. The result may differ.')}
              </Alert>
            )}
        </Box>
        <Box sx={{ mt: 2 }}>
          <Button
            variant="outlined"
            onClick={() => setShowPolicy((v) => !v)}
            aria-expanded={showPolicy}
          >
            {t('Searches & special mana — policy model')}
          </Button>
          {showPolicy && (
            <Suspense
              fallback={<Typography role="status">{t('Loading policy model…')}</Typography>}
            >
              <PaymentPolicyPanel cards={policyCards} />
            </Suspense>
          )}
        </Box>
      </>
    )
  }
)
