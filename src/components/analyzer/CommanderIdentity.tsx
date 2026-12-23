import { Button, Paper, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { batchFetchFromScryfall, getResolvedCard } from '../../services/cardResolver'
import { checkCommanderIdentity, type IdentityReport } from '../../services/commanderIdentity'
import type { DeckCard } from '../../services/deckAnalyzer'
import { msg, useI18n } from '../../i18n'

export function CommanderIdentity({ cards }: { cards: DeckCard[] }) {
  const { t, tm } = useI18n()

  const [running, setRunning] = useState(false)
  const [report, setReport] = useState<IdentityReport>()
  useEffect(() => {
    if (!running) return
    const controller = new AbortController()
    const { signal } = controller
    const run = async () => {
      try {
        await batchFetchFromScryfall(
          cards.map((c) => c.name),
          signal
        )
        if (!signal.aborted)
          setReport(checkCommanderIdentity(cards, (name) => getResolvedCard(name)?.data))
      } catch {
        if (!signal.aborted)
          setReport({
            status: msg('Unknown'),
            unknown: [msg('Card lookup failed. Please retry.')],
            conflicts: [],
          })
      } finally {
        if (!signal.aborted) setRunning(false)
      }
    }
    void run()
    return () => controller.abort()
  }, [cards, running])
  return (
    <Paper variant="outlined" sx={{ p: 1.5, mb: 2, overflowWrap: 'anywhere' }}>
      <Typography variant="subtitle2" role="status">
        {t('Commander color identity')} ·{' '}
        {running ? t('Checking…') : report ? t(report.status) : t('Not checked')}
        {report?.allowed && ' · ' + (report.allowed.join('') || t('Colorless'))}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {t(
          'Active list only. Uses Scryfall card identities across faces and basic land types. Missing names are sent to Scryfall. House rules and full legality are outside this check.'
        )}
      </Typography>
      {!!report?.conflicts.length && (
        <Typography color="error">
          {t('Outside commander colors')} · {report.conflicts.join(', ')}
        </Typography>
      )}
      {!!report?.unknown.length && (
        <Typography>
          {t('Unknown')} · {report.unknown.map(tm).join(', ')}
        </Typography>
      )}
      <Button
        size="small"
        onClick={() => {
          setReport(undefined)
          setRunning(!running)
        }}
      >
        {running ? t('Cancel check') : t('Check color identity')}
      </Button>
    </Paper>
  )
}
