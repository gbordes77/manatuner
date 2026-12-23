import {
  Box,
  CircularProgress,
  Fade,
  Grid,
  Paper,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material'
import { visuallyHidden } from './common/visuallyHidden'
import { oddsColumns } from './oddsColumns'
import React, { memo, useEffect, useMemo, useRef, useState } from 'react'
import { parsePhysicalCost } from '../services/castability/parsePhysicalCost'
import {
  calculatePhysical,
  type PhysicalArgs,
  type PhysicalResult,
} from '../services/castability/physicalWorkerClient'
import { searchCardByName } from '../services/scryfall'
import type { Card as MTGCard } from '../types'
import { CardImageTooltip } from './CardImageTooltip'
import { KeyruneManaCost } from './common/KeyruneManaCost'
import {
  ManaCostRowProps,
  getFixedCmcFromManaCost,
  getManaCostFromCard,
  useAcceleratedCastability,
  calculateEffectiveX,
  getXCountFromManaCost,
} from './manaCostHooks'
import { msg, useI18n, type Translator } from '../i18n'
import { frenchTypeLine } from '../utils/frenchTypeLine'

// Helper to get mana cost from card data, handling DFCs (double-faced cards)
// Get color based on probability
// Hook for accelerated castability calculation
// v1.1: Uses unconditionalMultiMana for probabilistic multi-mana land handling
// NOTE (2026-04-12): `baseProbability` was previously in the signature but was
// never read in the body — including it in the deps array invalidated the
// memo on every P2 recalc, defeating the optimization. Removed.
function displayPercent(p: number, { pct }: Pick<Translator, 'pct'>): string {
  if (p > 0 && p < 0.005) return '<' + pct(1)
  if (p < 1 && p >= 0.995) return '>' + pct(99)
  return pct(Math.round(p * 100))
}

/** Dark: realistic. Light: what never missing a land drop would add. */
const OddsBar: React.FC<{ realistic: number; best: number }> = ({ realistic, best }) => (
  <Box
    aria-hidden
    sx={{
      position: 'relative',
      height: 8,
      borderRadius: 4,
      overflow: 'hidden',
      bgcolor: 'action.selected',
      gridColumn: { xs: '1 / -1', sm: 'auto' },
      gridRow: { xs: 2, sm: 'auto' },
      mt: { xs: 0.5, sm: 0 },
      '& > div': { position: 'absolute', inset: 0, bgcolor: 'primary.main' },
    }}
  >
    <Box sx={{ width: `${best * 100}%`, opacity: 0.4 }} />
    <Box sx={{ width: `${realistic * 100}%` }} />
  </Box>
)

const ManaCostRow: React.FC<ManaCostRowProps> = memo(
  ({
    cardName,
    quantity,
    probabilityModel = 'exact',
    deckSources,
    totalLands,
    totalCards,
    producers,
    accelContext,
    showAcceleration = false,
    unconditionalMultiMana,
    landGroups,
    physicalLands,
    initialCardData,
    isCreature,
    creatureOnlyExtraSources,
    inFormatHorizon = false,
    horizonLabel,
    isCommander = false,
    notes = [],
    reportRow,
    precomputed,
  }) => {
    const i18n = useI18n()
    const { t, tm } = i18n

    const theme = useTheme()
    const isDark = theme.palette.mode === 'dark'
    const [fetchedCardData, setCardData] = useState<MTGCard | null>(initialCardData ?? null)
    const cardData = initialCardData ?? fetchedCardData
    const [loading, setLoading] = useState(!initialCardData)
    const [error, setError] = useState<string | null>(null)

    // Adjust sources for creature spells: add Cavern of Souls-type lands
    const effectiveDeckSources = useMemo(() => {
      if (!isCreature || !creatureOnlyExtraSources || !deckSources) return deckSources
      const adjusted = { ...deckSources }
      for (const [color, count] of Object.entries(creatureOnlyExtraSources)) {
        adjusted[color] = (adjusted[color] || 0) + count
      }
      return adjusted
    }, [deckSources, isCreature, creatureOnlyExtraSources])

    const manaCost = getManaCostFromCard(cardData)
    const xCount = getXCountFromManaCost(manaCost)
    const xInfo =
      manaCost && xCount > 0
        ? {
            ...calculateEffectiveX(getFixedCmcFromManaCost(manaCost), xCount),
            fixedCost: manaCost.replace(/\{X\}|\{\d+\}/g, '').trim() || 'colorless',
          }
        : null

    // Calculate accelerated castability if enabled
    // v1.1: Multi-mana lands now handled probabilistically in engine
    // Audit fix H3 (2026-04-13): pass effectiveDeckSources (with Cavern of Souls
    // / Unclaimed Territory / etc. adjustments for creature spells) so the
    // accelerated path agrees with the base path on tribal decks. Without this,
    // enabling acceleration could PARADOXICALLY decrease the displayed
    // castability (e.g. Humans + Cavern: 95% base → 78% accelerated).
    const ownResult = useAcceleratedCastability(
      cardData,
      cardName,
      effectiveDeckSources,
      totalLands,
      totalCards,
      producers,
      probabilityModel === 'estimate' && precomputed === undefined ? accelContext : undefined,
      showAcceleration,
      unconditionalMultiMana,
      landGroups
    )
    const acceleratedResult = probabilityModel === 'estimate' ? (precomputed ?? ownResult) : null

    const rowRef = useRef<HTMLDivElement>(null)
    const playDraw = accelContext?.playDraw ?? 'PLAY'
    const removalRate = accelContext?.removalRate ?? 0
    const exactRequest = useMemo<PhysicalArgs | PhysicalResult | null>(() => {
      if (probabilityModel === 'estimate' || !cardData) return null
      if (physicalLands == null)
        return { status: 'unsupported', reason: msg('Physical land metadata is incomplete') }
      if (showAcceleration && (producers?.length ?? 0) > 0 && removalRate !== 0)
        return {
          status: 'unsupported',
          reason: msg('Exact sequencing currently supports goldfish only (removal rate 0)'),
        }
      const cost = parsePhysicalCost(manaCost || '')
      return [
        {
          deckSize: totalCards ?? 60,
          totalLands: physicalLands.length,
          landColorSources: {},
          physicalLands,
        },
        cost,
        Math.max(1, cost.mv),
        showAcceleration ? (producers ?? []) : [],
        playDraw,
        1_000_000,
      ]
    }, [
      probabilityModel,
      physicalLands,
      cardData,
      manaCost,
      totalCards,
      producers,
      showAcceleration,
      playDraw,
      removalRate,
    ])
    const [calculation, setCalculation] = useState<{
      request: PhysicalArgs
      result: PhysicalResult
    }>()
    useEffect(() => {
      if (!Array.isArray(exactRequest)) return
      const controller = new AbortController()
      const rect = rowRef.current?.getBoundingClientRect()
      const visible = !!rect && rect.bottom > 0 && rect.top < window.innerHeight
      void calculatePhysical(exactRequest, controller.signal, visible).then(
        (result) => {
          if (!controller.signal.aborted) setCalculation({ request: exactRequest, result })
        },
        () => {
          if (!controller.signal.aborted)
            setCalculation({
              request: exactRequest,
              result: {
                status: 'unsupported',
                reason: msg('Exact calculation worker is unavailable'),
              },
            })
        }
      )
      return () => controller.abort()
    }, [exactRequest])
    const physicalResult = Array.isArray(exactRequest)
      ? calculation?.request === exactRequest
        ? calculation.result
        : null
      : exactRequest

    const turn = Array.isArray(exactRequest)
      ? exactRequest[2]
      : acceleratedResult
        ? Math.max(1, acceleratedResult.spellCost.mv)
        : undefined
    const estimate =
      acceleratedResult && physicalLands != null
        ? (showAcceleration ? acceleratedResult.withAcceleration : acceleratedResult.base).p2
        : undefined
    const unavailable =
      physicalLands == null
        ? msg('Physical land metadata is incomplete')
        : msg(
            'Missing metadata or cost outside the estimate model. Special costs can be explored in the policy model.'
          )

    // Register the exact displayed branch at commit time, never an old worker response.
    React.useLayoutEffect(() => {
      if (!reportRow) return
      if (physicalResult || Array.isArray(exactRequest)) {
        const cost = Array.isArray(exactRequest) ? exactRequest[1] : undefined
        reportRow(
          !physicalResult
            ? { status: 'pending', turn, cost }
            : physicalResult.status === 'exact'
              ? { status: 'exact', probability: physicalResult.p2, turn, cost }
              : { status: 'unavailable', reason: physicalResult.reason, turn, cost }
        )
      } else if (estimate !== undefined && acceleratedResult) {
        reportRow({
          status: 'estimate',
          turn,
          cost: acceleratedResult.spellCost,
          sources: effectiveDeckSources,
          probability: estimate,
          landsOnly: acceleratedResult.base.p2,
          perfectLandDrops: acceleratedResult.base.p1,
        })
      } else reportRow({ status: 'unavailable', reason: unavailable })
    }, [
      reportRow,
      physicalResult,
      exactRequest,
      turn,
      estimate,
      acceleratedResult,
      effectiveDeckSources,
      unavailable,
    ])

    useEffect(() => {
      // Skip fetch if card data was provided via props
      if (initialCardData || !cardName) return

      const controller = new AbortController()
      setLoading(true)
      setError(null)
      void searchCardByName(cardName, controller.signal).then(
        (data) => {
          if (controller.signal.aborted) return
          setCardData(data)
          setLoading(false)
        },
        () => {
          if (controller.signal.aborted) return
          setError(msg('Failed to fetch card data'))
          setLoading(false)
        }
      )
      return () => controller.abort()
    }, [cardName, initialCardData])

    if (loading) {
      return (
        <Paper sx={{ p: 2, mb: 1.5 }}>
          <Grid container alignItems="center" spacing={2}>
            <Grid item xs={4}>
              <Typography variant="body1" fontWeight="600">
                {quantity}x {cardName}
              </Typography>
            </Grid>
            <Grid item xs={4} display="flex" alignItems="center" gap={1}>
              <CircularProgress size={18} />
              <Typography variant="body2" color="text.secondary">
                {t('Loading...')}
              </Typography>
            </Grid>
            <Grid item xs={2}>
              <Typography variant="body2" color="text.secondary">
                —
              </Typography>
            </Grid>
            <Grid item xs={2}>
              <Typography variant="body2" color="text.secondary">
                —
              </Typography>
            </Grid>
          </Grid>
        </Paper>
      )
    }

    if (error) {
      return (
        <Paper sx={{ p: 2, mb: 1.5, borderLeft: `3px solid ${theme.palette.error.main}` }}>
          <Grid container alignItems="center" spacing={2}>
            <Grid item xs={4}>
              <Typography variant="body1" fontWeight="600">
                {quantity}x {cardName}
              </Typography>
            </Grid>
            <Grid item xs={4}>
              <Typography variant="caption" color="error">
                {t('Card not found')}
              </Typography>
            </Grid>
            <Grid item xs={2}>
              <Typography variant="body2" color="text.secondary">
                —
              </Typography>
            </Grid>
            <Grid item xs={2}>
              <Typography variant="body2" color="text.secondary">
                —
              </Typography>
            </Grid>
          </Grid>
        </Paper>
      )
    }

    // Both numbers share the same settings, so the best case never falls below the realistic one.
    const estimated =
      acceleratedResult && physicalLands != null
        ? showAcceleration
          ? acceleratedResult.withAcceleration
          : acceleratedResult.base
        : null
    const odds =
      physicalResult?.status === 'exact'
        ? { realistic: physicalResult.p2, best: physicalResult.p1, exact: true }
        : !physicalResult && !Array.isArray(exactRequest) && estimated
          ? { realistic: estimated.p2, best: estimated.p1, exact: false }
          : null
    const showsRamp = Boolean(
      odds &&
      !odds.exact &&
      showAcceleration &&
      displayPercent(acceleratedResult!.base.p2, i18n) !== displayPercent(odds.realistic, i18n)
    )

    // Extract set code from card data
    const setCode = cardData?.set?.toUpperCase() || ''

    return (
      <Fade in={true} timeout={300}>
        <Paper
          ref={rowRef}
          role="listitem"
          data-horizon={inFormatHorizon ? 'priority' : undefined}
          data-commander={isCommander ? 'true' : undefined}
          sx={{
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.75, sm: 1 },
            mb: 0.5,
            transition: 'all 0.2s ease',
            // P2-5: stack cleanly on narrow screens — avoid dense table feel
            overflow: 'hidden',
            ...(isCommander
              ? {
                  borderLeft: '3px solid',
                  borderLeftColor: 'secondary.main',
                  bgcolor: (theme) =>
                    theme.palette.mode === 'dark'
                      ? 'rgba(156, 39, 176, 0.12)'
                      : 'rgba(156, 39, 176, 0.06)',
                }
              : inFormatHorizon
                ? {
                    borderLeft: '3px solid',
                    borderLeftColor: 'primary.main',
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(25, 118, 210, 0.08)'
                        : 'rgba(25, 118, 210, 0.04)',
                  }
                : {}),
            '&:hover': {
              boxShadow: isDark ? '0 4px 12px rgba(0,0,0,0.3)' : '0 4px 12px rgba(0,0,0,0.1)',
            },
          }}
        >
          <Box sx={{ ...oddsColumns, alignItems: 'center' }}>
            <Box>
              <CardImageTooltip cardName={cardData?.name || cardName}>
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ overflowWrap: 'anywhere', '&:hover': { color: 'primary.main' } }}
                >
                  {quantity > 1 && `${quantity}× `}
                  <strong>{cardData?.name || cardName}</strong>
                </Typography>
              </CardImageTooltip>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 0.5 }}>
                <Box component="span" sx={visuallyHidden}>
                  {t('Cost: {cost}', { cost: getManaCostFromCard(cardData) || '—' })}
                </Box>
                <KeyruneManaCost manaCost={getManaCostFromCard(cardData) || ''} size={14} />
                {xInfo ? (
                  <Tooltip
                    title={
                      <Box sx={{ p: 0.5 }}>
                        <Typography variant="body2" fontWeight="bold" gutterBottom>
                          {t('Variable Cost (X spell)')}
                        </Typography>
                        <Typography variant="caption" component="div" sx={{ mb: 1 }}>
                          {t(
                            'This spell has X in its cost. We calculate castability assuming you want a meaningful X value.'
                          )}
                        </Typography>
                        <Typography variant="caption" component="div">
                          {t('• Fixed cost: {cost}', { cost: xInfo.fixedCost })}
                        </Typography>
                        <Typography variant="caption" component="div">
                          {t('• Calculated with X = {x}', { x: xInfo.xValue })}
                        </Typography>
                        <Typography variant="caption" component="div">
                          {t('• Target turn: {turn}', { turn: xInfo.targetTurn })}
                        </Typography>
                        <Typography
                          variant="caption"
                          component="div"
                          sx={{ mt: 1, fontStyle: 'italic' }}
                        >
                          {t(
                            "At turn {turn}, you'd have {turn} mana, spending {fixed} on fixed costs and {x} on X.",
                            {
                              turn: xInfo.targetTurn,
                              fixed: getFixedCmcFromManaCost(getManaCostFromCard(cardData)),
                              x: xInfo.xValue,
                            }
                          )}
                        </Typography>
                      </Box>
                    }
                    arrow
                  >
                    <Box display="flex" alignItems="center" gap={0.5}>
                      <Box
                        sx={{
                          color: 'text.primary',
                          fontSize: '0.75rem',
                          fontWeight: 'bold',
                          cursor: 'help',
                        }}
                      >
                        X={xInfo.xValue}
                      </Box>
                    </Box>
                  </Tooltip>
                ) : null}
                <Typography variant="caption" color="text.secondary">
                  {[
                    isCommander && horizonLabel,
                    turn && `T${turn}`,
                    showsRamp &&
                      t('lands only {odds}', {
                        odds: displayPercent(acceleratedResult!.base.p2, i18n),
                      }),
                    ...notes.map(tm),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
              </Box>
            </Box>
            {odds ? (
              <>
                <OddsBar realistic={odds.realistic} best={odds.best} />
                <Typography
                  fontWeight={700}
                  textAlign="right"
                  data-testid={odds.exact ? 'exact-odds' : 'mana-estimate'}
                >
                  <Box component="span" sx={visuallyHidden}>
                    {odds.exact ? t('Potential castability:') : t('Realistic:')}{' '}
                  </Box>
                  {displayPercent(odds.realistic, i18n)}
                </Typography>
                <Typography textAlign="right" color="text.secondary" data-testid="best-case">
                  <Box component="span" sx={visuallyHidden}>
                    {t('Best case:')}{' '}
                  </Box>
                  {displayPercent(odds.best, i18n)}
                </Typography>
              </>
            ) : Array.isArray(exactRequest) && !physicalResult ? (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ gridColumn: { sm: '2 / -1' } }}
              >
                {t('Calculating exact castability…')}
              </Typography>
            ) : (
              <Box role="status" sx={{ gridColumn: { xs: '1 / -1', sm: '2 / -1' } }}>
                <Typography variant="body2">{t('Calculation unavailable')}</Typography>
                <Typography variant="caption" color="text.secondary">
                  {physicalResult?.status === 'unsupported'
                    ? tm(physicalResult.reason)
                    : tm(unavailable)}
                </Typography>
              </Box>
            )}
          </Box>

          {/* Row 2: Type line and Set */}
          {(cardData?.type_line || setCode) && (
            <Box
              sx={{
                mt: 1.5,
                pt: 1.5,
                borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              {cardData?.type_line && (
                <Typography variant="caption" color="text.secondary">
                  {t('Type: {type}', {
                    type:
                      i18n.lang === 'fr' ? frenchTypeLine(cardData.type_line) : cardData.type_line,
                  })}
                </Typography>
              )}
              {setCode && (
                <Typography variant="caption" color="text.secondary">
                  {i18n.lang === 'fr'
                    ? t('Set: {code}', { code: setCode })
                    : // i18n-ignore: English branch, French is just above
                      `Set: ${cardData?.set_name || setCode} (${setCode})`}
                </Typography>
              )}
            </Box>
          )}
        </Paper>
      </Fade>
    )
  }
)

ManaCostRow.displayName = 'ManaCostRow'

export default ManaCostRow
