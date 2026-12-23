import { CompareView } from '../components/analyzer/CompareView'
import { deckColors } from '../utils/deckColors'
import { hasCurrentHealth, healthScoreBand, OLDER_HEALTH } from '../utils/healthScore'
import { getManaAssessmentNotApplicable, hasIncompleteLibrary } from '../utils/manaAssessment'
import AnalyticsIcon from '@mui/icons-material/Analytics'
import CheckIcon from '@mui/icons-material/CheckCircle'
import CloseIcon from '@mui/icons-material/Close'
import CompareIcon from '@mui/icons-material/CompareArrows'
import DeleteIcon from '@mui/icons-material/Delete'
import DeleteAllIcon from '@mui/icons-material/DeleteForever'
import DownloadIcon from '@mui/icons-material/Download'
import HistoryIcon from '@mui/icons-material/History'
import LoadIcon from '@mui/icons-material/OpenInNew'
import UncheckedIcon from '@mui/icons-material/RadioButtonUnchecked'
import SearchIcon from '@mui/icons-material/Search'
import SortIcon from '@mui/icons-material/Sort'
import StorageIcon from '@mui/icons-material/Storage'
import { SEO } from '../components/common/SEO'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import React, { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useI18n, useLocalizedNavigate, msg } from '../i18n'
import { AnimatedContainer } from '../components/common/AnimatedContainer'
import { AnalysisRecord, clearAllLocalData, exportAnalyses, PrivacyStorage } from '../lib/privacy'
import { AppDispatch, persistor } from '../store'
import { clearAnalyzer, setDeckList, setDeckName } from '../store/slices/analyzerSlice'
import { deckNameText } from '../utils/deckNameText'

const MANA_COLORS_MAP: Record<string, string> = {
  W: '#F9FAF4',
  U: '#0E68AB',
  B: '#150B00',
  R: '#D3202A',
  G: '#00733E',
}

// ─── Health Badge ───────────────────────────────────────────────────────────

const HealthBadge: React.FC<{
  consistency: number
  unavailable?: boolean
  outdated?: boolean
  size?: 'small' | 'large'
}> = ({ consistency, unavailable, outdated, size = 'large' }) => {
  const { t, pct } = useI18n()
  if (unavailable)
    return <Typography color="text.secondary">{t('Health Score unavailable')}</Typography>
  if (outdated) return <Typography color="text.secondary">{t(OLDER_HEALTH)}</Typography>
  const percent = Math.round(consistency * 100)
  const { label, severity } = healthScoreBand(percent)
  const color = severity === 'info' ? 'primary' : severity

  return (
    <Box sx={{ textAlign: 'center' }}>
      <Typography
        variant={size === 'large' ? 'h4' : 'h5'}
        fontWeight="bold"
        color={`${color}.main`}
      >
        {pct(percent)}
      </Typography>
      <Chip
        label={t(label)}
        color={color as 'success' | 'primary' | 'warning' | 'error'}
        size="small"
      />
    </Box>
  )
}

// ─── Analysis Card ──────────────────────────────────────────────────────────

