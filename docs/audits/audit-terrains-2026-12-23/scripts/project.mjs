// Loads the real project code in Node, offline: every Scryfall request is answered from saved cards.
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export async function loadProject(root, cards) {
  const { build } = createRequire(path.join(root, 'package.json'))('esbuild')
  const outfile = path.join(mkdtempSync(path.join(tmpdir(), 'lands-')), 'project.mjs')
  await build({
    entryPoints: [fileURLToPath(new URL('./project-entry.mjs', import.meta.url))],
    bundle: true, platform: 'node', format: 'esm', outfile, logLevel: 'error',
    alias: { '@': path.join(root, 'src') }, loader: { '.json': 'json' },
    nodePaths: [path.join(root, 'node_modules')],
    define: { 'import.meta.env': '{"PROD":false,"DEV":false,"MODE":"audit"}' },
  })
  const store = new Map()
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k), clear: () => store.clear(),
  }
  console.debug = () => {}
  const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9/ ]/gi, '').toLowerCase().trim()
  const known = new Map(), alias = new Map(), requests = []
  for (const c of cards)
    for (const n of [c.name, ...(c.card_faces ?? []).map((f) => f.name)])
      if (!known.has(fold(n))) known.set(fold(n), c)
  for (const c of cards) if (c.flavor_name) alias.set(fold(c.flavor_name), c)
  // Checked on the live API on 2026-12-23: collection accepts back faces and missing accents,
  // but not alternate (flavor) names. `named` accepts all of them.
  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input))
    requests.push(url.pathname)
    if (url.pathname === '/cards/collection') {
      const { identifiers } = JSON.parse(String(init.body))
      return Response.json({ data: identifiers.flatMap(({ name }) => known.get(fold(name)) ?? []) })
    }
    const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy') ?? ''
    const card = known.get(fold(name)) ?? alias.get(fold(name))
    return Response.json(card ?? {}, { status: card ? 200 : 404 })
  }
  // The app spaces its requests by 110 ms. Nothing leaves this machine, so skip the wait.
  const realTimeout = globalThis.setTimeout
  globalThis.setTimeout = (fn, ms, ...a) => realTimeout(fn, ms > 0 && ms <= 120 ? 0 : ms, ...a)
  const now = Date.now; let shift = 0; Date.now = () => now() + (shift += 120)
  const project = await import(pathToFileURL(outfile))
  return { ...project, requests }
}
