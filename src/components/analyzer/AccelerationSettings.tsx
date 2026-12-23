/**
 * Acceleration Settings Component
 *
 * Always-visible Format + Play/Draw controls (P1-4), with optional advanced
 * removal slider. Format can be auto-set from deck size (P1-9).
 */

import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import RestoreIcon from '@mui/icons-material/Restore'
import {
  Box,
  Button,
  Chip,
  Collapse,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Slider,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material'
import React, { useState } from 'react'
import { useAcceleration } from '../../contexts/accelerationState'
import type { FormatPreset, ProducerInDeck } from '../../types/manaProducers'
import { formatFamilyLabel } from '../../utils/deckFormat'
import { useI18n, msg } from '../../i18n'

// =============================================================================
// FORMAT OPTIONS — plain language first
// =============================================================================

const FORMAT_OPTIONS: Array<{ value: FormatPreset; label: string; description: string }> = [
  {
    value: 'goldfish',
    label: msg('Goldfish (no interaction)'),
    description: msg('0% removal — test pure mana odds only'),
  },
  {
    value: 'casual_edh',
    label: msg('Commander / EDH'),
    description: msg('~10% creature removal — multiplayer casual'),
  },
  {
    value: 'cedh',
    label: 'cEDH',
    description: msg('~15% removal — competitive EDH, less random creature kill'),
  },
  {
    value: 'limited',
    label: msg('Limited (Draft / Sealed)'),
    description: msg('~15% removal — 40-card decks'),
  },
  {
    value: 'standard',
    label: msg('Standard'),
    description: '~20% removal',
  },
  {
    value: 'modern',
    label: msg('Modern / Pioneer'),
    description: msg('~35% removal — “Bolt the Bird” density'),
  },
  {
    value: 'legacy',
    label: msg('Legacy / Vintage'),
    description: msg('~40% removal — highest interaction'),
  },
]

// =============================================================================
// HELPERS
// =============================================================================

interface AccelerationSettingsProps {
  producersInDeck?: ProducerInDeck[]
  deckSize?: number
  children?: React.ReactNode
}

function pAtLeastOneInHand(deckSize: number, rampCount: number, cardsSeen: number): number {
  if (rampCount <= 0 || cardsSeen <= 0) return 0
  if (rampCount >= deckSize) return 1
  const n = Math.min(cardsSeen, deckSize)
  let pZero = 1
  for (let i = 0; i < n; i++) {
    pZero *= (deckSize - rampCount - i) / (deckSize - i)
  }
  return Math.max(0, Math.min(1, 1 - pZero))
}

// =============================================================================
// COMPONENT
// =============================================================================

export const AccelerationSettings: React.FC<AccelerationSettingsProps> = ({
  producersInDeck = [],
  deckSize = 60,
  children,
}) => {
  const { t, pct } = useI18n()

  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'
  const [advancedOpen, setAdvancedOpen] = useState(false)
  // One line until opened, so that the spells stay on the first screen.
  const [open, setOpen] = useState(false)

  const {
    settings,
    removalRate,
    detectedFamily,
    setFormat,
    setPlayDraw,
    setCustomRemovalRate,
    setShowAcceleration,
    unlockFormatAuto,
    resetToDefaults,
  } = useAcceleration()

  const rampCounted = settings.showAcceleration && producersInDeck.length > 0

  const handleRemovalRateChange = (_: Event, value: number | number[]) => {
    const rate = Array.isArray(value) ? value[0] : value
    setCustomRemovalRate(rate / 100)
  }

  const formatLabel =
    FORMAT_OPTIONS.find((o) => o.value === settings.format)?.label ?? settings.format

  return (
    <Paper
      sx={{
        mb: 1,
        overflow: 'hidden',
        border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
      }}
      data-testid="analysis-settings"
    >
      {/* P1-4: format, play/draw and ramp stay visible. Phones get them as one line of text. */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: { xs: 0, sm: 1 }, px: 1 }}>
        <Typography
          variant="caption"
          sx={{ flex: 1, display: { xs: open ? 'none' : 'block', sm: 'none' } }}
        >
          {settings.playDraw === 'DRAW' ? t('On the draw') : t('On the play')} ·{' '}
          {rampCounted
            ? t('ramp counted, {v}% removal', { v: Math.round(removalRate * 100) })
            : t('lands only')}
        </Typography>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: { xs: open ? 'flex' : 'none', sm: 'flex' },
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 1.5,
            py: { xs: 1.5, sm: 0 },
          }}
        >
          <FormControl size="small" sx={{ width: { xs: '100%', sm: 200 } }}>
            <InputLabel id="format-label">{t('Format')}</InputLabel>
            <Select
              labelId="format-label"
              value={settings.format}
              label={t('Format')}
              onChange={(e) => setFormat(e.target.value as FormatPreset)}
              data-testid="format-select"
            >
              {FORMAT_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {t(opt.label)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <ToggleButtonGroup
            exclusive
            size="small"
            value={settings.playDraw}
            onChange={(_, v) => {
              if (v) setPlayDraw(v)
            }}
            data-testid="play-draw-toggle"
            aria-label={t('On the play or on the draw')}
          >
            <ToggleButton value="PLAY" sx={{ textTransform: 'none', px: 1.5 }}>
              {t('On the play')}
            </ToggleButton>
            <ToggleButton value="DRAW" sx={{ textTransform: 'none', px: 1.5 }}>
              {t('On the draw')}
            </ToggleButton>
          </ToggleButtonGroup>

          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={settings.showAcceleration && producersInDeck.length > 0}
                disabled={producersInDeck.length === 0}
                onChange={(e) => setShowAcceleration(e.target.checked)}
              />
            }
            label={
              <Typography
                variant="body2"
                color={producersInDeck.length === 0 ? 'text.disabled' : 'text.primary'}
              >
                {t('Count rocks & dorks')}
              </Typography>
            }
            sx={{ ml: 0 }}
          />
          {rampCounted && (
            <Typography variant="caption" sx={{ display: { xs: 'none', md: 'inline' } }}>
              {t('{v}% creature removal', { v: Math.round(removalRate * 100) })}
            </Typography>
          )}
        </Box>
        <Button
          size="small"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          sx={{ flex: 'none', alignSelf: { xs: 'flex-start', sm: 'center' } }}
        >
          {open ? t('Hide settings') : t('Settings')}
        </Button>
      </Box>
      <Box
        sx={{
          px: 1,
          pb: 1.25,
          display: open ? 'flex' : 'none',
          flexDirection: 'column',
          gap: 1.5,
        }}
      >
        {/* Auto-detect + ramp summary row */}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>
          {detectedFamily && (
            <Chip
              size="small"
              label={
                settings.formatSource === 'auto'
                  ? t('Auto: {v}', { v: t(formatFamilyLabel(detectedFamily)) })
                  : t('Deck looks like {v} (format locked by you)', {
                      v: t(formatFamilyLabel(detectedFamily)),
                    })
              }
              color={settings.formatSource === 'auto' ? 'primary' : 'default'}
              variant="outlined"
              onClick={
                settings.formatSource === 'user'
                  ? () => {
                      unlockFormatAuto()
                    }
                  : undefined
              }
              sx={{ fontWeight: 600 }}
            />
          )}
          <Tooltip
            title={t('{formatLabel}. Creature removal ~{v}% (affects dork survival; rocks ~98%).', {
              formatLabel,
              v: Math.round(removalRate * 100),
            })}
            arrow
          >
            <Chip
              size="small"
              icon={<HelpOutlineIcon sx={{ fontSize: '14px !important' }} />}
              label={t('{v}% removal', { v: Math.round(removalRate * 100) })}
              variant="outlined"
              sx={{ fontSize: '0.75rem' }}
            />
          </Tooltip>
          {producersInDeck.length > 0 ? (
            (() => {
              const totalRamp = producersInDeck.reduce((sum, p) => sum + p.copies, 0)
              const pOpener = Math.round(pAtLeastOneInHand(deckSize, totalRamp, 7) * 100)
              return (
                <Chip
                  size="small"
                  color="success"
                  label={t('{totalRamp} ramp · {pOpener}% in opener', { totalRamp, pOpener })}
                  sx={{ fontWeight: 600 }}
                />
              )
            })()
          ) : (
            <Chip size="small" label={t('No ramp detected')} variant="outlined" />
          )}

          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title={t('Reset format & play/draw to defaults')}>
              <IconButton
                size="small"
                onClick={resetToDefaults}
                aria-label={t('Reset analysis settings')}
              >
                <RestoreIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Chip
              size="small"
              label={advancedOpen ? t('Hide advanced') : t('Advanced')}
              onClick={() => setAdvancedOpen((o) => !o)}
              onDelete={() => setAdvancedOpen((o) => !o)}
              deleteIcon={
                <ExpandMoreIcon
                  sx={{
                    transform: advancedOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.2s',
                  }}
                />
              }
              variant="outlined"
              sx={{ cursor: 'pointer' }}
            />
          </Box>
        </Box>
        {children}
      </Box>

      <Collapse in={open && advancedOpen}>
        <Box
          sx={{
            p: 2,
            pt: 1,
            borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            {t('Creature removal rate (override format default). Higher = dorks die more often.')}
          </Typography>
          <Box
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}
          >
            <Typography variant="caption" color="text.secondary">
              {t('Custom removal')}
            </Typography>
            <Typography variant="caption" fontWeight="bold">
              {pct(Math.round(removalRate * 100))}
            </Typography>
          </Box>
          <Slider
            value={removalRate * 100}
            onChange={handleRemovalRateChange}
            min={0}
            max={60}
            step={5}
            marks={[0, 20, 40, 60].map((value) => ({ value, label: pct(value) }))}
            valueLabelDisplay="auto"
            valueLabelFormat={(v) => pct(v)}
            sx={{ '& .MuiSlider-markLabel': { fontSize: '0.65rem' } }}
          />
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 1 }}>
            {t('Dork survival ≈ (1 − removal)^turns exposed. Rocks stay ~98% survival.')}
          </Typography>
        </Box>
      </Collapse>
    </Paper>
  )
}

export default AccelerationSettings
