/** French sentences, keyed by the English sentence of the code. Loaded only for French readers. */
import type { Catalog } from '../core'
import analyzer from './analyzer.json'
import engine from './engine.json'
import guides from './guides.json'
import library from './library.json'
import same from './same.json'
import site from './site.json'

export const catalog: Catalog = {
  ...Object.fromEntries(same.map((text) => [text, text])),
  ...(site as unknown as Catalog),
  ...(guides as unknown as Catalog),
  ...(library as unknown as Catalog),
  ...(engine as unknown as Catalog),
  ...(analyzer as unknown as Catalog),
}
