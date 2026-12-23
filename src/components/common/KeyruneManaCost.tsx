import { Box, Typography, useTheme } from '@mui/material'
import React, { memo } from 'react'
import { useI18n } from '../../i18n'

// Keyrune mana symbol component
const KeyruneManaSymbol: React.FC<{ symbol: string; size?: number }> = ({ symbol, size = 18 }) => {
  const theme = useTheme()
  const isDark = theme.palette.mode === 'dark'

  const symbolMap: Record<string, string> = {
    W: 'w',
    U: 'u',
    B: 'b',
    R: 'r',
    G: 'g',
    C: 'c',
    S: 's',
    X: 'x',
  }

  const cleanSymbol = symbol.replace(/[{}]/g, '')

  // Generic mana (numbers) - display as numbered circle
  // Keyrune icons render larger than their fontSize, so we scale up generic symbols to match
  const scaledSize = size * 1.2

  if (/^\d+$/.test(cleanSymbol)) {
    const num = parseInt(cleanSymbol)
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: scaledSize,
          height: scaledSize,
          borderRadius: '50%',
          bgcolor: isDark ? '#4a4a4a' : '#CAC5C0',
          color: isDark ? '#e0e0e0' : '#333',
          fontSize: scaledSize * 0.55,
          fontWeight: 'bold',
          fontFamily: 'monospace',
          border: `1px solid ${isDark ? '#666' : '#999'}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }}
      >
        {num}
      </Box>
    )
  }

  // X cost
  if (cleanSymbol === 'X') {
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: scaledSize,
          height: scaledSize,
          borderRadius: '50%',
          bgcolor: isDark ? '#4a4a4a' : '#CAC5C0',
          color: isDark ? '#e0e0e0' : '#333',
          fontSize: scaledSize * 0.55,
          fontWeight: 'bold',
          fontFamily: 'monospace',
          border: `1px solid ${isDark ? '#666' : '#999'}`,
          boxShadow: '0 1px 2px rgba(0,0,0,0.2)',
        }}
      >
        X
      </Box>
    )
  }

  // Hybrid mana (e.g., "R/G", "W/U", "2/W")
  // mana-font supports hybrid symbols: ms-rg, ms-wu, ms-2w, etc.
  // Hybrid rendering uses ::before/::after pseudo-elements with position: absolute,
  // so the element needs proper sizing and overflow: visible.
  if (cleanSymbol.includes('/')) {
    const parts = cleanSymbol.split('/')
    // Build hybrid class: lowercase both parts joined (e.g., "R/G" → "rg", "2/W" → "2w")
    const hybridClass = parts.map((p) => p.toLowerCase()).join('')
    return (
      <i
        className={`ms ms-${hybridClass} ms-cost ms-shadow`}
        style={{
          fontSize: size,
          overflow: 'visible',
        }}
      />
    )
  }

  // Standard color symbols with Keyrune
  if (symbolMap[cleanSymbol]) {
    return (
      <i
        className={`ms ms-${symbolMap[cleanSymbol]} ms-cost`}
        style={{
          fontSize: size,
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.3))',
        }}
      />
    )
  }

  // Fallback
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        bgcolor: '#888',
        color: '#fff',
        fontSize: size * 0.5,
        fontWeight: 'bold',
      }}
    >
      ?
    </Box>
  )
}

// Parse and render full mana cost string with Keyrune
export const KeyruneManaCost: React.FC<{ manaCost: string; size?: number }> = memo(
  ({ manaCost, size = 18 }) => {
    const { t } = useI18n()

    if (!manaCost) {
      return (
        <Typography variant="body2" color="text.secondary" component="span">
          {t('No cost')}
        </Typography>
      )
    }

    const matches = manaCost.match(/\{[^}]+\}/g) || []

    if (matches.length === 0) {
      return (
        <Typography variant="body2" color="text.secondary" component="span">
          {manaCost}
        </Typography>
      )
    }

    return (
      <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.3 }}>
        {matches.map((symbol, index) => (
          <KeyruneManaSymbol key={index} symbol={symbol} size={size} />
        ))}
      </Box>
    )
  }
)

KeyruneManaCost.displayName = 'KeyruneManaCost'
