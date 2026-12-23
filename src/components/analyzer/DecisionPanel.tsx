import { initialCompare, type CompareControls } from '../../utils/compareControls'
import { TempoPanel } from './TempoPanel'
import { version } from '../../../package.json'
import React, { useMemo, useState } from 'react'
import { Box, Button, Typography, ToggleButtonGroup, ToggleButton } from '@mui/material'
import type { AnalysisRecord } from '../../lib/privacy'
import { decision, ESTIMATE_MODEL, estimateContract, snapshotChanges } from '../../utils/decision'
import { formatComparisonDelta, formatComparisonPercentage as pct } from '../../utils/comparison'
import { analysisDeckText } from '../../utils/analysisText'

export function PreviewCoverage({ a }: { a: AnalysisRecord }) {
  const [exact, estimate] = useMemo(
    () => [decision(a, a, 'physical-v1'), decision(a, a, ESTIMATE_MODEL)],
    [a]
  )
  return (
    <Box sx={{ my: 1 }}>
      <strong>
        A only · {estimate.coverage}/{estimate.rows.length} estimated · {exact.coverage}/
        {exact.rows.length} exact
      </strong>
      <details>
        <summary style={{ cursor: 'pointer' }}>Model limits before editing</summary>
        {estimateContract}
        {[...new Set([...estimate.rows, ...exact.rows].map((r) => r.A.reason).filter(Boolean))].map(
          (reason) => (
            <p key={reason}>{reason}</p>
          )
        )}
      </details>
    </Box>
  )
}

