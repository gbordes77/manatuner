import { analysisTextReport, csvText, csvDeckComment } from '../../utils/analysisText'
import {
  BLUEPRINT_SOURCE_ACCESS_MODEL,
  getBlueprintSourceAccess,
  SOURCE_ROW_LABEL,
} from '../../utils/blueprintSourceAccess'
import { paginateBlueprint } from '../../utils/pdfPagination'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { version as engineVersion } from '../../../package.json'
import { hasIncompleteLibrary, isUnresolvedCard } from '../../utils/manaAssessment'
import { healthScoreBand } from '../../utils/healthScore'
import DownloadIcon from '@mui/icons-material/Download'
import ImageIcon from '@mui/icons-material/Image'
import PdfIcon from '@mui/icons-material/PictureAsPdf'
import ShareIcon from '@mui/icons-material/Share'
import TableChartIcon from '@mui/icons-material/TableChart'
import {
  Box,
  Button,
  ButtonGroup,
  Chip,
  CircularProgress,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  LinearProgress,
  Menu,
  MenuItem,
  Paper,
  Typography,
} from '@mui/material'
import React, { useMemo, useRef, useState } from 'react'
import { COLOR_NAMES } from '../../constants/manaColors'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { countPipsInCost, type KarstenColor } from '../../utils/manaCostParser'
import { useI18n, msg } from '../../i18n'

// Blueprint color palette - signature design
const BLUEPRINT_COLORS = {
  background: '#1A2A3E',
  backgroundLight: '#243448',
  grid: '#2A4A6C',
  cyan: '#00D9FF',
  cyanLight: '#00D9FF33',
  gold: '#FFB800',
  goldLight: '#FFB80033',
  text: '#F0F4F8',
  textMuted: '#8BA3B9',
  success: '#00E676',
  warning: '#FFB800',
  error: '#FF5252',
}

const getHealthLevel = (
  score: number | null
): {
  label: string
  color: string
  description: string
} => {
  if (score === null)
    return {
      label: msg('Unavailable'),
      color: BLUEPRINT_COLORS.textMuted,
      description: msg('No spell payment could be measured'),
    }
  const { label, severity } = healthScoreBand(score)
  return {
    label,
    color: severity === 'info' ? BLUEPRINT_COLORS.cyan : BLUEPRINT_COLORS[severity],
    description: msg('Average chance to pay a spell on its turn, lands only'),
  }
}

interface ManaBlueprintProps {
  analysisResult: AnalysisResult
  deckName?: string
  format?: string
}

