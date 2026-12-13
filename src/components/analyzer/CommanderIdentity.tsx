import { Button, Paper, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { batchFetchFromScryfall, getResolvedCard } from '../../services/cardResolver'
import { checkCommanderIdentity, type IdentityReport } from '../../services/commanderIdentity'
import type { DeckCard } from '../../services/deckAnalyzer'

export function CommanderIdentity({ cards }: { cards: DeckCard[] }) {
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
            status: 'Unknown',
            unknown: ['Card lookup failed. Please retry.'],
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
        Commander color identity · {running ? 'Checking…' : (report?.status ?? 'Not checked')}
        {report?.allowed && ' · ' + (report.allowed.join('') || 'Colorless')}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Active list only. Uses Scryfall card identities across faces and basic land types. Missing
        names are sent to Scryfall. House rules and full legality are outside this check.
      </Typography>
      {!!report?.conflicts.length && (
        <Typography color="error">
          Outside commander colors · {report.conflicts.join(', ')}
        </Typography>
      )}
      {!!report?.unknown.length && <Typography>Unknown · {report.unknown.join(', ')}</Typography>}
      <Button
        size="small"
        onClick={() => {
          setReport(undefined)
          setRunning(!running)
        }}
      >
        {running ? 'Cancel check' : 'Check color identity'}
      </Button>
    </Paper>
  )
}
