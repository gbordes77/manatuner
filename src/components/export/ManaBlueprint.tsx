import { analysisTextReport, csvText, csvDeckComment } from '../../utils/analysisText'
import { paginateBlueprint } from '../../utils/pdfPagination'
import { SCORE_DEFINITIONS } from '../../data/scoreDefinitions'
import { version as engineVersion } from '../../../package.json'
import { healthScoreBand } from '../../utils/healthScore'
import { calculateStabilityScore } from './manaStability'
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
import React, { useRef, useState } from 'react'
import { COLOR_NAMES, type WUBRGColor } from '../../constants/manaColors'
import { AnalysisResult } from '../../services/deckAnalyzer'
import { countPipsInCost, type KarstenColor } from '../../utils/manaCostParser'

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

// Mana Stability Index thresholds
const getStabilityLevel = (
  score: number | null
): {
  label: string
  color: string
  description: string
} => {
  if (score === null)
    return {
      label: 'Unavailable',
      color: BLUEPRINT_COLORS.textMuted,
      description: 'Unrepresented payment symbols',
    }
  const { label, severity } = healthScoreBand(score)
  return {
    label,
    color: severity === 'info' ? BLUEPRINT_COLORS.cyan : BLUEPRINT_COLORS[severity],
    description: 'Weighted color access and land balance; not spell castability',
  }
}

interface ManaBlueprintProps {
  analysisResult: AnalysisResult
  deckName?: string
  format?: string
}

