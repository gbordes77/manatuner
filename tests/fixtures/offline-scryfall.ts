import { vi } from 'vitest'
import cards from './scryfall-personas.json'

type Card = { name: string; card_faces?: { name: string }[] }

/** Answer Scryfall requests from saved card data. Unknown names return 404. */
export function stubScryfall(extra: Card[] = []) {
  const known = new Map<string, Card>()
  for (const card of [...extra, ...(cards as Card[])])
    for (const { name } of [card, ...(card.card_faces ?? [])])
      if (!known.has(name.toLowerCase())) known.set(name.toLowerCase(), card)
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input))
    if (url.pathname === '/cards/collection') {
      const { identifiers } = JSON.parse(String(init?.body)) as { identifiers: { name: string }[] }
      return Response.json({
        data: identifiers.flatMap(({ name }) => known.get(name.toLowerCase()) ?? []),
      })
    }
    const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy') ?? ''
    const card = known.get(name.toLowerCase())
    return Response.json(card ?? {}, { status: card ? 200 : 404 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}
