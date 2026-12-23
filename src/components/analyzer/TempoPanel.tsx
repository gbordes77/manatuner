import { useEffect, useMemo, useState } from 'react'
import { Box, Button, Typography } from '@mui/material'
import type { AnalysisRecord } from '../../lib/privacy'
import type { TempoResult } from '../../services/tempoSimulation'
import type { CompareControls } from '../../utils/compareControls'
import { type decision, tempoInterval } from '../../utils/decision'
import { formatComparisonPercentage } from '../../utils/comparison'
import { msg, useI18n } from '../../i18n'

type Report = ReturnType<typeof decision>
export function TempoPanel({
  a,
  b,
  base,
  controls,
  save,
  share,
  scope,
  change,
}: {
  a: AnalysisRecord
  b: AnalysisRecord
  base: Report
  controls: CompareControls
  share: (lines: string[]) => void
  scope: string
  change: string
  save: (report: object, selected?: string) => void
}) {
  const i18n = useI18n()
  const { t, tm } = i18n
  const pct = (value?: number) => formatComparisonPercentage(value, i18n)
  const points = (text: string) => (i18n.lang === 'fr' ? text.replace('.', ',') : text)

  const { seed, samples, draw, choice, set } = controls
  const row = base.rows.find((r) => r.name === choice) ?? base.rows[0]
  const [draft, setDraft] = useState(String(seed))
  useEffect(() => setDraft(String(seed)), [seed])
  const valid = /^\d{1,10}$/.test(draft) && Number(draft) <= 0xffffffff
  const [run, retry] = useState(0)
  const left = a.analysis.cards,
    right = b.analysis.cards
  const reason =
    base.blocked ||
    (!row
      ? msg('No common library spell.')
      : row.name.includes('//')
        ? msg('Multiple faces or costs require a separate payment contract.')
        : undefined)
  const job = useMemo(
    () => ({ left, right, cost: row?.cost, seed, samples, draw, run, reason }),
    [left, right, row?.cost, seed, samples, draw, run, reason]
  )
  const [completed, finish] = useState<{ job: typeof job; result: TempoResult }>()
  useEffect(() => {
    if (job.reason) return
    let active = true
    let worker: Worker | undefined
    const fail = (message: string) => {
      worker?.terminate()
      if (active) finish({ job, result: { A: { reason: message }, B: { reason: message } } })
      active = false
    }
    const timer = setTimeout(
      () => fail(msg('Time budget exceeded (20 s). Try 2,000 pairs.')),
      20000
    )
    try {
      worker = new Worker(new URL('../../workers/tempo.worker.ts', import.meta.url), {
        type: 'module',
      })
      worker.onmessage = ({ data }) => {
        clearTimeout(timer)
        worker?.terminate()
        if (active) finish({ job, result: data })
      }
      worker.onerror = () => {
        clearTimeout(timer)
        fail(msg('Tempo worker unavailable. Retry locally.'))
      }
      worker.postMessage([job.left, job.right, job.cost, { seed, samples, draw }])
    } catch {
      clearTimeout(timer)
      fail(msg('Could not start tempo worker.'))
    }
    return () => {
      active = false
      clearTimeout(timer)
      worker?.terminate()
    }
  }, [job, seed, samples, draw])
  const result = completed?.job === job ? completed.result : undefined
  const assumptions = msg(
    'One land per turn with foresight through the target turn. Life always available for shocks and pain. No surveil or scry decisions, ramp, mulligan or target draw requirement. Printed payment, X=2. Duel.'
  )
  const report = {
    schema: base.schema,
    model: 'tempo-v1',
    assumptions,
    parameters: {
      ...base.parameters,
      event: 'tempo-with-foresight',
      playDraw: draw ? 'DRAW' : 'PLAY',
      seed,
      samples,
      budget: { maxTurn: 8, maxCards: 250, maxStatesPerDraw: 50000, timeoutMs: 20000 },
    },
    rng: 'mulberry32',
    // i18n-ignore: the JSON file is identical in both languages
    uncertainty: '95% Chernoff per marginal and conservative paired difference in points',
    blocked: reason,
    coverage: result?.delta === undefined ? 0 : 1,
    rows: row ? [{ name: row.name, cost: row.cost, turn: row.turn, ...result }] : [],
  }
  const interval =
    result?.delta !== undefined && result.margin !== undefined
      ? tempoInterval(result.delta, result.margin)
      : undefined
  const lines =
    result && interval && row
      ? [
          'ManaTuner   /   ' + t('Tempo · paired simulation') + '   /   tempo-v1',
          change,
          row.name + '   ·   ' + row.cost + '   ·   T' + row.turn,
          pct(result.A.percentage) +
            ' → ' +
            pct(result.B.percentage) +
            '    ' +
            points(interval.delta) +
            ' ' +
            t('pts') +
            ' ±' +
            points(interval.margin),
          scope + ' · ' + (draw ? t('duel · draw') : t('duel · play')),
          t('{samples} pairs · seed {seed} · 95% sampling bound', { samples, seed }) +
            ' · ' +
            (interval.inconclusive ? t('inconclusive') : t('B minus A')),
          t('Foresight · life available · X=2 · no ramp, mulligan or spell draw requirement'),
        ]
      : null
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr)',
        gap: 1.5,
        '& select, & input': {
          color: 'text.primary',
          bgcolor: 'background.paper',
          borderRadius: 1,
          font: 'inherit',
          maxWidth: '100%',
          padding: '6px',
        },
      }}
    >
      <Typography variant="body2">
        {t(
          'A tapped land can fix both colors later but miss the turn you need it. Tempo tests one spell at a time with future draws visible. A real player has less information.'
        )}
      </Typography>
      {row && (
        <label>
          {t('Spell to test')}
          <select
            style={{ width: '100%' }}
            value={row.name}
            onChange={(e) => set({ choice: e.target.value })}
          >
            {base.rows.map((r) => (
              <option key={r.name} value={r.name}>
                {r.name} · {r.cost || t('unknown cost')} · T{r.turn ?? '?'}
              </option>
            ))}
          </select>
        </label>
      )}
      {row?.note && (
        <Typography variant="body2">
          {row.note.split(' · ').map(tm).join(' · ')}. {t('Tempo uses the printed cost.')}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          aria-label={t('Tempo draw rule')}
          value={draw ? 'DRAW' : 'PLAY'}
          onChange={(e) => set({ draw: e.target.value === 'DRAW' })}
        >
          <option value="PLAY">{t('On the play')}</option>
          <option value="DRAW">{t('On the draw')}</option>
        </select>
        <select
          aria-label={t('Tempo samples')}
          value={samples}
          onChange={(e) => set({ samples: Number(e.target.value) })}
        >
          <option value="2000">{t('2,000 pairs')}</option>
          <option value="10000">{t('10,000 pairs')}</option>
        </select>
        <label>
          {t('Seed')}{' '}
          <input
            style={{ width: 116 }}
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <Button
          disabled={!valid || !!reason}
          onClick={() => {
            set({ seed: Number(draft) })
            retry(run + 1)
          }}
        >
          {t('Run seed')}
        </Button>
      </Box>
      {!valid && <span role="alert">{t('Use an integer from 0 to 4294967295.')}</span>}
      <Box role="status" sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2 }}>
        {reason ? (
          tm(reason)
        ) : !result ? (
          t('Testing legal land sequences…')
        ) : !interval ? (
          [...new Set([result.A.reason, result.B.reason])].map(tm).join(' ')
        ) : (
          <>
            <Typography variant="h6">
              {pct(result.A.percentage)} → {pct(result.B.percentage)}
            </Typography>
            <strong>
              {points(interval.delta)} {t('points')} · ±{points(interval.margin)} {t('points')}
            </strong>
            <Typography variant="body2">
              {interval.inconclusive
                ? t('No clear direction at this precision.')
                : t('The paired interval excludes zero.')}{' '}
              {t('95% sampling bound, excluding model error.')}
            </Typography>
            <details>
              <summary>{t('Inspect paired draws')}</summary>
              {t(
                'A and B separately (95% each) · {intervals}. B alone succeeds in {gains} pairs, A alone in {losses}. Bounds use binomial tails for these two outcomes.',
                {
                  intervals: [result.A, result.B]
                    .map((r) => r.interval?.map((v) => i18n.pct(v, 2)).join(' – '))
                    .join(' / '),
                  gains: result.gains ?? 0,
                  losses: result.losses ?? 0,
                }
              )}
            </details>
          </>
        )}
      </Box>
      <Typography variant="body2">
        tempo-v1 ·{' '}
        {draw
          ? t('seed {seed} · {samples} pairs · seven cards · draw.', { seed, samples })
          : t('seed {seed} · {samples} pairs · seven cards · play.', { seed, samples })}{' '}
        {tm(assumptions)}
      </Typography>
      {lines && <Button onClick={() => share(lines)}>{t('Save PNG')}</Button>}
      <Button disabled={!result && !reason} onClick={() => save(report, row?.name)}>
        {t('Private JSON · both decks')}
      </Button>
    </Box>
  )
}
