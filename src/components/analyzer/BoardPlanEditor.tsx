import React, { useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import type { buildBoard } from '../../utils/compareControls'
import type { SideboardSwap } from './SideboardSwapEditor'

type Props = {
  side: 'A' | 'B'
  board: ReturnType<typeof buildBoard>
  swaps: SideboardSwap[]
  change: (swaps: SideboardSwap[]) => void
}

export function BoardPlanEditor({ side, board, swaps, change }: Props) {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [count, setCount] = useState(1)
  if (!board.incoming.length && !swaps.length) return null
  const fromCard = board.incoming.find((c) => c.name === from)
  const toCard = board.outgoing.find((c) => c.name === to)
  const max = Math.min(fromCard?.quantity ?? 0, toCard?.quantity ?? 0)
  const qty = Math.min(max, count)
  return (
    <Box
      component="details"
      sx={{
        my: 1,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        p: 1.5,
        overflowWrap: 'anywhere',
        '& select': {
          maxWidth: '100%',
          width: '100%',
          font: 'inherit',
          padding: 0.75,
          color: 'text.primary',
          bgcolor: 'background.paper',
          borderRadius: 1,
        },
      }}
    >
      <Box component="summary" sx={{ cursor: 'pointer', fontWeight: 600 }}>
        {side} ·{' '}
        {swaps.length
          ? 'Post-board · ' + swaps.reduce((n, s) => n + s.quantity, 0) + ' in / out'
          : 'Main · plan sideboard swaps'}
      </Box>
      <Typography variant="body2" sx={{ my: 1 }}>
        Only added exchanges count. Analyze the variant to compare both active lists.
      </Typography>
      {swaps.map((s, i) => (
        <Box key={i}>
          {s.quantity} × IN {s.cardIn} · OUT {s.cardOut}
          <Button size="small" onClick={() => change(swaps.filter((_, k) => k !== i))}>
            Remove
          </Button>
        </Box>
      ))}
      {!!board.incoming.length && !!board.outgoing.length && (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 90px' },
              gap: 1,
              '& label': { minWidth: 0 },
            }}
          >
            <label>
              {side} · IN
              <select
                value={fromCard?.name ?? ''}
                onChange={(e) => {
                  setFrom(e.target.value)
                  setCount(1)
                }}
              >
                <option value="">From sideboard</option>
                {board.incoming.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.quantity} × {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {side} · OUT
              <select
                value={toCard?.name ?? ''}
                onChange={(e) => {
                  setTo(e.target.value)
                  setCount(1)
                }}
              >
                <option value="">From library</option>
                {board.outgoing.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.quantity} × {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {side} · Copies
              <select
                disabled={!max}
                value={qty}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                {Array.from({ length: max }, (_, i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </label>
          </Box>
          <Button
            disabled={!qty || from === to}
            onClick={() => {
              change([...swaps, { cardIn: from, cardOut: to, quantity: qty }])
              setFrom('')
              setTo('')
              setCount(1)
            }}
          >
            Add exchange to {side}
          </Button>
        </>
      )}
    </Box>
  )
}