export const ManaBlueprint: React.FC<ManaBlueprintProps> = ({
  analysisResult,
  deckName = 'Unnamed Deck',
  format,
}) => {
  const blueprintRef = useRef<HTMLDivElement>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const reportText = analysisTextReport(analysisResult, deckName)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)

  const stabilityScore = calculateStabilityScore(analysisResult)
  const notApplicable = analysisResult.manaAssessmentNotApplicable
  const stability = notApplicable
    ? {
        label: 'Not applicable',
        color: BLUEPRINT_COLORS.textMuted,
        description: notApplicable === 'no-spells' ? 'No spells in the main deck' : 'Modeled spell costs require no mana',
      }
    : getStabilityLevel(stabilityScore)

  const commanderCount = analysisResult.cards
    .filter((card) => card.isCommander && !card.isSideboard)
    .reduce((total, card) => total + card.quantity, 0)

  // Auto-detect format based on deck size
  const detectedFormat =
    format ||
    (analysisResult.totalCards <= 45
      ? 'Limited'
      : analysisResult.totalCards >= 99
        ? 'Commander'
        : 'Constructed')

  // Get active colors from the deck
  const activeColors = (Object.keys(analysisResult.colorDistribution) as WUBRGColor[]).filter(
    (color) => analysisResult.colorDistribution[color] > 0
  )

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
          if (!context) throw new Error('PDF canvas unavailable')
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
        targetTurn: 'max(1, mana value)',
        targetSpellDrawIncluded: false,
        note: 'Saved lands-only potential, not interactive Castability settings.',
      },
      stabilityScore,
      analysis: analysisResult,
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
    lines.push('# ManaTuner CSV export')
    lines.push(csvDeckComment(deckName))
    lines.push(`# Format: ${detectedFormat}`)
    lines.push(`# Generated: ${new Date().toISOString()}`)
    lines.push(`# Stability: ${stabilityScore ?? stability.label}`)
    lines.push(`# Engine: ${engineVersion}`)
    for (const [index, definition] of Object.entries(SCORE_DEFINITIONS)) {
      lines.push(`# ${index}: ${escape(definition)}`)
    }
    lines.push(
      '# Model: saved lands-only potential; PLAY; no mulligans or ramp; X=2; target turn=max(1 mana value); target spell draw excluded'
    )
    lines.push(
      '# Share links carry deck/name/tab only; interactive model settings are not transported'
    )
    lines.push('')

    lines.push(
      'section,card_name,quantity,cmc,mana_cost,colors,is_land,produces,is_sideboard,is_commander'
    )
    for (const card of analysisResult.cards) {
      const producesColors = card.landMetadata?.produces?.join('|') ?? ''
      lines.push(
        [
          'deck',
          escape(card.name),
          card.quantity,
          card.cmc ?? 0,
          escape(card.manaCost ?? ''),
          escape((card.colors ?? []).join('|')),
          card.isLand ? 'true' : 'false',
          escape(producesColors),
          Boolean(card.isSideboard),
          Boolean(card.isCommander),
        ].join(',')
      )
    }

    lines.push('')
    lines.push('section,metric,value')
    lines.push(`summary,total_cards,${analysisResult.totalCards ?? ''}`)
    lines.push(`summary,total_lands,${analysisResult.totalLands ?? ''}`)
    lines.push(`summary,land_ratio,${analysisResult.landRatio ?? ''}`)
    lines.push(`summary,average_cmc,${notApplicable === 'no-spells' ? '' : analysisResult.averageCMC}`)
    // effective_sources_X: number of lands in the deck that produce color X
    // (weighted by quantity). This is what the Karsten table compares against.
    for (const [color, count] of Object.entries(analysisResult.colorDistribution ?? {})) {
      lines.push(`summary,effective_sources_${color},${count}`)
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
      lines.push(`summary,pip_count_${color},${pipCount}`)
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
          Text report
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={12}
            maxRows={20}
            label="Analysis report"
            value={reportText}
            InputProps={{ readOnly: true }}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={downloadText}>Download text</Button>
          <Button onClick={() => setTextOpen(false)}>Close</Button>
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
            Export Blueprint
          </Button>
        </ButtonGroup>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
          <MenuItem onClick={handleExportPNG}>
            <ImageIcon sx={{ mr: 1 }} /> PNG (Social Media)
          </MenuItem>
          <MenuItem onClick={handleExportPDF}>
            <PdfIcon sx={{ mr: 1 }} /> PDF (Documentation)
          </MenuItem>
          <MenuItem
            onClick={() => {
              handleClose()
              setTextOpen(true)
            }}
          >
            <DownloadIcon sx={{ mr: 1 }} /> Text report (accessible)
          </MenuItem>
          <MenuItem onClick={handleExportJSON}>
            <ShareIcon sx={{ mr: 1 }} /> JSON (Backup)
          </MenuItem>
          <MenuItem onClick={handleExportCSV}>
            <TableChartIcon sx={{ mr: 1 }} /> CSV (Sheets / Pandas)
          </MenuItem>
        </Menu>
      </Box>

      <Typography variant="caption" display="block" sx={{ mb: 1 }}>
        PDF and PNG are visual snapshots. Use Text report for selectable text and the complete deck
        by zone. CSV contains separate deck and summary tables.
      </Typography>
      <Typography variant="caption" sx={{ display: { xs: 'block', md: 'none' }, mb: 1 }}>
        Scroll horizontally to view the full blueprint. Exports include its entire width.
      </Typography>
      <Box
        role="region"
        aria-label="Scrollable mana blueprint"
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
                  ◆ MANA BLUEPRINT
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
                    label={detectedFormat}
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
                        ? `Library: ${analysisResult.totalCards} + commander: ${commanderCount}`
                        : `${analysisResult.totalCards} cards`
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
                DECK LIST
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
                  COMMANDER ({commanderCount}):{' '}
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
                    LANDS (
                    {analysisResult.cards
                      .filter((c) => c.isLand && !c.isSideboard && !c.isCommander)
                      .reduce((sum, c) => sum + c.quantity, 0)}
                    )
                  </Typography>
                  <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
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
                    SPELLS (
                    {analysisResult.cards
                      .filter((c) => !c.isLand && !c.isSideboard && !c.isCommander)
                      .reduce((sum, c) => sum + c.quantity, 0)}
                    )
                  </Typography>
                  <Box sx={{ maxHeight: 200, overflowY: 'auto' }}>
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
                    SIDEBOARD (
                    {analysisResult.cards
                      .filter((c) => c.isSideboard)
                      .reduce((sum, c) => sum + c.quantity, 0)}
                    )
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
              Engine {engineVersion} · {SCORE_DEFINITIONS.blueprint}
            </Typography>
            <Typography variant="caption" display="block">
              {SCORE_DEFINITIONS.health} {SCORE_DEFINITIONS.mulligan}
            </Typography>
            <Typography variant="caption" display="block">
              {SCORE_DEFINITIONS.limitation} Saved lands-only potential: PLAY, no mulligans or ramp,
              X=2, target turn=max(1, mana value); target spell draw excluded.
            </Typography>
            <Typography variant="caption" display="block">
              Share links carry deck, name and tab. Model settings must be selected again.
            </Typography>
          </Box>
          {/* Mana Stability Index */}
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
              HEURISTIC MANA STABILITY INDEX
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mt: 1 }}>
              {stabilityScore !== null && (
                <Typography
                  variant="h2"
                  sx={{
                    color: stability.color,
                    fontWeight: 800,
                    fontFamily: 'monospace',
                    lineHeight: 1,
                  }}
                >
                  {stabilityScore}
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
                      color: stability.color,
                      fontWeight: 700,
                      fontFamily: 'monospace',
                      fontSize: '0.9rem',
                    }}
                  >
                    {stability.label}
                  </Typography>
                  <Typography
                    sx={{
                      color: BLUEPRINT_COLORS.textMuted,
                      fontFamily: 'monospace',
                      fontSize: '0.75rem',
                    }}
                  >
                    {stability.description}
                  </Typography>
                </Box>

                {stabilityScore !== null && (
                  <>
                    <LinearProgress
                      variant="determinate"
                      value={stabilityScore}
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
                        UNSTABLE
                      </Typography>
                      <Typography
                        sx={{
                          color: BLUEPRINT_COLORS.textMuted,
                          fontSize: '0.6rem',
                          fontFamily: 'monospace',
                        }}
                      >
                        HIGH INDEX
                      </Typography>
                    </Box>
                  </>
                )}
              </Box>
            </Box>
          </Box>

          {/* Probability Matrix */}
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
              HYPERGEOMETRIC PROBABILITY MATRIX
            </Typography>

            {/* Table Header */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: '80px repeat(4, 1fr)',
                gap: 1,
                mt: 2,
                mb: 1,
              }}
            >
              <Box />
              {['T1', 'T2', 'T3', 'T4'].map((turn) => (
                <Typography
                  key={turn}
                  sx={{
                    color: BLUEPRINT_COLORS.cyan,
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    textAlign: 'center',
                    fontSize: '0.85rem',
                  }}
                >
                  {turn}
                </Typography>
              ))}
            </Box>

            {/* Color Rows */}
            {activeColors.map((color) => {
              const probs = [
                analysisResult.probabilities.turn1.specificColors[color],
                analysisResult.probabilities.turn2.specificColors[color],
                analysisResult.probabilities.turn3.specificColors[color],
                analysisResult.probabilities.turn4.specificColors[color],
              ]

              return (
                <Box
                  key={color}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '80px repeat(4, 1fr)',
                    gap: 1,
                    py: 0.75,
                    borderBottom: `1px solid ${BLUEPRINT_COLORS.grid}40`,
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <i
                      className={`ms ms-${color.toLowerCase()} ms-cost`}
                      style={{
                        fontSize: 20,
                        filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))',
                      }}
                    />
                    <Typography
                      sx={{
                        color: BLUEPRINT_COLORS.text,
                        fontFamily: 'monospace',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                      }}
                    >
                      {COLOR_NAMES[color]}
                    </Typography>
                  </Box>

                  {probs.map((prob, idx) => {
                    const percentage = Math.round((prob || 0) * 100)
                    let probColor = BLUEPRINT_COLORS.success
                    if (percentage < 70) probColor = BLUEPRINT_COLORS.error
                    else if (percentage < 85) probColor = BLUEPRINT_COLORS.warning

                    return (
                      <Typography
                        key={idx}
                        sx={{
                          color: probColor,
                          fontFamily: 'monospace',
                          fontWeight: 600,
                          textAlign: 'center',
                          fontSize: '0.9rem',
                        }}
                      >
                        {percentage}%
                      </Typography>
                    )
                  })}
                </Box>
              )
            })}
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
              { label: 'Lands', value: analysisResult.totalLands, icon: '🏔️' },
              { label: 'Spells', value: analysisResult.totalNonLands, icon: '⚡' },
              { label: 'Avg CMC', value: notApplicable === 'no-spells' ? 'Not applicable' : analysisResult.averageCMC.toFixed(1), icon: '📊' },
              {
                label: 'Land %',
                value: `${Math.round(analysisResult.landRatio * 100)}%`,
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

          {/* Mulligan Analysis */}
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
              OPENING HAND ANALYSIS
            </Typography>

            <Box sx={{ mt: 2 }}>
              {[
                {
                  label: 'Perfect Hand (2-4 lands + early play)',
                  value: analysisResult.mulliganAnalysis.perfectHand,
                  color: BLUEPRINT_COLORS.success,
                },
                {
                  label: 'Good Hand (2-4 lands)',
                  value: analysisResult.mulliganAnalysis.goodHand,
                  color: BLUEPRINT_COLORS.cyan,
                },
                {
                  label: 'Borderline (1 or 5 lands)',
                  value: analysisResult.mulliganAnalysis.averageHand,
                  color: BLUEPRINT_COLORS.warning,
                },
                {
                  label: 'Poor Hand (0 or 6 lands)',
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
                      {item.value}%
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>

          {/* Top Recommendations */}
          {analysisResult.recommendations.length > 0 && (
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
                💡 SUGGESTIONS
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
                ⚠️ Heuristics only — not mathematical certainties. Your meta and playstyle matter.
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
                    {rec}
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
              Generated {new Date().toLocaleDateString()} • manatuner.app
            </Typography>

            <Typography
              sx={{
                color: BLUEPRINT_COLORS.cyan,
                fontFamily: 'monospace',
                fontSize: '0.7rem',
              }}
            >
              #ManaTunerBlueprint
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  )
}

export default ManaBlueprint
