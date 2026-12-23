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
import { useI18n, msg } from '../../i18n'

export function ShareContext({
  result,
  name,
  comparison,
}: {
  result: AnalysisResult
  name: string
  comparison?: AnalysisRecord
}) {
  const i18n = useI18n()
  const { t, tm } = i18n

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
    const lines = [analysisContextText(result, includeName ? name : undefined, i18n)]
    if (comparison) {
      lines.push(
        '',
        t('COMPARISON A → B'),
        analysisContextText(
          comparison.analysis,
          includeName ? comparison.deckName : undefined,
          i18n
        )
      )
      const report = decision(a, comparison, ESTIMATE_MODEL)
      lines.push(
        '',
        t('Spell odds: {model}. {assumptions}', {
          model: ESTIMATE_MODEL,
          assumptions: tm(report.assumptions),
        })
      )
      if (report.blocked) lines.push(tm(report.blocked), t('Deltas unavailable.'))
      for (const { name: spell, A, B, delta } of report.rows)
        lines.push(
          t('{spell}: A {a}; B {b}; {delta}. {reasons}', {
            spell,
            a: formatComparisonPercentage(A.percentage, i18n),
            b: formatComparisonPercentage(B.percentage, i18n),
            delta:
              delta === undefined
                ? t('delta unavailable')
                : formatComparisonDelta(delta, ' ' + t('points'), i18n),
            reasons: [...new Set([A.reason, B.reason])].filter(Boolean).map(tm).join(' '),
          }).trim()
        )
      if (!report.rows.length) lines.push(t('No common library spells to compare.'))
    }
    if (includeDeck)
      lines.push(
        '',
        t('A — deck by zone'),
        analysisDeckText(result),
        ...(comparison ? ['', t('B — deck by zone'), analysisDeckText(comparison.analysis)] : [])
      )
    return lines.join('\n')
  }, [result, name, comparison, includeName, includeDeck, i18n, t, tm])
  return (
    <Box>
      <Typography variant="body2">
        {t(
          'The address bar alone won’t share this deck. Share copies a link (#d=) that reveals the list, name and tab to anyone with it. It opens on the result, after looking up the card names on Scryfall. Settings are not included.'
        )}
      </Typography>
      <Box component="details" sx={{ my: 2 }} onToggle={() => setStatus('')}>
        <Box component="summary" sx={{ cursor: 'pointer' }}>
          {t('Preview context to share (optional)')}
        </Box>
        <Typography variant="body2">
          {t(
            'The link contains deck, name and tab, not model settings. This optional text is separate from the link.'
          )}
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
          label={t('Include deck name')}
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
          label={t('Include deck list')}
        />
        <TextField
          label={t('Context preview')}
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
              setStatus(msg('Context copied.'))
            } catch {
              setStatus(msg('Copy unavailable. Select and copy the preview text manually.'))
            }
          }}
        >
          {t('Copy context text')}
        </Button>
        {status && <Alert severity="info">{tm(status)}</Alert>}
      </Box>
    </Box>
  )
}
