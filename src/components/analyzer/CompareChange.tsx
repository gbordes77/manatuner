import { BoardPlanEditor } from './BoardPlanEditor'
import type { SideboardSwap } from './SideboardSwapEditor'
import {
  buildBoard,
  compareFileLimit,
  initialCompare,
  readCompare,
} from '../../utils/compareControls'
import { PreviewCoverage } from './DecisionPanel'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from '@mui/material'
import type { AnalysisResult } from '../../services/deckAnalyzer'
import { DeckAnalyzer } from '../../services/deckAnalyzer'
import { reportAnalysisCompleted } from '../../services/analysisMetrics'
import { DECK_NAME_MAX_LENGTH, normalizeDeckName } from '../../lib/deckName'
import { PrivacyStorage, type AnalysisRecord } from '../../lib/privacy'
import { analysisDeckText } from '../../utils/analysisText'
import { ESTIMATE_MODEL } from '../../utils/decision'
import { variantChanges } from '../../utils/variant'
import { ShareContext } from './ShareContext'
import { CompareView } from './CompareView'
import { useI18n, msg, msgf } from '../../i18n'
import { FileInput } from '../common/FileInput'

export function CompareChange({
  result,
  name,
  deckList,
  onClose,
}: {
  result: AnalysisResult
  name: string
  deckList?: string
  onClose: () => void
}) {
  const { t, tm } = useI18n()

  // This component is mounted only on explicit entry: A is an immutable snapshot,
  // independent of both the persisted Analyzer draft and every B calculation.
  const [original] = useState<AnalysisRecord>(() => ({
    id: 'original',
    timestamp: Date.now(),
    deckName: name || t('Original'),
    deckList: deckList ?? analysisDeckText(result),
    analysis: structuredClone(result),
    consistency: result.consistency,
  }))
  const [a, setA] = useState(original)
  const [base, setBase] = useState(original.deckList)
  const [draft, setDraft] = useState(original.deckList)
  const [left, setLeft] = useState<SideboardSwap[]>([])
  const [right, setRight] = useState<SideboardSwap[]>([])
  const [options, setOptions] = useState(initialCompare)
  const [replay, setReplay] = useState<string[]>([])
  const postBoard = !!(left.length || right.length)

  const suffix = t(' — variant')
  const defaultName =
    a.deckName.slice(0, DECK_NAME_MAX_LENGTH - suffix.length).replace(/[\uD800-\uDBFF]$/u, '') +
    suffix
  const [variantName, setVariantName] = useState(defaultName)
  const effectiveName = normalizeDeckName(variantName.trim()) || defaultName
  const [b, setB] = useState<AnalysisRecord | null>(null)
  const visibleB = useMemo(() => b && { ...b, deckName: effectiveName }, [b, effectiveName])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)
  // The result appears below the button, often below the screen: bring the reader to it.
  useEffect(() => {
    if (!b) return
    // i18n-ignore: media query
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    resultRef.current?.focus({ preventScroll: true })
    resultRef.current?.scrollIntoView?.({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  }, [b])
  const cancel = () => {
    const current = pending.current
    pending.current = null
    current?.abort()
    setBusy(false)
  }
  useEffect(
    () => () => {
      pending.current?.abort()
      pending.current = null
    },
    []
  )
  const diff = useMemo(() => {
    try {
      const A = buildBoard({ originalDeck: base, swaps: left })
      const B = buildBoard({ originalDeck: draft, swaps: right })
      return { A, B, ...variantChanges(A.deck, B.deck), warnings: B.warnings, error: '' }
    } catch (e) {
      return {
        A: undefined,
        B: undefined,
        changes: [],
        warnings: [],
        commanderChanged: false,
        error: e instanceof Error ? e.message : msg('Invalid deck list'),
      }
    }
  }, [base, draft, left, right])
  const close = () => {
    cancel()
    onClose()
  }
  const invalidate = () => {
    cancel()
    setB(null)
    setSaved(false)
    setError('')
    setReplay([])
  }
  const calculate = async (file?: File) => {
    if (!file && (!diff.A || !diff.B || diff.commanderChanged)) return
    invalidate()
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    const { signal } = controller
    const analyze = async (deck: string, id: string, deckName: string): Promise<AnalysisRecord> => {
      signal.throwIfAborted()
      const analysis = await DeckAnalyzer.analyzeDeck(deck, { signal })
      return {
        id,
        timestamp: Date.now(),
        deckName,
        deckList: deck,
        analysis,
        consistency: analysis.consistency,
      }
    }
    try {
      if (file && file.size > compareFileLimit) throw new Error(msg('Compare file exceeds 1 MiB.'))
      const imported = file ? readCompare(await file.text()) : null
      signal.throwIfAborted()
      const [deckA, deckB] = imported
        ? imported.boards.map((board) => board.deck)
        : [left.length ? diff.A!.deck : base, right.length ? diff.B!.deck : draft]
      const ref =
        !imported && a.deckList === deckA
          ? a
          : await analyze(deckA, 'original', imported ? t('Imported A') : a.deckName)
      const next = await analyze(deckB, 'draft', imported ? t('Imported B') : effectiveName)
      if (pending.current !== controller || signal.aborted) return
      if (imported) {
        const [planA, planB] = imported.plans
        setBase(planA.originalDeck)
        setDraft(planB.originalDeck)
        setLeft(planA.swaps)
        setRight(planB.swaps)
        setOptions(imported.options)
        setVariantName(t('Imported B'))
        const same = [ref, next].every(
          (r, i) => JSON.stringify(r.analysis.cards) === imported.metadata[i]
        )
        setReplay([
          same
            ? msg('Card snapshots match. Imported scores ignored.')
            : msg('Card metadata or order changed. This is a new analysis using current data.'),
          ...(imported.olderEstimate
            ? [
                msgf(
                  'This file used the older estimate (pool-v1). It was recalculated with {model}, so percentages can be lower.',
                  { model: ESTIMATE_MODEL }
                ),
              ]
            : []),
        ])
      }
      setA(ref)
      setB(next)
      void reportAnalysisCompleted()
    } catch (e) {
      if (pending.current === controller && !signal.aborted)
        setError(
          e instanceof Error && !(e instanceof SyntaxError)
            ? e.message
            : msg('Invalid file or analysis failed. Your draft is preserved.')
        )
    } finally {
      if (pending.current === controller) {
        pending.current = null
        setBusy(false)
      }
    }
  }
  const save = () => {
    if (!b) return
    try {
      PrivacyStorage.saveAnalysis({
        ...b,
        deckName: effectiveName,
      })
      setSaved(true)
      setError('')
    } catch (e) {
      setError(
        e instanceof Error ? e.message : msg('Could not save. Original and draft are preserved.')
      )
    }
  }
  return (
    <Dialog
      open
      onClose={close}
      maxWidth="md"
      fullWidth
      aria-labelledby="compare-change-title"
      PaperProps={{
        sx: {
          backgroundColor: (theme) => (theme.palette.mode === 'dark' ? '#191a1f' : '#ffffff'),
          backgroundImage: 'none',
          m: { xs: 1, sm: 4 },
          width: { xs: 'calc(100% - 16px)', sm: '100%' },
        },
      }}
    >
      <DialogTitle id="compare-change-title" sx={{ color: 'text.primary' }}>
        {t('Compare a change')}
      </DialogTitle>
      <DialogContent dividers>
        <Typography sx={{ mb: 1 }}>
          {t(
            'Your original A is preserved. You choose the change. B is a temporary draft until you save it. Closing discards an unsaved draft.'
          )}
        </Typography>
        <Box component="details" sx={{ mb: 2 }}>
          <Box component="summary" sx={{ cursor: 'pointer' }}>
            {t('How this comparison works')}
          </Box>
          <Typography>
            {t(
              'This compares the indicated event, not overall deck strength. No card changes are recommended automatically.'
            )}
          </Typography>
        </Box>
        <Box component="details" sx={{ mb: 2 }}>
          <Box component="summary" sx={{ cursor: 'pointer' }}>
            {t('Restore a Compare recipe')}
          </Box>
          <Typography variant="body2" sx={{ my: 1 }}>
            {t(
              'Choose a private Compare JSON (up to 1 MiB) to replace both drafts in this dialog. Your Analyzer deck stays intact. The file stays local. Recalculation may send card names to Scryfall.'
            )}
          </Typography>
          <FileInput
            aria-label={t('Import Compare JSON')}
            accept=".json,application/json"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void calculate(file)
            }}
          />
        </Box>
        <Typography variant="h6" component="h3" color="text.primary">
          A — {a.deckName}
        </Typography>
        {diff.A && (
          <BoardPlanEditor
            side="A"
            board={diff.A}
            swaps={left}
            change={(swaps) => {
              invalidate()
              setLeft(swaps)
            }}
          />
        )}
        {a.deckList === (left.length ? diff.A?.deck : base) && (
          <Typography>
            {t('{cards} library cards · {lands} lands', {
              cards: a.analysis.totalCards,
              lands: a.analysis.totalLands,
            })}
          </Typography>
        )}
        <Box component="details" sx={{ my: 1 }}>
          <Box component="summary" sx={{ cursor: 'pointer' }}>
            {t('Original deck by zone')}
          </Box>
          <Box component="pre" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {base}
          </Box>
        </Box>
        <Alert severity="info" sx={{ my: 2 }}>
          {a.deckList === (left.length ? diff.A?.deck : base) && <PreviewCoverage a={a} />}{' '}
          {t(
            'Commander stays fixed in this version. Different library sizes hide exact deltas. The estimate uses each actual size.'
          )}
        </Alert>
        <TextField
          label={t('Variant name')}
          value={variantName}
          onChange={(e) => {
            setVariantName(e.target.value)
            setSaved(false)
          }}
          fullWidth
          inputProps={{ maxLength: DECK_NAME_MAX_LENGTH }}
          sx={{ mb: 2 }}
        />
        <TextField
          autoFocus
          label={t('B — edit your variant deck list')}
          multiline
          minRows={5}
          maxRows={14}
          fullWidth
          value={draft}
          onChange={(e) => {
            invalidate()
            setDraft(e.target.value)
            setRight([])
          }}
          inputProps={{ maxLength: 20000, spellCheck: false }}
        />
        {diff.B && (
          <BoardPlanEditor
            side="B"
            board={diff.B}
            swaps={right}
            change={(swaps) => {
              invalidate()
              setRight(swaps)
            }}
          />
        )}
        {!!right.length && (
          <Typography variant="body2">
            {t(
              'Editing the list resets B’s exchanges. Saving keeps the active deck. Use private JSON to keep both plans.'
            )}
          </Typography>
        )}
        <Typography variant="h6" component="h3" color="text.primary" sx={{ mt: 2 }}>
          {t('List changes before calculation')}
        </Typography>
        {diff.error && <Alert severity="error">{tm(diff.error)}</Alert>}
        {diff.commanderChanged && (
          <Alert severity="warning">
            {t('Keep the original commander unchanged. Edit the library or sideboard instead.')}
          </Alert>
        )}
        {diff.warnings.map((w) => (
          <Alert key={w} severity="warning">
            {tm(w)}
          </Alert>
        ))}
        <Box component="ul" aria-live="polite" sx={{ pl: 3, overflowWrap: 'anywhere' }}>
          {diff.changes.length ? (
            diff.changes.map((c) => (
              <li key={`${c.section}:${c.name}`}>
                {c.quantity > 0 ? t('Added') : t('Removed')} {Math.abs(c.quantity)} {c.name} (
                {c.section === 'main'
                  ? t('library')
                  : c.section === 'sideboard'
                    ? t('sideboard')
                    : t('commander')}
                )
              </li>
            ))
          ) : (
            <li>{t('No changes.')}</li>
          )}
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', my: 2 }}>
          <Button
            variant="contained"
            onClick={() => void calculate()}
            disabled={
              busy || !!diff.error || diff.commanderChanged || (!diff.changes.length && !postBoard)
            }
          >
            {t('Analyze variant')}
          </Button>
          {busy && <Button onClick={cancel}>{t('Cancel variant calculation')}</Button>}
        </Box>
        {busy && <Typography role="status">{t('Analyzing variant…')}</Typography>}
        {error && <Alert severity="error">{tm(error)}</Alert>}
        {replay.length > 0 && (
          <Alert
            severity={
              replay.length === 1 && replay[0].startsWith('Card snapshots match.')
                ? 'info'
                : 'warning'
            }
          >
            {replay.map(tm).join(' ')}
          </Alert>
        )}
        {visibleB && diff.A && diff.B && (
          <Box ref={resultRef} tabIndex={-1} sx={{ outline: 'none' }} data-testid="compare-result">
            <Typography sx={{ my: 1 }} fontWeight={600}>
              A · {left.length ? t('Post-board') : t('Main')} ·{' '}
              {t('{cards} library cards · {lands} lands', {
                cards: a.analysis.totalCards,
                lands: a.analysis.totalLands,
              })}
              <br />B · {right.length ? t('Post-board') : t('Main')} ·{' '}
              {t('{cards} library cards · {lands} lands', {
                cards: visibleB.analysis.totalCards,
                lands: visibleB.analysis.totalLands,
              })}
            </Typography>
            <CompareView
              a={a}
              b={visibleB}
              controls={{
                ...options,
                set: (patch) => setOptions((prev) => ({ ...prev, ...patch })),
                plans: [
                  { originalDeck: diff.A.original, swaps: left },
                  { originalDeck: diff.B.original, swaps: right },
                ],
              }}
            />
            {!postBoard && (
              <ShareContext result={a.analysis} name={a.deckName} comparison={visibleB} />
            )}
          </Box>
        )}
        {saved && (
          <Alert severity="success">
            {t('Variant saved separately in My Analyses. Original A was not changed.')}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={close}>{saved ? t('Close comparison') : t('Discard variant')}</Button>
        <Button variant="contained" onClick={save} disabled={!b || busy || saved}>
          {t('Save variant separately')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