const AnalysisCard: React.FC<{
  analysis: AnalysisRecord
  onLoad: () => void
  onDelete: () => void
  compareMode: boolean
  selected: boolean
  onToggleSelect: () => void
}> = ({ analysis, onLoad, onDelete, compareMode, selected, onToggleSelect }) => {
  const i18n = useI18n()
  const { t, tm, num, date: formatDate } = i18n
  const colors: string[] = deckColors(analysis.analysis)
  const totalCards = analysis.analysis?.totalCards || 0
  const totalLands = analysis.analysis?.totalLands || 0
  const incomplete = hasIncompleteLibrary(analysis.analysis)
  const notApplicable = getManaAssessmentNotApplicable(analysis.analysis)
  const avgCMC = incomplete
    ? t('Unavailable')
    : notApplicable === 'no-spells'
      ? t('Not applicable')
      : analysis.analysis?.averageCMC == null
        ? '—'
        : num(analysis.analysis.averageCMC, 2)
  const consistency = analysis.consistency ?? analysis.analysis?.consistency ?? 0
  const date = formatDate(analysis.date || analysis.timestamp)

  return (
    <Card
      onClick={compareMode && !analysis.recoveryOnly ? onToggleSelect : undefined}
      sx={{
        height: '100%',
        transition: 'all 0.2s',
        cursor: compareMode ? 'pointer' : 'default',
        border: selected ? '2px solid' : '2px solid transparent',
        borderColor: selected ? 'primary.main' : 'transparent',
        '&:hover': { boxShadow: 4, transform: 'translateY(-2px)' },
      }}
    >
      <CardContent sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Compare checkbox */}
        {compareMode && (
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: -1, mt: -1, mr: -1 }}>
            <Checkbox
              disabled={analysis.recoveryOnly}
              checked={selected}
              icon={<UncheckedIcon />}
              checkedIcon={<CheckIcon />}
              color="primary"
            />
          </Box>
        )}

        {/* Header: name + colors */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            mb: 2,
          }}
        >
          <Box sx={{ flex: 1, mr: 1 }}>
            <Typography variant="h6" fontWeight="bold" noWrap>
              {analysis.deckName ? deckNameText(analysis.deckName, i18n) : t('Unnamed Deck')}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {date}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 0.5 }}>
            {colors.map((c) => (
              <Box
                key={c}
                sx={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  bgcolor: MANA_COLORS_MAP[c] || '#888',
                  border: c === 'W' ? '1px solid #ccc' : 'none',
                }}
              />
            ))}
          </Box>
        </Box>

        {/* Health Score */}
        {analysis.recoveryOnly ? (
          <Alert severity="info">
            {t('Saved result unavailable. Load the original deck to analyze it again.')}
          </Alert>
        ) : notApplicable ? (
          <Typography color="text.secondary">{t('Health Score not applicable')}</Typography>
        ) : (
          <HealthBadge
            consistency={consistency}
            unavailable={analysis.analysis?.consistencyUnavailable || incomplete}
            outdated={!hasCurrentHealth(analysis.analysis)}
            size="small"
          />
        )}
        {analysis.analysis?.consistencyUnavailable &&
          analysis.analysis?.colorAccessNotes?.map((note: string) => (
            <Typography key={note} variant="caption">
              {tm(note)}
            </Typography>
          ))}

        {/* Stats */}
        <Box sx={{ display: 'flex', justifyContent: 'space-around', my: 2 }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" fontWeight="bold">
              {analysis.recoveryOnly ? '—' : totalCards}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('Cards')}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" fontWeight="bold">
              {analysis.recoveryOnly ? '—' : totalLands}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {incomplete ? t('Confirmed lands') : t('Lands')}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" fontWeight="bold">
              {avgCMC}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('Avg CMC')}
            </Typography>
          </Box>
        </Box>

        {/* Land ratio bar */}
        {totalCards > 0 && !incomplete && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              {t('Land ratio: {n}%', { n: num((totalLands / totalCards) * 100, 1) })}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={(totalLands / totalCards) * 100}
              sx={{ height: 6, borderRadius: 3 }}
            />
          </Box>
        )}

        {/* Actions */}
        {!compareMode && (
          <Box sx={{ mt: 'auto', display: 'flex', gap: 1, pt: 1 }}>
            <Button
              variant="contained"
              size="small"
              startIcon={<LoadIcon />}
              onClick={onLoad}
              sx={{ flex: 1 }}
            >
              {t('Load in Analyzer')}
            </Button>
            <Tooltip title={t('Delete this analysis')}>
              <IconButton size="small" color="error" onClick={onDelete}>
                <DeleteIcon />
              </IconButton>
            </Tooltip>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────

const MyAnalysesPage: React.FC = () => {
  const i18n = useI18n()
  const { t, tn, tm, href } = i18n

  const navigate = useLocalizedNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const [analyses, setAnalyses] = useState<AnalysisRecord[]>([])
  const [historyWarnings, setHistoryWarnings] = useState<string[]>([])
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id?: string; all?: boolean }>({
    open: false,
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'date' | 'score' | 'name'>('date')
  const [colorFilter, setColorFilter] = useState<Array<'W' | 'U' | 'B' | 'R' | 'G'>>([])
  const [compareMode, setCompareMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [compareDialog, setCompareDialog] = useState(false)

  useEffect(() => {
    const result = PrivacyStorage.readHistory()
    setAnalyses(result.records)
    setHistoryWarnings(result.warnings)
  }, [])

  const handleExport = () => {
    let data: string
    try {
      data = exportAnalyses()
    } catch (error) {
      setHistoryWarnings([error instanceof Error ? error.message : msg('Export failed.')])
      return
    }
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `manatuner-backup-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleLoad = (analysis: AnalysisRecord) => {
    dispatch(clearAnalyzer())
    dispatch(setDeckName(analysis.deckName || ''))
    dispatch(setDeckList(analysis.deckList || ''))
    navigate('/analyzer')
  }

  const handleDelete = (id: string) => {
    try {
      PrivacyStorage.deleteAnalysis(id)
      const result = PrivacyStorage.readHistory()
      setAnalyses(result.records)
      setHistoryWarnings(result.warnings)
      setDeleteDialog({ open: false })
    } catch (error) {
      setHistoryWarnings([
        error instanceof Error ? error.message : msg('Delete failed. No history was changed.'),
      ])
    }
  }

  const handleClearAll = () => {
    clearAllLocalData()
    dispatch(clearAnalyzer())
    void persistor.purge()
    setAnalyses([])
    setDeleteDialog({ open: false })
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const handleStartCompare = () => {
    setCompareMode(true)
    setSelectedIds([])
  }

  const handleCancelCompare = () => {
    setCompareMode(false)
    setSelectedIds([])
  }

  // Filter and sort analyses
  const filteredAnalyses = analyses
    .filter((a) => {
      // Search filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        if (
          !deckNameText(a.deckName || '', i18n)
            .toLowerCase()
            .includes(q)
        )
          return false
      }
      // Color filter
      if (colorFilter.length > 0) {
        const colors: string[] = deckColors(a.analysis)
        if (!colorFilter.every((c) => colors.includes(c))) return false
      }
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'score') {
        const scoreA =
          a.recoveryOnly ||
          hasIncompleteLibrary(a.analysis) ||
          a.analysis?.consistencyUnavailable ||
          !hasCurrentHealth(a.analysis) ||
          getManaAssessmentNotApplicable(a.analysis)
            ? -1
            : (a.consistency ?? a.analysis?.consistency ?? 0)
        const scoreB =
          b.recoveryOnly ||
          hasIncompleteLibrary(b.analysis) ||
          b.analysis?.consistencyUnavailable ||
          !hasCurrentHealth(b.analysis) ||
          getManaAssessmentNotApplicable(b.analysis)
            ? -1
            : (b.consistency ?? b.analysis?.consistency ?? 0)
        return scoreB - scoreA
      }
      if (sortBy === 'name') {
        return (a.deckName || '').localeCompare(b.deckName || '')
      }
      return b.timestamp - a.timestamp // date desc
    })

  const selectedA = analyses.find((a) => a.id === selectedIds[0])
  const selectedB = analyses.find((a) => a.id === selectedIds[1])

  const WUBRG = ['W', 'U', 'B', 'R', 'G'] as const
  type ManaColor = (typeof WUBRG)[number]
  const toggleColor = (c: ManaColor) => {
    setColorFilter((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4, position: 'relative' }}>
      <SEO
        title={t('My Saved Deck Analyses | ManaTuner')}
        description={t(
          'View and manage your saved MTG deck analyses. Compare mana base results, reload past analyses, and track your deck building progress.'
        )}
        path="/my-analyses"
        noindex
      />
      {historyWarnings.map((message, index) => (
        <Alert severity="warning" key={index} sx={{ mb: 1 }}>
          {tm(message)}
        </Alert>
      ))}

      {/* Header */}
      <AnimatedContainer animation="fadeInUp">
        <Box sx={{ textAlign: 'center', mb: 5 }}>
          <Typography
            variant="h2"
            component="h1"
            className="mt-page-title"
            color="text.primary"
            gutterBottom
            sx={{
              fontWeight: 800,
              fontSize: { xs: '2rem', md: '3rem' },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
            }}
          >
            <HistoryIcon sx={{ fontSize: { xs: 40, md: 56 }, color: '#1976d2' }} />
            {t('My Analyses')}
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            {t('Your saved deck analyses, stored locally in your browser')}
          </Typography>
        </Box>
      </AnimatedContainer>

      {/* Storage Info + Actions */}
      <Paper
        sx={{
          p: 3,
          mb: 4,
          borderRadius: 3,
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 50%, #9c27b0 100%)',
          color: 'white',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <StorageIcon sx={{ fontSize: 28 }} />
            <Typography variant="h6" fontWeight={700}>
              {tn('{n} analysis saved', '{n} analyses saved', analyses.length)}
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, minWidth: 0 }}>
            {!compareMode ? (
              <>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<CompareIcon />}
                  onClick={handleStartCompare}
                  disabled={analyses.length < 2}
                  sx={{
                    bgcolor: 'white',
                    color: '#9c27b0',
                    fontWeight: 700,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' },
                    '&:disabled': {
                      bgcolor: 'rgba(255,255,255,0.3)',
                      color: 'rgba(255,255,255,0.5)',
                    },
                  }}
                >
                  {t('Compare')}
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<DownloadIcon />}
                  onClick={handleExport}
                  disabled={analyses.length === 0}
                  sx={{
                    bgcolor: 'white',
                    color: '#1976d2',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' },
                  }}
                >
                  {t('Export')}
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<DeleteAllIcon />}
                  onClick={() => setDeleteDialog({ open: true, all: true })}
                  disabled={analyses.length === 0}
                  sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white' }}
                >
                  {t('Clear All')}
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<CompareIcon />}
                  onClick={() => setCompareDialog(true)}
                  disabled={selectedIds.length !== 2}
                  sx={{
                    bgcolor: 'white',
                    color: '#9c27b0',
                    fontWeight: 700,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.9)' },
                  }}
                >
                  {t('Compare Selected ({n}/2)', { n: selectedIds.length })}
                </Button>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<CloseIcon />}
                  onClick={handleCancelCompare}
                  sx={{ borderColor: 'rgba(255,255,255,0.5)', color: 'white' }}
                >
                  {t('Cancel')}
                </Button>
              </>
            )}
          </Box>
        </Box>
        {compareMode && (
          <Typography variant="body2" sx={{ mt: 1, opacity: 0.9 }}>
            {t('Select 2 analyses to compare side by side')}
          </Typography>
        )}
      </Paper>

      {/* Feature Tips */}
      {analyses.length > 0 && !compareMode && (
        <Paper
          sx={{
            p: 2,
            mb: 3,
            borderRadius: 2,
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography
            variant="subtitle2"
            color="text.secondary"
            sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}
          >
            {t('What you can do here:')}
          </Typography>
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Chip
              icon={<LoadIcon sx={{ fontSize: 16 }} />}
              label={t('Load a deck back into Analyzer')}
              size="small"
              variant="outlined"
              onClick={() => {}}
              sx={{ cursor: 'default' }}
            />
            <Chip
              icon={<CompareIcon sx={{ fontSize: 16 }} />}
              label={t('Compare 2 builds side by side')}
              size="small"
              variant="outlined"
              color="secondary"
              onClick={analyses.length >= 2 ? handleStartCompare : undefined}
              sx={{ cursor: analyses.length >= 2 ? 'pointer' : 'default' }}
            />
            <Chip
              icon={<DownloadIcon sx={{ fontSize: 16 }} />}
              label={t('Export all as JSON backup')}
              size="small"
              variant="outlined"
              onClick={handleExport}
              sx={{ cursor: 'pointer' }}
            />
            <Chip
              icon={<DeleteIcon sx={{ fontSize: 16 }} />}
              label={t('Delete individually')}
              size="small"
              variant="outlined"
              sx={{ cursor: 'default' }}
            />
          </Box>
        </Paper>
      )}

      {/* Filters & Sort */}
      {analyses.length > 1 && (
        <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder={t('Search by name...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                </InputAdornment>
              ),
            }}
            sx={{ minWidth: 200, flex: 1 }}
          />
          <Select
            size="small"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'date' | 'score' | 'name')}
            startAdornment={<SortIcon sx={{ mr: 0.5, fontSize: 20, color: 'text.secondary' }} />}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="date">{t('Newest first')}</MenuItem>
            <MenuItem value="score">{t('Best score')}</MenuItem>
            <MenuItem value="name">{t('Name A-Z')}</MenuItem>
          </Select>
          <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
              {t('Colors:')}
            </Typography>
            {WUBRG.map((c) => (
              <Box
                key={c}
                onClick={() => toggleColor(c)}
                sx={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  bgcolor: MANA_COLORS_MAP[c] || '#888',
                  border: colorFilter.includes(c) ? '3px solid' : '2px solid transparent',
                  borderColor: colorFilter.includes(c) ? 'primary.main' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  opacity: colorFilter.length > 0 && !colorFilter.includes(c) ? 0.4 : 1,
                  boxShadow: c === 'W' ? 'inset 0 0 0 1px #ccc' : 'none',
                  '&:hover': { transform: 'scale(1.2)' },
                }}
              />
            ))}
            {colorFilter.length > 0 && (
              <Chip
                label={t('Clear')}
                size="small"
                onDelete={() => setColorFilter([])}
                sx={{ ml: 0.5 }}
              />
            )}
          </Box>
        </Box>
      )}

      {/* Analyses Grid */}
      {analyses.length === 0 ? (
        <Card
          sx={{
            borderRadius: 3,
            border: '2px dashed',
            borderColor: 'divider',
            bgcolor: 'transparent',
          }}
          data-testid="my-analyses-empty"
        >
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <AnalyticsIcon sx={{ fontSize: 48, color: '#1976d2', mb: 2 }} />
            <Typography variant="h6" gutterBottom>
              {t('No saved analyses yet')}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mb: 2, maxWidth: 420, mx: 'auto' }}
            >
              {t(
                'Analyze a deck and it will be saved in this browser automatically. Card lookups use Scryfall; external requests are described in Privacy. Or open a sample in one click:'
              )}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                gap: 1,
                justifyContent: 'center',
                flexWrap: 'wrap',
                mb: 2.5,
              }}
            >
              <Button
                size="small"
                variant="outlined"
                onClick={() => navigate('/analyzer?sample=midrange')}
              >
                {t('Constructed midrange')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => navigate('/analyzer?sample=aggro')}
              >
                {t('Aggro ramp sample')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                onClick={() => navigate('/analyzer?sample=edh')}
              >
                {t('Commander (100c)')}
              </Button>
            </Box>
            <Button
              variant="contained"
              onClick={() => navigate('/analyzer')}
              startIcon={<AnalyticsIcon />}
            >
              {t('Analyze a Deck')}
            </Button>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
              {t('Tip: use Export / Import JSON here once you have at least one saved analysis.')}
            </Typography>
          </CardContent>
        </Card>
      ) : filteredAnalyses.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            {t('No analyses match your filters')}
          </Typography>
          <Button
            size="small"
            onClick={() => {
              setSearchQuery('')
              setColorFilter([])
              setSortBy('date')
            }}
            sx={{ mt: 1 }}
          >
            {t('Clear filters')}
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {filteredAnalyses.map((analysis) => (
            <Grid item xs={12} sm={6} md={4} key={analysis.id}>
              <AnalysisCard
                analysis={analysis}
                onLoad={() => handleLoad(analysis)}
                onDelete={() => setDeleteDialog({ open: true, id: analysis.id })}
                compareMode={compareMode}
                selected={selectedIds.includes(analysis.id)}
                onToggleSelect={() => toggleSelect(analysis.id)}
              />
            </Grid>
          ))}
        </Grid>
      )}

      {/* Privacy footer */}
      <Box sx={{ mt: 4, display: 'flex', gap: 1, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Chip label={t('Analyses stored in this browser')} size="small" variant="outlined" />
        <Button href={href('/privacy')} size="small">
          {t('External requests & privacy')}
        </Button>
        <Chip label={t('Full control of your data')} size="small" variant="outlined" />
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ open: false })}>
        <DialogTitle>
          {deleteDialog.all ? t('Clear all analyses?') : t('Delete this analysis?')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteDialog.all
              ? t('This will permanently delete all your saved analyses. This cannot be undone.')
              : t('This analysis will be permanently deleted.')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ open: false })}>{t('Cancel')}</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() =>
              deleteDialog.all ? handleClearAll() : deleteDialog.id && handleDelete(deleteDialog.id)
            }
          >
            {t('Delete')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Compare Dialog */}
      <Dialog
        open={compareDialog}
        onClose={() => setCompareDialog(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle
          sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CompareIcon />
            <Typography variant="h6">{t('Manabase Comparison')}</Typography>
          </Box>
          <IconButton onClick={() => setCompareDialog(false)}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {selectedA && selectedB && (
            <CompareView a={selectedA} b={selectedB} onLoad={handleLoad} />
          )}
        </DialogContent>
      </Dialog>
    </Container>
  )
}

export default MyAnalysesPage
