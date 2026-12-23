import { useState } from 'react'
import { Paper, Typography } from '@mui/material'
import type { DeckCard } from '../../services/deckAnalyzer'
import { producerActivationIssue } from '../../services/castability/producerContract'
import { PRODUCER_TYPE_NAMES, type ProducerInDeck } from '../../types/manaProducers'

type Source = Pick<DeckCard, 'name' | 'landMetadata'> & { landSearch?: 'any' | 'typed' }

const fromProducer = (def: ProducerInDeck['def']): Source => ({
  name: def.name,
  ...(def.type === 'LAND_RAMP' && { landSearch: def.producesAny ? 'any' : 'typed' }),
})

function limitation(card: Source) {
  if (card.landMetadata?.isMDFC)
    return 'Modal card · land profile only. No choice between spell and land.'
  if (card.name === 'Arcane Signet')
    return 'Commander-dependent fixing. Estimate assumes any color, even outside your identity.'
  if (card.name === 'Chromatic Lantern')
    return 'Rock output only. Universal land fixing is omitted.'
  if (card.name === 'Prismatic Omen') return 'Universal land fixing is omitted.'
  if (/^Talisman of /.test(card.name)) return 'Colored activation damage is ignored.'
  if (card.landSearch === 'typed')
    return 'Land search · only the colors of the basic types it names. No target availability or library thinning in the estimate.'
  if (card.landSearch === 'any')
    return 'Land search · no target availability or library thinning in the estimate.'
}

export function RampCoverage({
  cards,
  producers,
  enabled,
  exact,
}: {
  cards: DeckCard[]
  producers: ProducerInDeck[]
  enabled: boolean
  exact: boolean
}) {
  const [limited, filter] = useState(false)
  const count = producers.reduce((sum, p) => sum + p.copies, 0)
  const profiles = new Map(producers.map((p) => [p.def.name.toLowerCase(), p.def]))
  const others = cards.filter(
    (c) => !profiles.has(c.name.toLowerCase()) && (!c.isLand || limitation(c))
  )
  if (!count && !others.some(limitation)) return null
  return (
    <Paper variant="outlined" sx={{ mb: 2, p: 1.5, overflowWrap: 'anywhere' }}>
      <Typography variant="subtitle2">
        {count}{' '}
        {producers.every((p) => ['ROCK', 'DORK'].includes(p.def.type))
          ? 'mana rocks/dorks'
          : 'ramp cards'}{' '}
        detected
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {enabled && count
          ? exact
            ? 'Every activation must pass the exact model checks.'
            : 'Profiles feed the estimate. Timing and removal can limit their impact.'
          : 'Lands only. No ramp applied.'}{' '}
        Any change is for the whole package.
      </Typography>
      <details>
        <summary style={{ cursor: 'pointer', marginTop: 8 }}>Which sources count?</summary>
        <p>
          Setup uses mana from earlier sources. A creature normally waits a turn. Tempo excludes
          this entire package.
        </p>
        <label>
          <input type="checkbox" checked={limited} onChange={(e) => filter(e.target.checked)} />{' '}
          Only partial or unsupported sources
        </label>
        {producers.map(({ def, copies }) => {
          const issue = producerActivationIssue(def)
          if (limited && !issue && !limitation(fromProducer(def))) return null
          const output = def.producesAny
            ? 'any color'
            : [...'WUBRGC'].filter((_, i) => def.producesMask & (1 << i)).join('/') || 'unspecified'
          return (
            <Typography key={def.name} variant="body2" sx={{ mt: 1 }}>
              <strong>
                {copies}× {def.name}
              </strong>{' '}
              · {PRODUCER_TYPE_NAMES[def.type]} · setup{' '}
              {def.castCostGeneric +
                Object.values(def.castCostColors).reduce((n, v) => n + (v ?? 0), 0)}{' '}
              mana · {def.producesAmount} {output}, delay {def.delay} turn(s).{' '}
              {!enabled
                ? 'Disabled.'
                : exact
                  ? (issue ?? 'Audited activation.')
                  : issue
                    ? 'Estimate only.'
                    : 'Estimated here. Activation also audited for exact mode.'}{' '}
              {limitation(fromProducer(def))}
            </Typography>
          )
        })}
        {others.filter(limitation).map((c) => (
          <Typography key={c.name} variant="body2" sx={{ mt: 1 }}>
            <strong>{c.name}</strong> · No ramp profile. {limitation(c)}
          </Typography>
        ))}
        {!!others.length && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ cursor: 'pointer' }}>No ramp profile ({others.length} names)</summary>
            <Typography variant="body2">
              No recognized effect or insufficient data. Regular land sources are separate.
            </Typography>
            <Typography variant="body2">{others.map((c) => c.name).join(', ')}</Typography>
          </details>
        )}
      </details>
    </Paper>
  )
}
