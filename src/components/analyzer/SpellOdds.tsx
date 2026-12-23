import { Box, Button, LinearProgress, Paper, Typography } from '@mui/material'
import React, { useState } from 'react'
import type { PayableSpells } from '../../services/payableSpells'
import { KeyruneManaCost } from '../common/KeyruneManaCost'
import { visuallyHidden } from '../common/visuallyHidden'

const PREVIEW = 5

/** Spells ordered by what they cost the Health Score: the first thing to read after the verdict. */
export const SpellOdds: React.FC<{ payable: PayableSpells; onOpenCastability: () => void }> = ({
  payable,
  onOpenCastability,
}) => {
  const [expanded, setExpanded] = useState(false)
  const { spells, skipped } = payable
  if (!spells.length) return null
  const visible = expanded ? spells : spells.slice(0, PREVIEW)
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby="spell-odds-title"
      sx={{ px: { xs: 1.5, sm: 2 }, pt: 1.25, pb: 0.75, mb: 2 }}
      data-testid="spell-odds"
    >
      <Typography
        id="spell-odds-title"
        variant="subtitle2"
        component="h2"
        color="text.primary"
        sx={{ background: 'none', WebkitTextFillColor: 'currentColor', mb: 0.5 }}
      >
        {spells.length > 1 ? 'Spells that lower your score the most' : 'Your spell'}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {visible.map(({ name, quantity, manaCost, turn, probability }) => {
          const percent = Math.round(probability * 100)
          return (
            <Box
              component="li"
              key={name}
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'minmax(0, 1fr) auto 3rem',
                  sm: 'minmax(0, 1fr) auto minmax(120px, 34%) 3rem',
                },
                columnGap: 1.5,
                alignItems: 'center',
                py: 0.75,
                borderTop: 1,
                borderColor: 'divider',
              }}
            >
              <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                {quantity > 1 && `${quantity}× `}
                <strong>{name}</strong>{' '}
                <Typography component="span" variant="caption" color="text.secondary" noWrap>
                  turn {turn}
                </Typography>
              </Typography>
              <Box sx={{ position: 'relative' }}>
                <Box component="span" sx={visuallyHidden}>
                  Cost {manaCost}
                </Box>
                <KeyruneManaCost manaCost={manaCost} size={14} />
              </Box>
              <LinearProgress
                variant="determinate"
                value={percent}
                aria-hidden
                sx={{
                  height: 8,
                  borderRadius: 4,
                  gridColumn: { xs: '1 / -1', sm: 'auto' },
                  gridRow: { xs: 2, sm: 'auto' },
                  mt: { xs: 0.5, sm: 0 },
                }}
              />
              <Typography fontWeight={700} textAlign="right">
                {percent}%
              </Typography>
            </Box>
          )
        })}
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 1.5,
          borderTop: 1,
          borderColor: 'divider',
          pt: 0.5,
        }}
      >
        {spells.length > PREVIEW && (
          <Button size="small" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
            {expanded ? 'Show fewer' : `Show all ${spells.length} spells`}
          </Button>
        )}
        <Typography variant="caption" color="text.secondary">
          Lands only, on the play.{' '}
          {skipped > 0 && `${skipped} card${skipped > 1 ? 's' : ''} not measured. `}
          <Box
            component="button"
            type="button"
            onClick={onOpenCastability}
            sx={{
              border: 0,
              p: 0,
              font: 'inherit',
              background: 'none',
              color: 'primary.main',
              textDecoration: 'underline',
              cursor: 'pointer',
              minHeight: 24,
            }}
          >
            Add ramp or go second in Castability
          </Box>
        </Typography>
      </Box>
    </Paper>
  )
}
