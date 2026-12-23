import React, { useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
  Typography,
} from '@mui/material'
import type { AnalysisResult } from '../../services/deckAnalyzer'
import { analysisContextText, analysisDeckText } from '../../utils/analysisText'
import { formatComparisonDelta, formatComparisonPercentage } from '../../utils/comparison'
import { decision, ESTIMATE_MODEL } from '../../utils/decision'
import type { AnalysisRecord } from '../../lib/privacy'

export function ShareContext({
  result,
  name,
  comparison,
}: {
  result: AnalysisResult
  name: string
  comparison?: AnalysisRecord
}) {
  const [includeName, setIncludeName] = useState(false)
  const [includeDeck, setIncludeDeck] = useState(false)
  const [status, setStatus] = useState('')
  const text = useMemo(() => {
    const a: AnalysisRecord = {
      id: 'a',
      timestamp: 0,
      deckName: name,
      deckList: '',
      analysis: result,
    }
    const lines = [analysisContextText(result, includeName ? name : undefined)]
    if (comparison) {
      lines.push(
        '',
        'COMPARISON A → B',
        analysisContextText(comparison.analysis, includeName ? comparison.deckName : undefined)
      )
      const report = decision(a, comparison, ESTIMATE_MODEL)
      lines.push('', `Spell odds: ${ESTIMATE_MODEL}. ${report.assumptions}`)
      if (report.blocked) lines.push(report.blocked, 'Deltas unavailable.')
      for (const { name: spell, A, B, delta } of report.rows)
        lines.push(
          `${spell}: A ${formatComparisonPercentage(A.percentage)}; B ${formatComparisonPercentage(B.percentage)}; ${delta === undefined ? 'delta unavailable' : formatComparisonDelta(delta, ' points')}. ${[...new Set([A.reason, B.reason])].filter(Boolean).join(' ')}`.trim()
        )
      if (!report.rows.length) lines.push('No common library spells to compare.')
    }
    if (includeDeck)
      lines.push(
        '',
        'A — deck by zone',
        analysisDeckText(result),
        ...(comparison ? ['', 'B — deck by zone', analysisDeckText(comparison.analysis)] : [])
      )
    return lines.join('\n')
  }, [result, name, comparison, includeName, includeDeck])
  return (
    <Box>
      <Typography variant="body2">
        The address bar alone won’t share this deck. Share copies a link (#d=) that reveals the
        list, name and tab to anyone with it. Recipients must reapply settings and analyze again.
      </Typography>
      <Box component="details" sx={{ my: 2 }} onToggle={() => setStatus('')}>
        <Box component="summary" sx={{ cursor: 'pointer' }}>
          Preview context to share (optional)
        </Box>
        <Typography variant="body2">
          The link contains deck, name and tab, not model settings. This optional text is separate
          from the link.
        </Typography>
        <FormControlLabel
          control={
            <Checkbox
              checked={includeName}
              onChange={(e) => {
                setIncludeName(e.target.checked)
                setStatus('')
              }}
            />
          }
          label="Include deck name"
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={includeDeck}
              onChange={(e) => {
                setIncludeDeck(e.target.checked)
                setStatus('')
              }}
            />
          }
          label="Include deck list"
        />
        <TextField
          label="Context preview"
          multiline
          minRows={5}
          maxRows={12}
          fullWidth
          value={text}
          InputProps={{ readOnly: true }}
          sx={{ my: 1 }}
        />
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setStatus('Context copied.')
            } catch {
              setStatus('Copy unavailable. Select and copy the preview text manually.')
            }
          }}
        >
          Copy context text
        </Button>
        {status && <Alert severity="info">{status}</Alert>}
      </Box>
    </Box>
  )
}