function download(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = 'manatuner-change.' + name
  link.click()
  if (url.startsWith('blob:')) setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function renderCard(lines: string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 660
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error()
  ctx.fillStyle = '#101b31'
  ctx.fillRect(0, 0, 1200, 660)
  ctx.fillStyle = '#62e5cb'
  ctx.fillRect(0, 0, 1200, 10)
  lines.forEach((text, i) => {
    ctx.fillStyle = ['#62e5cb', '#d2ddf6', '#ffffff', '#62e5cb', '#ffffff', '#d2ddf6', '#d2ddf6'][i]
    ctx.font = '600 ' + [32, 34, 52, 66, 34, 28, 28][i] + 'px system-ui'
    ctx.fillText(text, 60, [82, 164, 258, 375, 467, 548, 605][i], 1080)
  })
  download(canvas.toDataURL(), 'png')
}

export function DecisionPanel({
  a,
  b,
  controls,
}: {
  a: AnalysisRecord
  b: AnalysisRecord
  controls?: CompareControls
}) {
  const [local, update] = useState(initialCompare)
  const current: CompareControls = controls ?? {
    ...local,
    set: (patch) => update((prev) => ({ ...prev, ...patch })),
  }
  const { model, choice, plans } = current
  const setModel = (model: CompareControls['model']) => current.set({ model })
  const choose = (choice: string) => current.set({ choice })
  const populations = [a, b].map((r, i) => ({
    scope: plans?.[i].swaps.length ? 'postboard' : 'main',
    cards: r.analysis.totalCards,
    lands: r.analysis.totalLands,
  }))
  const scope = populations
    .map((p, i) => (i ? 'B ' : 'A ') + p.scope + ' (' + p.cards + ' cards, ' + p.lands + ' lands)')
    .join(' → ')
  const [status, setStatus] = useState('')
  const exact = useMemo(() => decision(a, b, 'physical-v1'), [a, b])
  const estimate = useMemo(() => decision(a, b, ESTIMATE_MODEL), [a, b])
  const estimated = model === ESTIMATE_MODEL
  const report = estimated ? estimate : exact
  const available = report.rows
    .filter((r) => r.delta !== undefined)
    .sort(
      (l, r) =>
        Number(!!l.lowPriority) - Number(!!r.lowPriority) || Math.abs(r.delta!) - Math.abs(l.delta!)
    )
  const row = available.find((r) => r.name === choice) ?? available[0]

  const changes = snapshotChanges(a, b)
  const change =
    changes.length > 3
      ? changes.length + ' list changes'
      : changes
          .map(
            (c) =>
              (c.quantity > 0 ? '+' : '') +
              c.quantity +
              ' ' +
              c.name +
              (c.section === 'main' ? '' : ' (' + c.section + ')')
          )
          .join(' · ') || 'Same list'
  const label = estimated ? 'Estimated · lands only' : 'Exact · potential'
  const delta = (d: number) => (d === 0 ? '0 points' : formatComparisonDelta(d, ' points'))
  const lines = row
    ? [
        'ManaTuner   /   ' +
          label +
          '   /   ' +
          available.length +
          ' of ' +
          report.rows.length +
          ' compared',
        change,
        row.name + '   ·   ' + row.cost + '   ·   T' + row.turn,
        pct(row.A.percentage) + ' → ' + pct(row.B.percentage) + '    ' + delta(row.delta!),
        scope + ' · duel · play · no ramp or mulligan · X=2',
        estimated
          ? 'Same calculation as the Castability list. Tapped lands count as tapped.'
          : 'Legal sequence with foresight. Printed payment only.',
        'No target draw requirement · mana availability only · ' +
          model +
          (row.note ? ' · ' + row.note : ''),
      ]
    : []
  function save(payload: object, selected?: string) {
    download(
      URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              {
                ...payload,
                version,
                plans: plans?.map((plan, i) =>
                  plan.swaps.length
                    ? plan
                    : { originalDeck: analysisDeckText([a, b][i].analysis), swaps: [] }
                ),
                populations,
                selected,
                changes,
                revisions: [a, b].map((r) => ({
                  timestamp: r.timestamp,
                  deck: analysisDeckText(r.analysis),
                  cards: r.analysis.cards,
                  totalCards: r.analysis.totalCards,
                  totalLands: r.analysis.totalLands,
                  sourceModel: r.analysis.spellAnalysisModel,
                })),
              },
              null,
              2
            ),
          ],
          { type: 'application/json' }
        )
      ),
      'json'
    )
  }
  return (
    <Box
      sx={{
        border: 1,
        borderColor: 'divider',
        borderRadius: 3,
        p: 2,
        mb: 2,
        overflowWrap: 'anywhere',
      }}
    >
      <Typography variant="overline">{scope} · change in percentage points</Typography>
      <Typography variant="h6" component="h3" color="text.primary">
        {change}
      </Typography>
      {changes.length > 3 && (
        <details open={!!plans?.some((p) => p.swaps.length)}>
          <summary>Check all differences before interpreting the result</summary>
          {plans?.map((plan, i) =>
            plan.swaps.map((swap, n) => (
              <Typography variant="body2" key={i + '-' + n}>
                {i ? 'B' : 'A'} · {swap.quantity}× IN {swap.cardIn} / OUT {swap.cardOut}
              </Typography>
            ))
          )}
          <Typography variant="body2">
            Active library B − A ·{' '}
            {changes
              .filter((c) => c.section === 'main')
              .map((c) => (c.quantity > 0 ? '+' : '') + c.quantity + ' ' + c.name)
              .join(' · ') || 'No change'}
            . The delta includes all active changes.
          </Typography>
        </details>
      )}
      <ToggleButtonGroup
        size="small"
        exclusive
        value={model}
        aria-label="Comparison model"
        onChange={(_, m) => {
          if (m) {
            setModel(m)
            setStatus('')
          }
        }}
        sx={{
          my: 1,
          flexWrap: 'wrap',
          '& .Mui-selected': {
            fontWeight: 800,
            color: 'text.primary',
            textDecoration: 'underline',
            textUnderlineOffset: 4,
          },
        }}
      >
        <ToggleButton value={ESTIMATE_MODEL}>
          Estimated {estimate.coverage}/{estimate.rows.length}
        </ToggleButton>
        <ToggleButton value="physical-v1">
          Exact {exact.coverage}/{exact.rows.length}
        </ToggleButton>
        <ToggleButton value="tempo-v1">Tempo · simulation</ToggleButton>
      </ToggleButtonGroup>
      {model === 'tempo-v1' ? (
        <>
          <TempoPanel
            a={a}
            b={b}
            base={estimate}
            controls={current}
            save={save}
            scope={scope}
            change={change}
            share={(lines) => {
              try {
                renderCard(lines)
                setStatus('PNG prepared.')
              } catch {
                setStatus('PNG unavailable. Use private JSON.')
              }
            }}
          />
          <span role="status">{status}</span>
        </>
      ) : (
        <>
          {!report.rows.length && <p>No common library spells to compare.</p>}
          {estimated ? (
            <>
              <Typography variant="body2">
                Same calculation as the Castability list: lands only, on the play, no ramp or
                mulligan, X=2. If ramp is counted there, compare with its “lands only” number.
              </Typography>
              <details>
                <summary style={{ cursor: 'pointer' }}>How this estimate works</summary>
                <Typography variant="body2">{report.assumptions}</Typography>
              </details>
            </>
          ) : (
            <Typography variant="body2">{report.assumptions}</Typography>
          )}
          {report.blocked && <p>{report.blocked}</p>}
          {row && (
            <>
              <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
                <Typography variant="subtitle2">
                  {label} · T{row.turn}
                  {row.note && ` · ${row.note}`}
                </Typography>
                <select
                  aria-label="Spell to share"
                  style={{ width: '100%', font: 'inherit', padding: 6, margin: '8px 0' }}
                  value={row.name}
                  onChange={(e) => {
                    choose(e.target.value)
                    setStatus('')
                  }}
                >
                  {available.map((r) => (
                    <option key={r.name} value={r.name}>
                      {r.name} {r.cost}
                    </option>
                  ))}
                </select>
                <Typography fontSize={22} fontWeight={700}>
                  {lines[3]}
                </Typography>
                <Typography variant="caption">
                  Text and PNG show this spell and up to three changes. Private JSON includes both
                  full decks.
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
                  <Button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(lines.join(' · '))
                        setStatus('Result copied.')
                      } catch {
                        setStatus(lines.join(' · '))
                      }
                    }}
                  >
                    Copy result
                  </Button>
                  <Button
                    onClick={() => {
                      try {
                        renderCard(lines)
                        setStatus('PNG prepared.')
                      } catch {
                        setStatus('PNG unavailable. Copy result instead.')
                      }
                    }}
                  >
                    Save PNG
                  </Button>
                </Box>
                <span role="status">{status}</span>
              </Box>
            </>
          )}
          <Button onClick={() => save(report, row?.name)}>Private JSON · both decks</Button>
          {report.coverage < report.rows.length && (
            <details>
              <summary>Unavailable spells ({report.rows.length - report.coverage})</summary>
              {report.rows
                .filter((r) => r.delta === undefined)
                .map((r) => (
                  <p key={r.name}>
                    {r.name} · {report.blocked || [...new Set([r.A.reason, r.B.reason])].join(' ')}
                  </p>
                ))}
            </details>
          )}
          <details open={estimated}>
            <summary style={{ cursor: 'pointer' }}>All {label.toLowerCase()} results</summary>
            {[...report.rows]
              .sort((l, r) => Number(!!l.lowPriority) - Number(!!r.lowPriority))
              .map((r) => (
                <Box
                  key={r.name}
                  data-testid="comparison-spell"
                  sx={{ py: 1, borderBottom: 1, borderColor: 'divider' }}
                >
                  <strong>
                    {r.name} · T{r.turn ?? '?'}
                    {r.note && ` · ${r.note}`}
                  </strong>
                  <br />
                  {pct(r.A.percentage)} → {pct(r.B.percentage)}{' '}
                  {r.delta !== undefined
                    ? delta(r.delta)
                    : [...new Set([r.A.reason, r.B.reason])].join(' ')}
                </Box>
              ))}
          </details>
        </>
      )}
      <Typography variant="caption">Below · Health Score and deck statistics</Typography>
    </Box>
  )
}
