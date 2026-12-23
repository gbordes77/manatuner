import { createTranslator, type Translator } from '../i18n/core'

const COLORS: ReadonlyArray<readonly [en: string, fr: string]> = [
  ['White', 'Blanc'],
  ['Blue', 'Bleu'],
  ['Black', 'Noir'],
  ['Red', 'Rouge'],
  ['Green', 'Vert'],
]

/**
 * Show a deck name in the reader's language. Names chosen by the player never change. Only our
 * own names do: the examples, and « 3C White/Blue/Black - date » when the player left it empty.
 */
export function deckNameText(name: string, { lang, t }: Pick<Translator, 'lang' | 't'>): string {
  const automatic = /^([1-5]C )([\p{L}/]+)( - [\d./-]+)$/u.exec(name)
  if (!automatic) return t(name)
  const [, count, colors, date] = automatic
  const pairs = colors.split('/').map((color) => COLORS.find((known) => known.includes(color)))
  if (pairs.includes(undefined)) return name
  const wasFrench = pairs[0]![1] === colors.split('/')[0]
  if (wasFrench === (lang === 'fr')) return name
  return (
    count +
    pairs.map((pair) => pair![lang === 'fr' ? 1 : 0]).join('/') +
    dateText(date, wasFrench, lang)
  )
}

/** 12/23/2026 ↔ 23/12/2026. Older names used the browser's format: a zero or a 13+ gives it away. */
function dateText(text: string, wasFrench: boolean, lang: Translator['lang']): string {
  const parts = /^ - (\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text)
  if (!parts || (Number(parts[1]) > 12 && Number(parts[2]) > 12)) return text
  const [, first, second, year] = parts
  const dayFirst =
    Number(second) <= 12 &&
    (wasFrench || Number(first) > 12 || first[0] === '0' || second[0] === '0')
  const [day, month] = (dayFirst ? [first, second] : [second, first]).map(Number)
  return ` - ${createTranslator(lang).date(new Date(Number(year), month - 1, day))}`
}
