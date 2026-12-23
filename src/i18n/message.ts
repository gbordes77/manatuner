/**
 * Sentences written far from the screen: data files, engines, workers.
 * Dependency-free, because build scripts bundle some of these files for Node.
 */
import type { Language } from './routes'

export type Values = Record<string, string | number>

/**
 * `{n}` is the value. French sentences may also write `{n|couleur|couleurs}`, which prints the
 * word that agrees with `n`: singular below 2. It allows several counts in one sentence.
 */
export function fill(template: string, language: Language, values?: Values): string {
  if (!values) return template
  return template.replace(/\{(\w+)(?:\|([^{}|]*)\|([^{}|]*))?\}/g, (whole, name, one, many) => {
    const value = values[name as string]
    if (value === undefined) return whole
    if (one !== undefined) {
      const count = parseFloat(String(value).replace(/\s/g, '').replace(',', '.'))
      return Math.abs(count) < 2 ? one : many
    }
    return language === 'fr' && typeof value === 'number'
      ? String(value).replace('.', ',')
      : String(value)
  })
}

/** Mark a constant for translation. It stays English until `t` or `tm` displays it. */
export const msg = <S extends string>(text: S): S => text

/**
 * Build an English sentence in a service that knows nothing about the display language.
 * `tm` recognizes it later, including in analyses saved long ago.
 */
export const msgf = (template: string, values: Values): string => fill(template, 'en', values)
