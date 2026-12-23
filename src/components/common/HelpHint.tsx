import HelpOutlineIcon from '@mui/icons-material/HelpOutline'
import { Box, ClickAwayListener, IconButton, Tooltip, Typography } from '@mui/material'
import React, { useState } from 'react'
import { GLOSSARY } from '../../data/glossary'
import { useI18n } from '../../i18n'

/**
 * A "?" next to a term. Hover or keyboard focus shows the text for a moment. A click or
 * a tap keeps it open, since a phone has no hover: tap again, tap elsewhere or Escape closes it.
 */
export const HelpHint: React.FC<{ id: keyof typeof GLOSSARY; label: string }> = ({ id, label }) => {
  const { t } = useI18n()

  const [hovered, setHovered] = useState(false)
  const [pinned, setPinned] = useState(false)
  const { short, long } = GLOSSARY[id]
  return (
    <ClickAwayListener
      onClickAway={() => {
        setPinned(false)
        setHovered(false)
      }}
    >
      <Box component="span">
        <Tooltip
          arrow
          describeChild
          disableTouchListener
          open={hovered || pinned}
          onOpen={() => setHovered(true)}
          onClose={(event) => {
            setHovered(false)
            if (event.type === 'keydown') setPinned(false)
          }}
          title={
            <>
              <Typography variant="body2">{t(short)}</Typography>
              {long && (
                <Typography variant="body2" sx={{ mt: 0.75 }}>
                  {t(long)}
                </Typography>
              )}
            </>
          }
          componentsProps={{
            tooltip: { sx: { maxWidth: 300, p: 1.5, bgcolor: '#263238', color: '#fff' } },
          }}
        >
          <IconButton
            size="small"
            aria-label={label}
            onClick={() => setPinned(!pinned)}
            onKeyDown={(event) => event.key === 'Tab' && setPinned(false)}
            // Phones enlarge the target to 44 px. The margins keep the line at its height.
            sx={{
              p: 0.25,
              my: { xs: '-12px', sm: -0.5 },
              ml: 0.25,
              color: 'primary.main',
              verticalAlign: 'middle',
            }}
          >
            <HelpOutlineIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>
      </Box>
    </ClickAwayListener>
  )
}
