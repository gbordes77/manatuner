import type { ManaProducerDef } from '../../types/manaProducers'
import { msgf } from '../../i18n/message'

// Only independently audited activation contracts are admitted in exact mode.
const auditedProducers: Record<
  string,
  { generic: number; green: number; output: number; amount: number; delay: number }
> = {
  'Llanowar Elves': { generic: 0, green: 1, output: 16, amount: 1, delay: 1 },
  'Elvish Mystic': { generic: 0, green: 1, output: 16, amount: 1, delay: 1 },
  'Fyndhorn Elves': { generic: 0, green: 1, output: 16, amount: 1, delay: 1 },
  'Birds of Paradise': { generic: 0, green: 1, output: 31, amount: 1, delay: 1 },
  'Sol Ring': { generic: 1, green: 0, output: 32, amount: 2, delay: 0 },
}

export function producerActivationIssue(def: ManaProducerDef): string | undefined {
  const audited = auditedProducers[def.name]
  if (
    !audited ||
    def.castCostGeneric !== audited.generic ||
    (def.castCostColors.G ?? 0) !== audited.green ||
    Object.entries(def.castCostColors).some(([c, n]) => c !== 'G' && n) ||
    (def.producesAny ? 31 : def.producesMask) !== audited.output ||
    def.producesAmount !== audited.amount ||
    def.delay !== audited.delay
  )
    return msgf('Producer activation has not been audited: {name}', { name: def.name })
  if (
    !['DORK', 'ROCK'].includes(def.type) ||
    def.oneShot ||
    def.activationTax !== 0 ||
    ![0, 1].includes(def.delay)
  )
    return msgf('Unsupported producer mechanic: {name}', { name: def.name })
}
