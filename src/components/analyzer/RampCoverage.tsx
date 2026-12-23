import { useState } from 'react'
import { Box, Paper, Typography } from '@mui/material'
import type { DeckCard } from '../../services/deckAnalyzer'
import { producerActivationIssue } from '../../services/castability/producerContract'
import { uncountedRampReason } from '../../services/manaProducerService'
import { PRODUCER_TYPE_NAMES, type ProducerInDeck } from '../../types/manaProducers'
import { useI18n, msg } from '../../i18n'

type Source = Pick<DeckCard, 'name' | 'landMetadata'> & { landSearch?: 'any' | 'typed' }

const fromProducer = (def: ProducerInDeck['def']): Source => ({
  name: def.name,
  ...(def.type === 'LAND_RAMP' && { landSearch: def.producesAny ? 'any' : 'typed' }),
})

function limitation(card: Source) {
  if (card.landMetadata?.isMDFC)
    return msg('Modal card · land profile only. No choice between spell and land.')
  if (card.name === 'Arcane Signet')
    return msg(
      'Commander-dependent fixing. Estimate assumes any color, even outside your identity.'
    )
  if (card.name === 'Chromatic Lantern')
    return msg('Rock output only. Universal land fixing is omitted.')
  if (card.name === 'Prismatic Omen') return msg('Universal land fixing is omitted.')
  if (/^Talisman of /.test(card.name)) return msg('Colored activation damage is ignored.')
  if (card.landSearch === 'typed')
    return msg(
      'Land search · only the colors of the basic types it names. No target availability or library thinning in the estimate.'
    )
  if (card.landSearch === 'any')
    return msg('Land search · no target availability or library thinning in the estimate.')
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
  const { t, tm } = useI18n()

  const [limited, filter] = useState(false)
  const count = producers.reduce((sum, p) => sum + p.copies, 0)
  const profiles = new Map(producers.map((p) => [p.def.name.toLowerCase(), p.def]))
  const unprofiled = cards.filter(
    (c) => !profiles.has(c.name.toLowerCase()) && (!c.isLand || limitation(c))
  )
  const uncounted = unprofiled.filter((c) => !c.isLand && uncountedRampReason(c.name))
  const others = unprofiled.filter((c) => !uncounted.includes(c))
  if (!count && !uncounted.length && !others.some(limitation)) return null
  return (
    <Paper variant="outlined" sx={{ mb: 2, p: 1.5, overflowWrap: 'anywhere' }}>
      <Typography variant="subtitle2">
        {producers.every((p) => ['ROCK', 'DORK'].includes(p.def.type))
          ? t('{count} mana rocks/dorks detected', { count })
          : t('{count} ramp cards detected', { count })}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {enabled && count
          ? exact
            ? t('Every activation must pass the exact model checks.')
            : t('Profiles feed the estimate. Timing and removal can limit their impact.')
          : t('Lands only. No ramp applied.')}{' '}
        {t('Any change is for the whole package.')}
      </Typography>
      <details>
        <summary style={{ cursor: 'pointer', marginTop: 8 }}>{t('Which sources count?')}</summary>
        <p>
          {t(
            'Setup uses mana from earlier sources. A creature normally waits a turn. Tempo excludes this entire package.'
          )}
        </p>
        <label>
          <input type="checkbox" checked={limited} onChange={(e) => filter(e.target.checked)} />{' '}
          {t('Only partial or unsupported sources')}
        </label>
        {producers.map(({ def, copies }) => {
          const issue = producerActivationIssue(def)
          if (limited && !issue && !limitation(fromProducer(def))) return null
          const output = def.producesAny
            ? t('any color')
            : [...'WUBRGC'].filter((_, i) => def.producesMask & (1 << i)).join('/') ||
              t('unspecified')
          return (
            <Typography key={def.name} variant="body2" sx={{ mt: 1 }}>
              <strong>
                {copies}× {def.name}
              </strong>{' '}
              · {t(PRODUCER_TYPE_NAMES[def.type])} ·{' '}
              {t('setup {cost} mana · {amount} {output}, delay {delay} turn(s).', {
                cost:
                  def.castCostGeneric +
                  Object.values(def.castCostColors).reduce((n, v) => n + (v ?? 0), 0),
                amount: def.producesAmount,
                output,
                delay: def.delay,
              })}{' '}
              {!enabled
                ? t('Disabled.')
                : exact
                  ? issue
                    ? tm(issue)
                    : t('Audited activation.')
                  : issue
                    ? t('Estimate only.')
                    : t('Estimated here. Activation also audited for exact mode.')}{' '}
              {tm(limitation(fromProducer(def)))}
            </Typography>
          )
        })}
        {uncounted.length > 0 && (
          <Box sx={{ mt: 1.5 }} data-testid="uncounted-ramp">
            <Typography variant="subtitle2">{t('Not counted as ramp')}</Typography>
            {uncounted.map((c) => (
              <Typography key={c.name} variant="body2">
                <strong>{c.name}</strong> · {tm(uncountedRampReason(c.name))}
              </Typography>
            ))}
          </Box>
        )}
        {others.filter(limitation).map((c) => (
          <Typography key={c.name} variant="body2" sx={{ mt: 1 }}>
            <strong>{c.name}</strong> · {t('No ramp profile.')} {tm(limitation(c))}
          </Typography>
        ))}
        {!!others.length && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ cursor: 'pointer' }}>
              {t('No ramp profile ({n} names)', { n: others.length })}
            </summary>
            <Typography variant="body2">
              {t('No recognized effect or insufficient data. Regular land sources are separate.')}
            </Typography>
            <Typography variant="body2">{others.map((c) => c.name).join(', ')}</Typography>
          </details>
        )}
      </details>
    </Paper>
  )
}
