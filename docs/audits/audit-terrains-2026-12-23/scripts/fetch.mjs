// One-off polite download. Neutral User-Agent, >= 150 ms between requests.
import { writeFileSync } from 'node:fs'
const out = process.argv[2]
const H = { 'User-Agent': 'land-coverage-check/1.0', Accept: 'application/json' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let requests = 0
async function get(url) {
  for (let i = 0; i < 4; i++) {
    await sleep(150); requests++
    const r = await fetch(url, { headers: H })
    if (r.status === 404) return null
    if (r.status === 429) { await sleep(5000 * (i + 1)); continue }
    if (!r.ok) throw new Error(r.status + ' ' + url)
    return r.json()
  }
  throw new Error('retries ' + url)
}
async function search(q, extra = '') {
  let url = 'https://api.scryfall.com/cards/search?q=' + encodeURIComponent(q) + '&unique=cards&order=name' + extra
  const cards = []; let total = null, warnings = []
  while (url) {
    const page = await get(url)
    if (!page) return { q, total: 0, cards }
    total = page.total_cards; warnings.push(...(page.warnings ?? []))
    cards.push(...page.data)
    url = page.has_more ? page.next_page : null
  }
  return { q, total, warnings, cards }
}
const jobs = {
  lands: ['t:land prefer:oldest', ''],
  latest: ['t:land', ''],
  extras: ['t:land prefer:oldest', '&include_extras=true'],
  flavor: ['t:land has:flavorname', ''],
}
for (const [k, [q, extra]] of Object.entries(jobs)) {
  const r = await search(q, extra)
  writeFileSync(`${out}/${k}.json`, JSON.stringify(r))
  console.log(k, 'total', r.total, 'got', r.cards.length, r.warnings ?? '')
}
const sets = await get('https://api.scryfall.com/sets')
writeFileSync(`${out}/sets.json`, JSON.stringify(sets))
console.log('sets', sets.data.length, 'requests', requests, new Date().toISOString())
