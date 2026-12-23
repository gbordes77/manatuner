import { createRequire } from 'node:module'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
const P = fileURLToPath(new URL('../../..', import.meta.url))
const { chromium } = createRequire(P + '/package.json')('@playwright/test')
const decks = JSON.parse(fs.readFileSync(P + '/tests/fixtures/persona-decks.json'))
const B = 'https://www.manatuner.app',
  OUT = process.env.OUT ?? fs.mkdtempSync(tmpdir() + '/manatuner-replay-'),
  problems = [],
  sent = new Set()
const browser = await chromium.launch()
async function fresh(width, height, theme = 'light') {
  const ctx = await browser.newContext({
    viewport: { width, height },
    permissions: ['clipboard-read', 'clipboard-write'],
    serviceWorkers: 'allow',
  })
  await ctx.addInitScript((t) => {
    if (!localStorage.getItem('manatuner-theme')) localStorage.setItem('manatuner-theme', t)
  }, theme)
  const p = await ctx.newPage()
  p.on('pageerror', (e) => problems.push('page: ' + e.message))
  p.on(
    'console',
    (m) => m.type() === 'error' && problems.push('console: ' + m.text().slice(0, 200))
  )
  p.on(
    'request',
    (r) =>
      r.method() !== 'GET' &&
      sent.add(r.method() + ' ' + new URL(r.url()).host + new URL(r.url()).pathname)
  )
  return p
}
const ready = async (p) => {
  await p.getByTestId('spell-odds').getByRole('listitem').first().waitFor({ timeout: 45000 })
  await p.waitForTimeout(1200)
}
const list = (p) =>
  p
    .getByTestId('spell-odds')
    .getByRole('listitem')
    .evaluateAll((els) =>
      Object.fromEntries(
        els.map((e) => [
          e.querySelector('strong').textContent,
          e.innerText.match(/lands only (\S+)%/)?.[1] ??
            e.querySelector('[data-testid=mana-estimate]')?.textContent.match(/([<>]?\d+)%/)?.[1],
        ])
      )
    )
const paste = async (p, deck, name) => {
  await p.goto(B + '/analyzer')
  await p.getByLabel('Deck Name (optional)').fill(name)
  await p.getByPlaceholder(/paste your decklist/i).fill(deck)
  await p.getByRole('button', { name: /analyze manabase/i }).click()
  await ready(p)
}
async function agree(name, deck, swap, w, h, theme) {
  const p = await fresh(w, h, theme)
  await paste(p, deck, name)
  const shown = await list(p)
  console.log(name, w, await p.getByTestId('engine-stamp').textContent(), JSON.stringify(shown))
  await p.screenshot({ path: `${OUT}/${name}-${w}.png` })
  console.log(
    name,
    'overflow',
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  )
  await p.getByRole('button', { name: 'Share', exact: true }).click()
  await p.waitForTimeout(600)
  const link = await p.evaluate(() => navigator.clipboard.readText())
  await p.getByRole('button', { name: 'Compare a change', exact: true }).click()
  const d = p.getByRole('dialog', { name: 'Compare a change' })
  await d.getByRole('textbox', { name: /edit your variant/ }).fill(swap(deck))
  await d.getByRole('button', { name: 'Analyze variant' }).click()
  await d.getByTestId('comparison-spell').first().waitFor({ timeout: 45000 })
  const rows = await d
    .getByTestId('comparison-spell')
    .evaluateAll((els) =>
      els.map((e) => [
        e.querySelector('strong').textContent.split(' · ')[0],
        Number(e.innerText.match(/([\d.]+)% →/)?.[1]),
      ])
    )
  const off = rows.filter(([n, v]) => Math.abs(Number(shown[n]) - v) > 0.55)
  console.log(name, 'compare rows', rows.length, 'disagreements', JSON.stringify(off))
  return link
}
await Promise.all([
  (async () => {
    const link = await agree(
      'sarah',
      decks.sarah,
      (d) => d.replace('9 Island', '10 Island').replace('3 Cut Down', '2 Cut Down'),
      1366,
      820,
      'dark'
    )
    const q = await fresh(390, 844)
    await q.goto(link)
    await q.waitForTimeout(1000)
    console.log(
      '#d= link',
      link.includes('#d='),
      await q.getByLabel('Deck Name (optional)').inputValue()
    )
    await q.getByRole('button', { name: /analyze manabase/i }).click()
    await ready(q)
    console.log('phone Cut Down', (await list(q))['Cut Down'])
  })(),
  agree(
    'karim',
    decks.karim,
    (d) => d.replace('5 Swamp', '4 Swamp').replace('3 Mountain', '4 Mountain'),
    1536,
    920
  ),
  (async () => {
    const p = await fresh(390, 844, 'dark')
    await p.goto(B + '/analyzer?sample=edh')
    await ready(p)
    console.log('atraxa', (await p.getByTestId('quick-verdict').innerText()).replace(/\n+/g, ' | '))
    await p.screenshot({ path: OUT + '/atraxa-390.png' })
    await p.getByText('Which sources count?').click()
    for (const n of ['Farseek', "Nature's Lore", 'Three Visits'])
      console.log(n, await p.getByText(`1× ${n}`, { exact: true }).isVisible())
  })(),
  (async () => {
    const p = await fresh(1440, 930)
    await paste(p, decks.partners.replace('1 Prismatic Omen', '1 Lightning Bolt'), 'bolt')
    console.log('bolt', (await p.getByTestId('quick-verdict').innerText()).replace(/\n+/g, ' | '))
  })(),
])
console.log('captures', OUT)
console.log('problems', JSON.stringify(problems))
console.log('sent', [...sent])
await browser.close()