export const ManaBlueprint: React.FC<ManaBlueprintProps> = ({
  analysisResult,
  deckName: givenName,
  format,
}) => {
  const i18n = useI18n()
  const { t, tm, pct, num, date } = i18n
  const deckName = givenName ?? t('Unnamed Deck')

  const blueprintRef = useRef<HTMLDivElement>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const reportText = useMemo(
    () => analysisTextReport(analysisResult, deckName, i18n),
    [analysisResult, deckName, i18n]
  )
  const sourceAccess = useMemo(() => getBlueprintSourceAccess(analysisResult), [analysisResult])
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const incomplete = hasIncompleteLibrary(analysisResult)
  const healthScore =
    incomplete || analysisResult.consistencyUnavailable
      ? null
      : Math.round(analysisResult.consistency * 100)
  const notApplicable = incomplete ? undefined : analysisResult.manaAssessmentNotApplicable
  const health = notApplicable
    ? {
        label: t('Not applicable'),
        color: BLUEPRINT_COLORS.textMuted,
        description:
          notApplicable === 'no-spells'
            ? t('No spells in the main deck')
            : t('Modeled spell costs require no mana'),
      }
    : getHealthLevel(healthScore)

  const commanderCount = analysisResult.cards
    .filter((card) => card.isCommander && !card.isSideboard)
    .reduce((total, card) => total + card.quantity, 0)

  // Auto-detect format based on deck size
  const detectedFormat =
    format ||
    (commanderCount > 0
      ? msg('Commander')
      : analysisResult.totalCards <= 45
        ? msg('Limited')
        : analysisResult.totalCards >= 99
          ? msg('Commander')
          : msg('Constructed'))

  const handleExportClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleClose = () => {
    setAnchorEl(null)
  }

  const handleExportPNG = async () => {
    handleClose()
    setIsExporting(true)

    try {
      const html2canvas = (await import('html2canvas')).default

      if (blueprintRef.current) {
        const canvas = await html2canvas(blueprintRef.current, {
          scale: 2,
          backgroundColor: BLUEPRINT_COLORS.background,
          logging: false,
          useCORS: true,
        })

        const link = document.createElement('a')
        link.download = `mana-blueprint-${deckName.replace(/\s+/g, '-').toLowerCase()}.png`
        link.href = canvas.toDataURL('image/png')
        link.click()
      }
    } catch (error) {
      console.error('Error exporting PNG:', error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportPDF = async () => {
    handleClose()
    setIsExporting(true)

    try {
      const [html2canvasModule, jsPDFModule] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ])

      const html2canvas = html2canvasModule.default
      const { jsPDF } = jsPDFModule

      if (blueprintRef.current) {
        const canvas = await html2canvas(blueprintRef.current, {
          scale: 2,
          backgroundColor: BLUEPRINT_COLORS.background,
          logging: false,
          useCORS: true,
        })

        const imgWidth = 190
        const pageHeight = 277 // A4 height minus two 10 mm margins.
        const sliceHeight = Math.max(1, Math.floor((canvas.width * pageHeight) / imgWidth))
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        const bounds = blueprintRef.current.getBoundingClientRect()
        const scale = canvas.height / bounds.height
        const blocks = Array.from(blueprintRef.current.querySelectorAll('[data-pdf-block]')).map(
          (element) => {
            const rect = element.getBoundingClientRect()
            return {
              top: (rect.top - bounds.top) * scale,
              bottom: (rect.bottom - bounds.top) * scale,
            }
          }
        )
        const slices = paginateBlueprint(canvas.height, sliceHeight, blocks)
        for (const [index, source] of slices.entries()) {
          if (index > 0) pdf.addPage()
          const y = source.top
          const slice = document.createElement('canvas')
          slice.width = canvas.width
          slice.height = source.height
          const context = slice.getContext('2d')
          if (!context) throw new Error('PDF canvas unavailable') // i18n-ignore: console log
          context.drawImage(
            canvas,
            0,
            y,
            canvas.width,
            slice.height,
            0,
            0,
            slice.width,
            slice.height
          )
          pdf.addImage(
            slice.toDataURL('image/png'),
            'PNG',
            10,
            10,
            imgWidth,
            (slice.height * imgWidth) / slice.width
          )
        }

        pdf.save(`mana-blueprint-${deckName.replace(/\s+/g, '-').toLowerCase()}.pdf`)
      }
    } catch (error) {
      console.error('Error exporting PDF:', error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportJSON = () => {
    handleClose()
    const data = {
      schema: 'manatuner.blueprint/v2',
      scope: 'original',
      deckName,
      format: detectedFormat,
      generatedAt: new Date().toISOString(),
      engineVersion,
      scoreDefinitions: SCORE_DEFINITIONS,
      assumptions: {
        snapshotModel: analysisResult.spellAnalysisModel,
        playDraw: 'PLAY',
        mulligans: false,
        ramp: false,
        xValue: 2,
        // i18n-ignore: the JSON file is identical in both languages
        targetTurn: 'max(1, mana value)',
        targetSpellDrawIncluded: false,
        // i18n-ignore: the JSON file is identical in both languages
        note: 'Saved lands-only potential, not interactive Castability settings.',
      },
      healthScore,
      sourceAccess: { model: BLUEPRINT_SOURCE_ACCESS_MODEL, ...(sourceAccess ?? { rows: null }) },
      analysis: {
        ...analysisResult,
        probabilities: sourceAccess
          ? Object.fromEntries(
              Object.entries(analysisResult.probabilities).map(([turn, value], index) => [
                turn,
                {
                  ...value,
                  specificColors: Object.fromEntries(
                    sourceAccess.rows
                      .filter(({ status }) => status === 'required')
                      .map(({ colors, probabilities }) => [colors[0], probabilities?.[index]])
                  ),
                },
              ])
            )
          : null,
        ...(incomplete
          ? {
              resolutionIncomplete: true,
              consistencyUnavailable: true,
              consistency: null,
              rating: null,
              colorAccessByTurn: null,
              averageCMC: null,
              landRatio: null,
              manaCurve: null,
              manaRequirements: null,
              probabilities: null,
              mulliganAnalysis: null,
              tempoImpactByColor: null,
              recommendations: [],
              spellAnalysis: analysisResult.resolutionIncomplete
                ? analysisResult.spellAnalysis
                : {},
            }
          : {}),
        cards: analysisResult.cards.map((card) =>
          isUnresolvedCard(card)
            ? { ...card, cmc: null, manaCost: null, isLand: null, isCreature: null }
            : card
        ),
      },
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.download = `mana-blueprint-${deckName.replace(/\s+/g, '-').toLowerCase()}.json`
    link.href = URL.createObjectURL(blob)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  /**
   * CSV export — designed for pivot-table workflow (Sheets, Excel, Pandas).
   * Two sections delimited by a blank line:
   *   1. Per-card breakdown (name, quantity, cmc, manaCost, colors, isLand,
   *      producesColors)
   *   2. Per-color Karsten summary (target vs actual sources)
   * Strings are CSV-escaped (quoted + internal quotes doubled) to stay
   * Sheets-compatible even when card names contain commas (e.g. "Fire // Ice").
   */
  const handleExportCSV = () => {
    handleClose()
    const escape = csvText
    const lines: string[] = []
    // Comments follow the language. Column names, zones and numbers stay identical, so that a
    // spreadsheet or a script reads both files the same way.
    lines.push(t('# ManaTuner CSV export'))
    lines.push(t('# manatuner.blueprint/v2 · Original deck · no post-board swaps'))
    lines.push(csvDeckComment(deckName, t('# Deck:')))
    lines.push(t('# Format: {format}', { format: t(detectedFormat) }))
    lines.push(t('# Generated: {date}', { date: new Date().toISOString() }))
    lines.push(t('# Health Score: {v}', { v: healthScore ?? t(health.label) }))
    lines.push(t('# Engine: {version}', { version: engineVersion }))
    for (const [index, definition] of Object.entries(SCORE_DEFINITIONS)) {
      lines.push(`# ${index}: ${escape(t(definition))}`)
    }
    lines.push(
      t(
        '# Model: saved lands-only potential; PLAY; no mulligans or ramp; X=2; target turn=max(1 mana value); target spell draw excluded'
      )
    )
    lines.push(
      t('# Share links carry deck/name/tab only; interactive model settings are not transported')
    )
    lines.push('')

    lines.push(
      'section,card_name,quantity,cmc,mana_cost,colors,is_land,produces,is_sideboard,is_commander'
    )
    for (const card of analysisResult.cards) {
      const unknown = isUnresolvedCard(card)
      const producesColors = card.landMetadata?.produces?.join('|') ?? ''
      lines.push(
        [
          'deck',
          escape(card.name),
          card.quantity,
          unknown ? '' : (card.cmc ?? 0),
          unknown ? '' : escape(card.manaCost ?? ''),
          escape((card.colors ?? []).join('|')),
          unknown ? '' : card.isLand ? 'true' : 'false',
          escape(producesColors),
          Boolean(card.isSideboard),
          Boolean(card.isCommander),
        ].join(',')
      )
    }

    lines.push('')
    lines.push('section,metric,value')
    lines.push(`summary,total_cards,${analysisResult.totalCards ?? ''}`)
    if (incomplete) {
      lines.push('summary,library_resolution,incomplete')
      lines.push(`summary,confirmed_lands,${analysisResult.totalLands}`)
    }
    for (const card of analysisResult.cards.filter(isUnresolvedCard)) {
      lines.push(`resolution,${escape(card.name)},${card.resolution ?? 'unknown'}`)
    }
    lines.push(`summary,total_lands,${incomplete ? '' : (analysisResult.totalLands ?? '')}`)
    lines.push(`summary,land_ratio,${incomplete ? '' : (analysisResult.landRatio ?? '')}`)
    lines.push(
      `summary,average_cmc,${incomplete || notApplicable === 'no-spells' ? '' : analysisResult.averageCMC}`
    )
    // effective_sources_X: number of lands in the deck that produce color X
    // (weighted by quantity). This is what the Karsten table compares against.
    for (const [color, count] of Object.entries(analysisResult.colorDistribution ?? {})) {
      lines.push(`summary,effective_sources_${color},${incomplete ? '' : count}`)
    }
    // pip_count_X: total pips of color X across all non-land spells (weighted
    // by quantity). Hybrid and phyrexian pips count once per viable color.
    // Different dimension from effective_sources: a deck can have many {W}
    // pips but few W lands (Karsten shortfall), or vice-versa.
    const colors: readonly KarstenColor[] = ['W', 'U', 'B', 'R', 'G']
    for (const color of colors) {
      const pipCount = analysisResult.cards
        .filter((c) => !c.isLand && !c.isSideboard && !c.isCommander)
        .reduce((sum, c) => sum + countPipsInCost(c.manaCost ?? '', color) * c.quantity, 0)
      lines.push(`summary,pip_count_${color},${incomplete ? '' : pipCount}`)
    }

    lines.push('', t('# Source access: {model}', { model: t(BLUEPRINT_SOURCE_ACCESS_MODEL) }))
    if (!sourceAccess)
      lines.push(t('# Source access unavailable: incomplete library card metadata'))
    else if (sourceAccess.unsupportedPayments)
      lines.push(t('# Some payments use symbols outside this matrix'))
    lines.push(
      'section,requirement,status,sources,t1_probability,t2_probability,t3_probability,t4_probability'
    )
    for (const row of sourceAccess?.rows ?? []) {
      lines.push(
        [
          'source_access',
          row.colors.join('/'),
          row.status,
          row.sources,
          ...(row.probabilities ?? ['', '', '', '']),
        ].join(',')
      )
    }

    const csv = lines.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.download = `mana-blueprint-${deckName.replace(/\s+/g, '-').toLowerCase()}.csv`
    link.href = URL.createObjectURL(blob)
    link.click()
    URL.revokeObjectURL(link.href)
  }

  const downloadText = () => {
    const url = URL.createObjectURL(new Blob([reportText], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `mana-blueprint-${deckName.replace(/\s+/g, '-').toLowerCase()}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Box>
      <Dialog
        open={textOpen}
        onClose={() => setTextOpen(false)}
        fullWidth
        maxWidth="md"
        aria-labelledby="blueprint-text-title"
      >
        <DialogTitle id="blueprint-text-title" sx={{ color: 'text.primary' }}>
          {t('Text report')}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={12}
            maxRows={20}
            label={t('Analysis report')}
            value={reportText}
            InputProps={{ readOnly: true }}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={downloadText}>{t('Download text')}</Button>
          <Button onClick={() => setTextOpen(false)}>{t('Close')}</Button>
        </DialogActions>
      </Dialog>
      {/* Export Controls */}
      <Box sx={{ display: 'flex', gap: 2, mb: 3, justifyContent: 'flex-end' }}>
        <ButtonGroup variant="contained" disabled={isExporting}>
          <Button
            startIcon={
              isExporting ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon />
            }
            onClick={handleExportClick}
            sx={{
              background: `linear-gradient(135deg, ${BLUEPRINT_COLORS.cyan} 0%, #0097A7 100%)`,
              '&:hover': {
                background: `linear-gradient(135deg, #00E5FF 0%, ${BLUEPRINT_COLORS.cyan} 100%)`,
              },
            }}
          >
            {t('Export Blueprint')}
          </Button>
        </ButtonGroup>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
          <MenuItem onClick={handleExportPNG}>
            <ImageIcon sx={{ mr: 1 }} /> {t('PNG (Social Media)')}
          </MenuItem>
          <MenuItem onClick={handleExportPDF}>
            <PdfIcon sx={{ mr: 1 }} /> {t('PDF (Documentation)')}
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleClose()
              setTextOpen(true)
            }}
          >
            <DownloadIcon sx={{ mr: 1 }} /> {t('Text report (accessible)')}
          </MenuItem>
          <MenuItem onClick={handleExportJSON}>
            <ShareIcon sx={{ mr: 1 }} /> {t('JSON (Backup)')}
          </MenuItem>
          <MenuItem onClick={handleExportCSV}>
            <TableChartIcon sx={{ mr: 1 }} /> {t('CSV (Sheets / Pandas)')}
          </MenuItem>
        </Menu>
      </Box>

      <Typography variant="caption" display="block" sx={{ mb: 1 }}>
        {t(
          'PDF and PNG are visual snapshots. Use Text report for selectable text and the complete deck by zone. CSV contains separate deck and summary tables. These exports use the original deck. For applied swaps, download the Castability recipe.'
        )}
      </Typography>
      <Typography variant="caption" sx={{ display: { xs: 'block', md: 'none' }, mb: 1 }}>
        {t('Scroll horizontally to view the full blueprint. Exports include its entire width.')}
      </Typography>
      <Box
        role="region"
        aria-label={t('Scrollable mana blueprint')}
        tabIndex={0}
        sx={{ overflowX: 'auto' }}
      >
        {/* Blueprint Card - This is what gets exported */}
        <Paper
          ref={blueprintRef}
          data-testid="blueprint-card"
          sx={{
            minWidth: 720,
            background: BLUEPRINT_COLORS.background,
            borderRadius: 3,
            overflow: 'hidden',
            position: 'relative',
            p: 3,
            // Grid pattern overlay
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundImage: `
              linear-gradient(${BLUEPRINT_COLORS.grid}40 1px, transparent 1px),
              linear-gradient(90deg, ${BLUEPRINT_COLORS.grid}40 1px, transparent 1px)
            `,
              backgroundSize: '20px 20px',
              pointerEvents: 'none',
              opacity: 0.5,
            },
          }}
        >
          {/* Header */}
          <Box data-pdf-block sx={{ position: 'relative', zIndex: 1, mb: 3 }}>
            <Box
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
            >
              <Box>
                <Typography
                  variant="overline"
                  sx={{
                    color: BLUEPRINT_COLORS.cyan,
                    fontFamily: 'monospace',
                    letterSpacing: 3,
                    fontSize: '0.75rem',
                  }}
                >
                  {t('◆ MANA BLUEPRINT · ORIGINAL DECK')}
                </Typography>
                <Typography
                  variant="h4"
                  sx={{
                    color: BLUEPRINT_COLORS.text,
                    fontWeight: 700,
                    mt: 0.5,
                  }}
                >
                  {deckName}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Chip
                    label={t(detectedFormat)}
                    size="small"
                    sx={{
                      bgcolor: BLUEPRINT_COLORS.cyanLight,
                      color: BLUEPRINT_COLORS.cyan,
                      fontWeight: 600,
                      fontFamily: 'monospace',
                    }}
                  />
                  <Chip
                    data-testid="blueprint-deck-zones"
                    label={
                      commanderCount > 0
                        ? t('Library: {totalCards} + commander: {commanderCount}', {
                            totalCards: analysisResult.totalCards,
                            commanderCount,
                          })
                        : t('{totalCards} cards', { totalCards: analysisResult.totalCards })
                    }
                    size="small"
                    sx={{
                      bgcolor: BLUEPRINT_COLORS.backgroundLight,
                      color: BLUEPRINT_COLORS.textMuted,
                      fontFamily: 'monospace',
                    }}
                  />
                </Box>
              </Box>

              {/* ManaTuner Logo */}
              <Box sx={{ textAlign: 'right' }}>
                <Typography
                  sx={{
                    color: BLUEPRINT_COLORS.cyan,
                    fontWeight: 700,
                    fontSize: '1rem',
                  }}
                >
                  ManaTuner
                </Typography>
              </Box>
            </Box>
          </Box>

          {/* Deck List - First section for immediate deck identification */}
          {analysisResult.cards && analysisResult.cards.length > 0 && (
            <Box
              sx={{
                position: 'relative',
                zIndex: 1,
                p: 2.5,
                bgcolor: BLUEPRINT_COLORS.backgroundLight,
                borderRadius: 2,
                border: `1px solid ${BLUEPRINT_COLORS.cyan}40`,
                mb: 3,
              }}
            >
              <Typography
                variant="overline"
                sx={{
                  color: BLUEPRINT_COLORS.cyan,
                  fontFamily: 'monospace',
                  letterSpacing: 2,
                  fontSize: '0.65rem',
                }}
              >
                {t('DECK LIST')}
              </Typography>

              {commanderCount > 0 && (
                <Typography
                  sx={{
                    mt: 1,
                    color: BLUEPRINT_COLORS.text,
                    fontFamily: 'monospace',
                    fontSize: '0.75rem',
                  }}
                >
                  {t('COMMANDER ({n}):', { n: commanderCount })}{' '}
                  {analysisResult.cards
                    .filter((card) => card.isCommander && !card.isSideboard)
                    .map((card) => `${card.quantity}x ${card.name}`)
                    .join('; ')}
                </Typography>
              )}
              {/* Maindeck */}
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 3,
                  mt: 2,
                }}
              >
                {/* Lands Column */}
                <Box>
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.cyan,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      mb: 1,
                      pb: 0.5,
                      borderBottom: `1px solid ${BLUEPRINT_COLORS.grid}`,
                    }}
                  >
                    {t('LANDS ({n})', {
                      n: analysisResult.cards
                        .filter((c) => c.isLand && !c.isSideboard && !c.isCommander)
                        .reduce((sum, c) => sum + c.quantity, 0),
                    })}
                  </Typography>
                  <Box
                    tabIndex={0}
                    role="group"
                    aria-label={t('Lands')}
                    sx={{ maxHeight: 200, overflowY: 'auto' }}
                  >
                    {analysisResult.cards
                      .filter((card) => card.isLand && !card.isSideboard && !card.isCommander)
                      .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
                      .map((card, idx) => (
                        <Typography
                          key={idx}
                          sx={{
                            color: BLUEPRINT_COLORS.text,
                            fontFamily: 'monospace',
                            fontSize: '0.7rem',
                            py: 0.25,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              color: BLUEPRINT_COLORS.gold,
                              fontWeight: 600,
                              minWidth: 24,
                              display: 'inline-block',
                            }}
                          >
                            {card.quantity}x
                          </Box>{' '}
                          {card.name}
                        </Typography>
                      ))}
                  </Box>
                </Box>

                {/* Spells Column */}
                <Box>
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.cyan,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      mb: 1,
                      pb: 0.5,
                      borderBottom: `1px solid ${BLUEPRINT_COLORS.grid}`,
                    }}
                  >
                    {t('SPELLS ({n})', {
                      n: analysisResult.cards
                        .filter((c) => !c.isLand && !c.isSideboard && !c.isCommander)
                        .reduce((sum, c) => sum + c.quantity, 0),
                    })}
                  </Typography>
                  <Box
                    tabIndex={0}
                    role="group"
                    aria-label={t('Spells')}
                    sx={{ maxHeight: 200, overflowY: 'auto' }}
                  >
                    {analysisResult.cards
                      .filter((card) => !card.isLand && !card.isSideboard && !card.isCommander)
                      .sort(
                        (a, b) =>
                          a.cmc - b.cmc || b.quantity - a.quantity || a.name.localeCompare(b.name)
                      )
                      .map((card, idx) => (
                        <Typography
                          key={idx}
                          sx={{
                            color: BLUEPRINT_COLORS.text,
                            fontFamily: 'monospace',
                            fontSize: '0.7rem',
                            py: 0.25,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              color: BLUEPRINT_COLORS.gold,
                              fontWeight: 600,
                              minWidth: 24,
                              display: 'inline-block',
                            }}
                          >
                            {card.quantity}x
                          </Box>{' '}
                          {card.name}
                          {card.manaCost && (
                            <Box
                              component="span"
                              sx={{
                                color: BLUEPRINT_COLORS.textMuted,
                                fontSize: '0.6rem',
                                ml: 0.5,
                              }}
                            >
                              ({card.manaCost})
                            </Box>
                          )}
                        </Typography>
                      ))}
                  </Box>
                </Box>
              </Box>

              {/* Sideboard Section */}
              {analysisResult.cards.some((c) => c.isSideboard) && (
                <Box sx={{ mt: 2, pt: 2, borderTop: `1px dashed ${BLUEPRINT_COLORS.grid}` }}>
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.textMuted,
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      mb: 1,
                    }}
                  >
                    {t('SIDEBOARD ({n})', {
                      n: analysisResult.cards
                        .filter((c) => c.isSideboard)
                        .reduce((sum, c) => sum + c.quantity, 0),
                    })}
                  </Typography>
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 0.5,
                      maxHeight: 100,
                      overflowY: 'auto',
                    }}
                  >
                    {analysisResult.cards
                      .filter((card) => card.isSideboard)
                      .sort((a, b) => a.cmc - b.cmc || a.name.localeCompare(b.name))
                      .map((card, idx) => (
                        <Typography
                          key={idx}
                          sx={{
                            color: BLUEPRINT_COLORS.text,
                            fontFamily: 'monospace',
                            fontSize: '0.65rem',
                            py: 0.25,
                            px: 0.75,
                            bgcolor: BLUEPRINT_COLORS.grid,
                            borderRadius: 1,
                            opacity: 0.85,
                          }}
                        >
                          <Box
                            component="span"
                            sx={{
                              color: BLUEPRINT_COLORS.gold,
                              fontWeight: 600,
                            }}
                          >
                            {card.quantity}x
                          </Box>{' '}
                          {card.name}
                        </Typography>
                      ))}
                  </Box>
                </Box>
              )}
            </Box>
          )}

          <Box data-pdf-block sx={{ px: 3, py: 2, color: BLUEPRINT_COLORS.text }}>
            <Typography variant="caption" display="block">
              {t('Engine {version}', { version: engineVersion })}
            </Typography>
            <Typography variant="caption" display="block">
              {t(SCORE_DEFINITIONS.health)}
            </Typography>
            <Typography variant="caption" display="block">
              {t(SCORE_DEFINITIONS.limitation)}{' '}
              {t(
                'Saved lands-only potential: PLAY, no mulligans or ramp, X=2, target turn=max(1, mana value); target spell draw excluded.'
              )}
            </Typography>
            <Typography variant="caption" display="block">
              {t('Share links carry deck, name and tab. Model settings must be selected again.')}
            </Typography>
          </Box>
          {/* Health Score, the same number as the Analyzer verdict */}
          <Box
            data-pdf-block
            sx={{
              position: 'relative',
              zIndex: 1,
              p: 2.5,
              bgcolor: BLUEPRINT_COLORS.backgroundLight,
              borderRadius: 2,
              border: `1px solid ${BLUEPRINT_COLORS.grid}`,
              mb: 3,
            }}
          >
            <Typography
              variant="overline"
              sx={{
                color: BLUEPRINT_COLORS.textMuted,
                fontFamily: 'monospace',
                letterSpacing: 2,
                fontSize: '0.65rem',
              }}
            >
              {t('HEALTH SCORE')}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mt: 1 }}>
              {healthScore !== null && (
                <Typography
                  variant="h2"
                  sx={{
                    color: health.color,
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    lineHeight: 1,
                  }}
                >
                  {healthScore}
                </Typography>
              )}

              <Box sx={{ flex: 1 }}>
                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 1,
                    justifyContent: 'space-between',
                    mb: 0.5,
                  }}
                >
                  <Typography
                    sx={{
                      color: health.color,
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                    }}
                  >
                    {t(health.label)}
                  </Typography>
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.textMuted,
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                    }}
                  >
                    {t(health.description)}
                  </Typography>
                </Box>

                {healthScore !== null && (
                  <>
                    <LinearProgress
                      variant="determinate"
                      aria-label={t('Health Score')}
                      value={healthScore}
                      sx={{
                        height: 8,
                        borderRadius: 4,
                        bgcolor: BLUEPRINT_COLORS.grid,
                        '& .MuiLinearProgress-bar': {
                          borderRadius: 4,
                          background: `linear-gradient(90deg, ${BLUEPRINT_COLORS.error} 0%, ${BLUEPRINT_COLORS.warning} 50%, ${BLUEPRINT_COLORS.success} 100%)`,
                        },
                      }}
                    />

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                      <Typography
                        sx={{
                          color: BLUEPRINT_COLORS.textMuted,
                          fontSize: '0.6rem',
                          fontFamily: 'monospace',
                        }}
                      >
                        {t('NEEDS WORK')}
                      </Typography>
                      <Typography
                        sx={{
                          color: BLUEPRINT_COLORS.textMuted,
                          fontSize: '0.6rem',
                          fontFamily: 'monospace',
                        }}
                      >
                        {t('EXCELLENT')}
                      </Typography>
                    </Box>
                  </>
                )}
              </Box>
            </Box>
          </Box>

          {/* Probability Matrix */}
          {incomplete && (
            <Box
              data-pdf-block
              sx={{ position: 'relative', zIndex: 1, mb: 3, p: 2, color: BLUEPRINT_COLORS.text }}
            >
              <Typography fontWeight={700}>{t('Mana calculations unavailable')}</Typography>
              <Typography>{t('Some library cards could not be identified.')}</Typography>
              {analysisResult.inputWarnings?.map((warning) => (
                <Typography key={warning}>{tm(warning)}</Typography>
              ))}
            </Box>
          )}
          <Box
            hidden={incomplete}
            data-pdf-block={incomplete ? undefined : true}
            sx={{
              position: 'relative',
              zIndex: 1,
              p: 2.5,
              bgcolor: BLUEPRINT_COLORS.backgroundLight,
              borderRadius: 2,
              border: `1px solid ${BLUEPRINT_COLORS.grid}`,
              mb: 3,
            }}
          >
            <Typography
              variant="overline"
              sx={{
                color: BLUEPRINT_COLORS.textMuted,
                fontFamily: 'monospace',
                letterSpacing: 2,
                fontSize: '0.65rem',
              }}
            >
              {t('HYPERGEOMETRIC PROBABILITY MATRIX')}
            </Typography>

            <Typography variant="caption" display="block" sx={{ color: BLUEPRINT_COLORS.text }}>
              {t(BLUEPRINT_SOURCE_ACCESS_MODEL)}
            </Typography>
            {sourceAccess?.unsupportedPayments && (
              <Typography variant="caption" display="block" sx={{ color: BLUEPRINT_COLORS.text }}>
                {t('Some payments use symbols outside this matrix.')}
              </Typography>
            )}
            {sourceAccess?.rows.length ? (
              <Box role="table" aria-label={t('Color source probabilities')}>
                <Box
                  role="row"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '33% repeat(4, minmax(0, 1fr))',
                    gap: 0.5,
                    mt: 2,
                  }}
                >
                  <Typography
                    role="columnheader"
                    variant="caption"
                    sx={{ color: BLUEPRINT_COLORS.cyan }}
                  >
                    {t('Requirement')}
                  </Typography>
                  {['T1', 'T2', 'T3', 'T4'].map((turn) => (
                    <Typography
                      key={turn}
                      role="columnheader"
                      variant="caption"
                      align="center"
                      sx={{ color: BLUEPRINT_COLORS.cyan }}
                    >
                      {turn}
                    </Typography>
                  ))}
                </Box>
                {sourceAccess.rows.map((row) => {
                  const label = row.colors
                    .map((color) => t(color === 'C' ? 'Colorless' : COLOR_NAMES[color]))
                    .join(` ${t('or')} `)
                  return (
                    <Box
                      key={row.colors.join('/')}
                      role="row"
                      sx={{
                        display: 'grid',
                        gridTemplateColumns: '33% repeat(4, minmax(0, 1fr))',
                        gap: 0.5,
                        alignItems: 'center',
                        py: 0.75,
                        borderBottom: `1px solid ${BLUEPRINT_COLORS.grid}40`,
                      }}
                    >
                      <Box role="rowheader">
                        <Typography
                          variant="body2"
                          sx={{
                            color: BLUEPRINT_COLORS.text,
                            fontWeight: 700,
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {label}
                        </Typography>
                        <Typography
                          variant="caption"
                          display="block"
                          sx={{ color: BLUEPRINT_COLORS.textMuted }}
                        >
                          {t(SOURCE_ROW_LABEL[row.status])} · {row.sources}{' '}
                          {row.sources === 1 ? t('source') : t('sources')}
                        </Typography>
                      </Box>
                      {(row.probabilities ?? [null, null, null, null]).map((probability, index) => (
                        <Typography
                          key={index}
                          role="cell"
                          aria-label={
                            probability === null ? t(SOURCE_ROW_LABEL[row.status]) : undefined
                          }
                          sx={{
                            color:
                              probability === null
                                ? BLUEPRINT_COLORS.textMuted
                                : probability < 0.7
                                  ? BLUEPRINT_COLORS.error
                                  : probability < 0.85
                                    ? BLUEPRINT_COLORS.warning
                                    : BLUEPRINT_COLORS.success,
                            fontSize: { xs: '0.68rem', sm: '0.82rem' },
                            fontWeight: 700,
                            textAlign: 'center',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {probability === null ? '—' : pct(probability * 100, 2)}
                        </Typography>
                      ))}
                    </Box>
                  )
                })}
              </Box>
            ) : (
              <Typography
                variant="caption"
                display="block"
                sx={{ color: BLUEPRINT_COLORS.textMuted }}
              >
                {t('No color source rows.')}
              </Typography>
            )}
          </Box>

          {/* Key Stats */}
          <Box
            data-pdf-block
            sx={{
              position: 'relative',
              zIndex: 1,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 2,
              mb: 3,
            }}
          >
            {[
              {
                label: incomplete ? t('Confirmed lands') : t('Lands'),
                value: analysisResult.totalLands,
                icon: '🏔️',
              },
              {
                label: incomplete ? t('Confirmed spells') : t('Spells'),
                value: analysisResult.totalNonLands,
                icon: '⚡',
              },
              {
                label: t('Avg CMC'),
                value: incomplete
                  ? t('Unavailable')
                  : notApplicable === 'no-spells'
                    ? t('Not applicable')
                    : num(analysisResult.averageCMC, 1),
                icon: '📊',
              },
              {
                label: t('Land %'),
                value: incomplete
                  ? t('Unavailable')
                  : pct(Math.round(analysisResult.landRatio * 100)),
                icon: '🎯',
              },
            ].map((stat) => (
              <Box
                key={stat.label}
                sx={{
                  p: 1.5,
                  bgcolor: BLUEPRINT_COLORS.backgroundLight,
                  borderRadius: 2,
                  border: `1px solid ${BLUEPRINT_COLORS.grid}`,
                  textAlign: 'center',
                }}
              >
                <Typography sx={{ fontSize: '1.2rem', mb: 0.5 }}>{stat.icon}</Typography>
                <Typography
                  sx={{
                    color: BLUEPRINT_COLORS.text,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                  }}
                >
                  {stat.value}
                </Typography>
                <Typography
                  sx={{
                    color: BLUEPRINT_COLORS.textMuted,
                    fontFamily: 'monospace',
                    fontSize: '0.65rem',
                    textTransform: 'uppercase',
                  }}
                >
                  {stat.label}
                </Typography>
              </Box>
            ))}
          </Box>

          <Box
            hidden={incomplete}
            data-pdf-block={incomplete ? undefined : true}
            sx={{
              position: 'relative',
              zIndex: 1,
              p: 2.5,
              bgcolor: BLUEPRINT_COLORS.backgroundLight,
              borderRadius: 2,
              border: `1px solid ${BLUEPRINT_COLORS.grid}`,
              mb: 3,
            }}
          >
            <Typography
              variant="overline"
              sx={{
                color: BLUEPRINT_COLORS.textMuted,
                fontFamily: 'monospace',
                letterSpacing: 2,
                fontSize: '0.65rem',
              }}
            >
              {t('OPENING HAND ANALYSIS')}
            </Typography>

            <Box sx={{ mt: 2 }}>
              {[
                {
                  label: t('Perfect Hand (2-4 lands + early play)'),
                  value: analysisResult.mulliganAnalysis.perfectHand,
                  color: BLUEPRINT_COLORS.success,
                },
                {
                  label: t('Good Hand (2-4 lands)'),
                  value: analysisResult.mulliganAnalysis.goodHand,
                  color: BLUEPRINT_COLORS.cyan,
                },
                {
                  label: t('Borderline (1 or 5 lands)'),
                  value: analysisResult.mulliganAnalysis.averageHand,
                  color: BLUEPRINT_COLORS.warning,
                },
                {
                  label: t('Poor Hand (0 or 6 lands)'),
                  value: analysisResult.mulliganAnalysis.poorHand,
                  color: BLUEPRINT_COLORS.error,
                },
              ].map((item) => (
                <Box
                  key={item.label}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    py: 0.75,
                    borderBottom: `1px solid ${BLUEPRINT_COLORS.grid}40`,
                  }}
                >
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.textMuted,
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                    }}
                  >
                    {item.label}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box
                      sx={{
                        width: 60,
                        height: 6,
                        bgcolor: BLUEPRINT_COLORS.grid,
                        borderRadius: 3,
                        overflow: 'hidden',
                      }}
                    >
                      <Box
                        sx={{
                          width: `${item.value}%`,
                          height: '100%',
                          bgcolor: item.color,
                          borderRadius: 3,
                        }}
                      />
                    </Box>
                    <Typography
                      sx={{
                        color: item.color,
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        minWidth: 40,
                        textAlign: 'right',
                      }}
                    >
                      {pct(item.value)}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Top Recommendations */}
          {!incomplete && analysisResult.recommendations.length > 0 && (
            <Box
              data-pdf-block
              sx={{
                position: 'relative',
                zIndex: 1,
                p: 2.5,
                bgcolor: BLUEPRINT_COLORS.backgroundLight,
                borderRadius: 2,
                border: `1px solid ${BLUEPRINT_COLORS.grid}`,
                mb: 3,
              }}
            >
              <Typography
                variant="overline"
                sx={{
                  color: BLUEPRINT_COLORS.textMuted,
                  fontFamily: 'monospace',
                  letterSpacing: 2,
                  fontSize: '0.65rem',
                }}
              >
                {t('💡 SUGGESTIONS')}
              </Typography>

              <Typography
                sx={{
                  color: BLUEPRINT_COLORS.textMuted,
                  fontFamily: 'monospace',
                  fontSize: '0.6rem',
                  fontStyle: 'italic',
                  mt: 0.5,
                  mb: 1.5,
                  opacity: 0.8,
                }}
              >
                {t(
                  '⚠️ Heuristics only — not mathematical certainties. Your meta and playstyle matter.'
                )}
              </Typography>

              <Box>
                {analysisResult.recommendations.slice(0, 3).map((rec, idx) => (
                  <Typography
                    key={idx}
                    sx={{
                      color: BLUEPRINT_COLORS.text,
                      fontFamily: 'monospace',
                      fontSize: '0.8rem',
                      py: 0.5,
                      pl: 2,
                      borderLeft: `2px solid ${BLUEPRINT_COLORS.gold}40`,
                      mb: 1,
                      opacity: 0.9,
                    }}
                  >
                    {tm(rec)}
                  </Typography>
                ))}
              </Box>
            </Box>
          )}

          {/* Footer */}
          <Divider sx={{ borderColor: BLUEPRINT_COLORS.grid, my: 2 }} />

          <Box
            sx={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Typography
              sx={{
                color: BLUEPRINT_COLORS.textMuted,
                fontFamily: 'monospace',
                fontSize: '0.7rem',
              }}
            >
              {t('Generated {date} • manatuner.app', { date: date(new Date()) })}
            </Typography>

            <Typography
              sx={{
                color: BLUEPRINT_COLORS.cyan,
                fontFamily: 'monospace',
                fontSize: '0.7rem',
              }}
            >
              {t('#ManaTunerBlueprint')}
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  )
}

export default ManaBlueprint
