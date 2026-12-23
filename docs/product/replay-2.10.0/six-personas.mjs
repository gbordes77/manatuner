import { createRequire } from 'node:module'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
const P = fileURLToPath(new URL('../../..', import.meta.url))
const { chromium } = createRequire(P + '/package.json')('@playwright/test')
const decks = JSON.parse(fs.readFileSync(P + '/tests/fixtures/persona-decks.json'))
const BASE = process.env.BASE ?? 'http://localhost:5186',
  OUT = process.env.OUT ?? fs.mkdtempSync(tmpdir() + '/manatuner-replay-'),
  only = process.argv.slice(2)
const browser = await chromium.launch()
const report = {}
function persona(name, viewport, run, extra = {}) {
  return async () => {
    if (only.length && !only.includes(name)) return
    const log = []
    report[name] = log
    const say = (...x) =>
      log.push(x.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(' '))
    const hosts = {}
    const ctxOf = async (vp = viewport, more = extra) => {
      const ctx = await browser.newContext({
        viewport: vp,
        acceptDownloads: true,
        permissions: ['clipboard-read', 'clipboard-write'],
        ...more,
      })
      ctx.on('request', (r) => {
        const u = new URL(r.url())
        if (/^https?:/.test(u.protocol)) {
          const k =
            r.method() +
            ' ' +
            u.host +
            (u.host.includes('localhost') || u.host.includes('manatuner')
              ? r.method() === 'GET'
                ? ''
                : u.pathname
              : '')
          hosts[k] = (hosts[k] ?? 0) + 1
        }
      })
      return ctx
    }
    const newPage = async (ctx) => {
      const p = await ctx.newPage()
      p.on('pageerror', (e) => say('PAGE ERROR', e.message))
      p.on('console', (m) => m.type() === 'error' && say('CONSOLE', m.text().slice(0, 160)))
      return p
    }
    const h = {
      say,
      ctxOf,
      newPage,
      shot: (p, n, full) => p.screenshot({ path: `${OUT}/${name}-${n}.png`, fullPage: !!full }),
      paste: async (p, deck, title) => {
        if (title) await p.getByLabel('Deck Name (optional)').fill(title)
        await p.getByPlaceholder(/paste your decklist/i).fill(deck)
        const t = Date.now()
        await p.getByRole('button', { name: /analyze manabase/i }).click()
        await p.getByTestId('analysis-results').waitFor({ timeout: 45000 })
        await p.getByTestId('tab-castability').click()
        await p.getByTestId('spell-odds').getByRole('listitem').first().waitFor({ timeout: 45000 })
        say('result in', ((Date.now() - t) / 1000).toFixed(1), 's')
        await p.waitForTimeout(700)
      },
      verdict: async (p) =>
        say('VERDICT', (await p.getByTestId('quick-verdict').innerText()).replace(/\n+/g, ' | ')),
      rows: async (p, n = 99) =>
        say(
          'ROWS',
          (
            await p
              .getByTestId('spell-odds')
              .getByRole('listitem')
              .evaluateAll((els) =>
                els.map(
                  (e) =>
                    e.querySelector('strong').textContent +
                    ' ' +
                    [
                      ...e.querySelectorAll(
                        '[data-testid=mana-estimate],[data-testid=best-case],[data-testid=exact-odds]'
                      ),
                    ]
                      .map((x) => x.textContent.match(/\S+%/)[0])
                      .join('/') +
                    ' ' +
                    (
                      e.innerText.match(
                        /First half only|Real cost is lower|Can be cast another way|lands only \S+%|Calculation unavailable/g
                      ) ?? []
                    ).join(' · ')
                )
              )
          ).slice(0, n)
        ),
      visibleRows: async (p) =>
        say(
          'rows fully on first screen',
          await p
            .getByTestId('spell-odds')
            .getByRole('listitem')
            .evaluateAll(
              (els) =>
                els.filter((e) => {
                  const r = e.getBoundingClientRect()
                  return r.top >= 0 && r.bottom <= innerHeight
                }).length
            )
        ),
      compare: async (p, deckB, keep) => {
        await p.getByRole('button', { name: 'Compare a change', exact: true }).click()
        const d = p.getByRole('dialog', { name: 'Compare a change' })
        say('before editing:', await d.getByText(/A only ·/).innerText())
        await d.getByRole('textbox', { name: /edit your variant/ }).fill(deckB)
        await d.getByRole('button', { name: 'Analyze variant' }).click()
        await d.getByRole('region', { name: 'Saved build comparison' }).waitFor({ timeout: 45000 })
        await p.waitForTimeout(500)
        say('models', await d.getByRole('group', { name: 'Comparison model' }).innerText())
        say(
          'COMPARE',
          await d
            .getByTestId('comparison-spell')
            .evaluateAll((els) => els.map((e) => e.innerText.replace(/\n/g, ' ')))
        )
        say(
          'dialog scroll height',
          await d.locator('.MuiDialogContent-root').evaluate((e) => e.scrollHeight)
        )
        if (!keep) await d.getByRole('button', { name: 'Discard variant' }).click()
        return d
      },
      save: async (p, click, file) => {
        const w = p.waitForEvent('download')
        await click()
        const path = `${OUT}/${name}-${file}`
        await (await w).saveAs(path)
        return fs.readFileSync(path, 'utf8')
      },
      tab: async (p, id) => {
        await p.getByTestId('tab-' + id).click()
        await p.waitForTimeout(id === 'mulligan' ? 4000 : 900)
      },
      odd: async (p, where) => {
        const t = await p.locator('main').innerText()
        const m = t.match(/\d+\.\d{4,}%?/g)
        say('long decimals in', where, m ?? 'none')
      },
    }
    const ctx = await ctxOf()
    const page = await newPage(ctx)
    try {
      await run(h, page, ctx)
    } catch (e) {
      say('SCRIPT STOP', e.message.slice(0, 500))
      await h.shot(page, 'STOP').catch(() => {})
    }
    say('REQUESTS', hosts)
  }
}
const exportAs = (p, label) => async () => {
  await p.getByRole('button', { name: 'Export Blueprint', exact: true }).click()
  await p.getByRole('menuitem', { name: label, exact: true }).click()
}
const leo = persona(
  'leo',
  { width: 390, height: 844 },
  async (h, p, ctx) => {
    await p.goto(BASE + '/')
    await h.shot(p, 'home')
    h.say('CTA in view', await p.getByRole('button', { name: /paste a deck/i }).isVisible())
    await p
      .getByRole('button', { name: /paste a deck/i })
      .first()
      .click()
    await h.paste(p, decks.leo)
    await h.verdict(p)
    await h.rows(p)
    await h.visibleRows(p)
    await h.shot(p, 'result')
    await p.getByText('Settings', { exact: true }).first().click()
    await h.shot(p, 'settings')
    await h.tab(p, 'analysis')
    await h.shot(p, 'analysis')
    await h.odd(p, 'analysis')
    h.say('sub-tabs', await p.getByTestId('analyzer-tabpanel-1').getByRole('tab').allInnerTexts())
    await p.getByTestId('analysis-subtab-recommendations').click()
    await p.waitForTimeout(500)
    h.say(
      'RECO',
      (await p.getByTestId('analyzer-tabpanel-1').innerText()).replace(/\n+/g, ' | ').slice(0, 900)
    )
    await h.tab(p, 'mulligan')
    await h.shot(p, 'mulligan')
    await h.odd(p, 'mulligan')
    await h.tab(p, 'manabase')
    await h.shot(p, 'manabase')
    await h.odd(p, 'manabase')
    await h.tab(p, 'castability')
    await h.compare(
      p,
      decks.leo.replace('20 Mountain', '21 Mountain').replace('4 Shock', '3 Shock')
    )
    const url = p.url()
    const q = await h.newPage(await h.ctxOf())
    await q.goto(url)
    await q.waitForTimeout(1200)
    h.say(
      'raw address',
      url,
      'friend sees deck:',
      (await q.getByPlaceholder(/paste your decklist/i).inputValue()).length
    )
    h.say('warning near address?', await p.getByText(/address bar alone/).isVisible())
  },
  { hasTouch: true }
)
const sarah = persona('sarah', { width: 1366, height: 820 }, async (h, p, ctx) => {
  await p.goto(BASE + '/my-analyses')
  h.say('empty history', (await p.locator('main').innerText()).slice(0, 160).replace(/\n+/g, ' | '))
  await p.goto(BASE + '/analyzer')
  await h.paste(p, decks.sarah, 'Dimir FNM')
  await h.verdict(p)
  await h.rows(p)
  await h.visibleRows(p)
  await h.shot(p, 'result')
  h.say('format', await p.getByRole('combobox').first().innerText())
  await h.tab(p, 'analysis')
  await p.getByTestId('analysis-subtab-recommendations').click()
  await h.shot(p, 'reco')
  await h.tab(p, 'castability')
  const d = await h.compare(
    p,
    decks.sarah.replace('9 Island', '10 Island').replace('3 Cut Down', '2 Cut Down'),
    true
  )
  await h.shot(p, 'compare')
  await d.getByLabel('Spell to share').selectOption('Cut Down')
  await d.getByRole('button', { name: 'Copy result' }).click()
  h.say('COPIED', await p.evaluate(() => navigator.clipboard.readText()))
  const w = p.waitForEvent('download')
  await d.getByRole('button', { name: 'Save PNG' }).click()
  await (await w).saveAs(`${OUT}/sarah-share.png`)
  const json = JSON.parse(
    await h.save(p, () => d.getByRole('button', { name: /Private JSON/ }).click(), 'compare.json')
  )
  h.say(
    'JSON',
    json.version,
    json.model,
    json.rows.find((r) => r.name === 'Cut Down')
  )
  await d.getByText('Preview context to share (optional)').click()
  h.say(
    'CONTEXT',
    (await d.getByRole('textbox', { name: 'Context preview' }).inputValue())
      .split('\n')
      .filter((l) => /Cut Down|Spell odds/.test(l))
  )
  await d.getByRole('button', { name: 'Save variant separately' }).click()
  await d.getByRole('button', { name: 'Close comparison' }).click()
  await p.getByRole('button', { name: 'Share', exact: true }).click()
  await p.waitForTimeout(500)
  const link = await p.evaluate(() => navigator.clipboard.readText())
  h.say('LINK', link.slice(0, 60))
  await p.setViewportSize({ width: 820, height: 1100 })
  await p.goto(BASE + '/my-analyses')
  await p.waitForTimeout(600)
  await h.shot(p, 'history-tablet')
  h.say('history', (await p.locator('main').innerText()).replace(/\n+/g, ' | ').slice(0, 500))
  await p
    .getByRole('button', { name: /load in analyzer/i })
    .first()
    .click()
  await p.waitForTimeout(800)
  h.say('loaded', (await p.getByPlaceholder(/paste your decklist/i).inputValue()).slice(0, 40))
  const q = await h.newPage(await h.ctxOf({ width: 390, height: 844 }, { hasTouch: true }))
  await q.goto(link)
  await q.waitForTimeout(800)
  h.say('phone name', await q.getByLabel('Deck Name (optional)').inputValue())
  await q.getByRole('button', { name: /analyze manabase/i }).click()
  await q.getByTestId('spell-odds').getByRole('listitem').first().waitFor({ timeout: 45000 })
  await h.rows(q, 4)
})
const karim = persona('karim', { width: 1536, height: 920 }, async (h, p, ctx) => {
  await p.goto(BASE + '/analyzer')
  await h.paste(p, decks.karim, 'Rakdos RCQ')
  await h.verdict(p)
  await h.rows(p)
  await h.visibleRows(p)
  await h.shot(p, 'result')
  h.say((await p.getByTestId('sideboard-scope').innerText()).replace(/\n+/g, ' | '))
  const m = await h.newPage(ctx)
  await m.goto(BASE + '/mathematics')
  h.say(
    'math mentions pool-v1',
    (await m.locator('main').innerText()).includes('pool-v1'),
    'joint',
    (await m.locator('main').innerText()).includes('joint-lands-v1')
  )
  await h.tab(p, 'blueprint')
  await h.odd(p, 'blueprint')
  const csv = await h.save(p, exportAs(p, 'CSV (Sheets / Pandas)'), 'k.csv')
  h.say(
    'CSV',
    csv.split('\n').filter((l) => /version|Engine|deck,(Bonecrusher|Unholy)/i.test(l))
  )
  const js = JSON.parse(await h.save(p, exportAs(p, 'JSON (Backup)'), 'k.json'))
  h.say(
    'JSON',
    js.schema,
    js.version ?? js.engine,
    js.healthScore,
    js.analysis.cards.filter((c) => c.firstHalfOnly).map((c) => [c.name, c.manaCost, c.cmc])
  )
  await h.tab(p, 'castability')
  const d = await h.compare(
    p,
    decks.karim.replace('5 Swamp', '4 Swamp').replace('3 Mountain', '4 Mountain'),
    true
  )
  await h.shot(p, 'compare')
  await d.getByRole('button', { name: /^Tempo/ }).click()
  await d
    .getByText(/95% sampling bound/)
    .first()
    .waitFor({ timeout: 30000 })
    .catch(() => h.say('tempo: no result'))
  h.say(
    'TEMPO',
    (await d.getByRole('status').first().innerText()).replace(/\n+/g, ' | ').slice(0, 200)
  )
  await d.getByRole('button', { name: 'Discard variant' }).click()
  await m.goto(BASE + '/land-glossary')
  h.say('glossary', await m.getByRole('heading', { level: 1 }).innerText())
})
const natsuki = persona('natsuki', { width: 1440, height: 900 }, async (h, p, ctx) => {
  await p.goto(BASE + '/')
  h.say('API mentions', ((await p.locator('body').innerText()).match(/\bAPI\b/g) ?? []).length)
  const c = JSON.parse(await (await ctx.request.get(BASE + '/changelog.json')).text())
  h.say('changelog', c.current, c.versions[0].highlights[0])
  await p.goto(BASE + '/analyzer')
  await h.paste(p, decks.natsuki, 'Burn')
  await h.verdict(p)
  await h.rows(p)
  await h.visibleRows(p)
  await h.shot(p, 'result')
  await p.getByRole('button', { name: 'Post-board', exact: true }).click()
  await p.getByRole('button', { name: /Post-Board Analysis/i }).click()
  for (let i = 0; i < 2; i++) {
    await p.getByRole('button', { name: 'Increase sideboard Roiling Vortex' }).click()
    await p.getByRole('button', { name: 'Increase maindeck Searing Blaze' }).click()
  }
  await p.getByRole('button', { name: 'Apply Swaps' }).click()
  await p.waitForTimeout(600)
  await h.rows(p)
  await p.getByText(/Save or restore Castability/).click()
  const r = JSON.parse(
    await h.save(p, () => p.getByRole('button', { name: 'Download recipe' }).click(), 'recipe.json')
  )
  h.say('RECIPE', r.version, r.modelVersion, r.swaps, r.coverage, r.settings)
  await p.getByRole('button', { name: 'Main only' }).click()
  await p.locator('input[type=file]').first().setInputFiles(`${OUT}/natsuki-recipe.json`)
  await p.waitForTimeout(800)
  h.say('RESTORED', await p.getByText(/Settings and applied swaps loaded/).isVisible())
  const old = {
    ...r,
    version: '2.9.1',
    originalCards: r.originalCards.map(({ realCost, firstHalfOnly, ...x }) => x),
  }
  fs.writeFileSync(`${OUT}/natsuki-old.json`, JSON.stringify(old))
  await p.locator('input[type=file]').first().setInputFiles(`${OUT}/natsuki-old.json`)
  await p.waitForTimeout(800)
  h.say('2.9.1 RECIPE', await p.getByText(/Settings and applied swaps loaded/).isVisible())
  await h.compare(p, decks.natsuki.replace('20 Mountain', '19 Mountain\n1 Lightning Strike'))
})
const david = persona('david', { width: 1600, height: 970 }, async (h, p, ctx) => {
  await p.goto(BASE + '/')
  h.say('github', await p.locator('a[href*="github.com"]').first().getAttribute('href'))
  for (const r of ['/mathematics', '/privacy', '/library/karsten-colored-sources-2022']) {
    const x = await p.goto(BASE + r)
    h.say(r, x.status(), await p.getByRole('heading', { level: 1 }).first().innerText())
  }
  await p.goto(BASE + '/analyzer')
  await h.paste(p, decks.david, 'Mono-Blue')
  await h.verdict(p)
  await h.rows(p)
  await h.visibleRows(p)
  await h.shot(p, 'result')
  await p.getByTestId('verdict-method').locator('summary').click()
  h.say(
    'METHOD',
    (await p.getByTestId('verdict-method').innerText())
      .split('\n')
      .filter((l) => /left out|Health Score is/.test(l))
  )
  await p.getByRole('button', { name: 'Settings', exact: true }).click()
  await p.getByRole('button', { name: 'Exact goldfish potential' }).click()
  await p.getByTestId('exact-odds').nth(9).waitFor({ timeout: 45000 })
  h.say('header', (await p.getByTestId('castability-legend').innerText()).split('\n').slice(-3))
  await h.rows(p)
  await h.shot(p, 'exact')
  await p.getByRole('button', { name: 'On the draw', exact: true }).click()
  await p.waitForTimeout(2500)
  await h.rows(p)
  h.say('listed first', (await p.locator('main').innerText()).includes('listed first'))
  await h.tab(p, 'mulligan')
  await p.waitForTimeout(2500)
  h.say(
    'MULL',
    (
      (await p.getByTestId('analyzer-tabpanel-2').innerText()).match(/[^\n]*(seed|±)[^\n]*/gi) ?? []
    ).slice(0, 3)
  )
  await h.tab(p, 'blueprint')
  const js = JSON.parse(await h.save(p, exportAs(p, 'JSON (Backup)'), 'd.json'))
  h.say('JSON Counterspell', js.analysis.spellAnalysis.Counterspell, js.healthScore)
})
const thibault = persona('thibault', { width: 1440, height: 930 }, async (h, p, ctx) => {
  await p.goto(BASE + '/')
  await p.getByText('Try Commander · Atraxa').click()
  await p.getByTestId('spell-odds').getByRole('listitem').first().waitFor({ timeout: 45000 })
  await p.waitForTimeout(1200)
  await h.verdict(p)
  await h.rows(p)
  await h.visibleRows(p)
  await h.shot(p, 'atraxa')
  await p.getByText('Which sources count?').click()
  h.say(
    'RAMP',
    (await p.getByText(/×.*(Farseek|Nature's Lore|Three Visits)/).allInnerTexts()).filter(
      (t) => t.length < 300
    )
  )
  h.say(await p.getByText(/ramp cards detected|mana rocks\/dorks detected/).innerText())
  h.say(
    'banner offset',
    await p
      .getByTestId('commander-preset-banner')
      .evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY))
  )
  await p
    .getByLabel(/Count rocks/)
    .first()
    .click()
    .catch(async () => p.getByText('Count rocks & dorks').click())
  await p.waitForTimeout(500)
  await h.rows(p, 2)
  await p.getByText('Count rocks & dorks').click()
  await p.getByRole('button', { name: 'Settings', exact: true }).click()
  await p.getByRole('button', { name: /Use pod rules/ }).click()
  await p.waitForTimeout(500)
  await h.rows(p, 2)
  await h.tab(p, 'manabase')
  await h.shot(p, 'manabase')
  await h.tab(p, 'mulligan')
  await p.getByRole('button', { name: 'Edit Deck' }).click()
  await h.paste(p, decks.partners, 'Pod')
  await h.verdict(p)
  await h.tab(p, 'castability')
  await h.rows(p, 5)
  await p.getByRole('button', { name: 'Share', exact: true }).click()
  await p.waitForTimeout(500)
  const link = await p.evaluate(() => navigator.clipboard.readText())
  const q = await h.newPage(await h.ctxOf({ width: 834, height: 1112 }, { hasTouch: true }))
  await q.goto(link)
  await q.waitForTimeout(800)
  await q.getByRole('button', { name: /analyze manabase/i }).click()
  await q.getByTestId('spell-odds').getByRole('listitem').first().waitFor({ timeout: 45000 })
  await q.waitForTimeout(800)
  await h.verdict(q)
  await h.visibleRows(q)
  await h.shot(q, 'tablet')
  await p.getByRole('button', { name: 'Edit Deck' }).click()
  await h.paste(p, decks.partners.replace('1 Prismatic Omen', '1 Lightning Bolt'), 'Bolt')
  await h.verdict(p)
  await h.shot(p, 'bolt')
  await h.tab(p, 'manabase')
  h.say(
    'manabase mentions Red need',
    /Red[^\n]{0,40}(short|need)/i.test(await p.getByTestId('analyzer-tabpanel-3').innerText())
  )
  await h.shot(p, 'bolt-manabase')
  await h.tab(p, 'castability')
  await p.getByRole('button', { name: 'Check color identity' }).click()
  await p.getByText(/Outside commander colors/).waitFor({ timeout: 20000 })
  h.say('manual', await p.getByText(/Outside commander colors/).innerText())
})
const runs = [leo, sarah, karim, natsuki, david, thibault]
for (let i = 0; i < runs.length; i += 3) await Promise.all(runs.slice(i, i + 3).map((r) => r()))
await browser.close()
console.log('captures', OUT)
for (const [k, v] of Object.entries(report)) console.log('\n##### ' + k + '\n' + v.join('\n'))
