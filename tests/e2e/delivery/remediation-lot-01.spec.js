import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import cards from '../../fixtures/scryfall-audit.json' with { type: 'json' }

const card = (name, mana_cost, cmc, type_line, colors = []) => ({
  name,
  mana_cost,
  cmc,
  type_line,
  colors,
  color_identity: colors,
  oracle_text: '',
  layout: 'normal',
})
const records = [
  { ...card('Plains', '', 0, 'Basic Land — Plains'), produced_mana: ['W'], color_identity: ['W'] },
  card('Savannah Lions', '{W}', 1, 'Creature — Cat', ['W']),
  card('Ornithopter', '{0}', 0, 'Artifact Creature — Thopter'),
  card('Gingerbrute', '{1}', 1, 'Artifact Creature — Food Golem'),
  card('Opt', '{U}', 1, 'Instant', ['U']),
  cards.find((entry) => entry.name === 'Lightning Bolt'),
]
const metricsPath = '/api/metrics/analysis-completed'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('manatuner-onboarding-completed', 'true'))
  await page.route(
    (url) => url.pathname === metricsPath,
    (route) => route.fulfill({ status: 204 })
  )
  await page.route('https://api.scryfall.com/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === '/cards/collection') {
      const names = request.postDataJSON().identifiers.map(({ name }) => name.toLowerCase())
      await route.fulfill({
        json: {
          object: 'list',
          data: records.filter(({ name }) => names.includes(name.toLowerCase())),
        },
      })
      return
    }
    const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy')
    const match = records.find((entry) => entry.name.toLowerCase() === name?.toLowerCase())
    await route.fulfill({
      status: match ? 200 : 404,
      json: match ?? { object: 'error', code: 'not_found' },
    })
  })
})

async function analyze(page, deck) {
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill(deck)
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
}

async function probabilities(page) {
  await page.getByTestId('tab-analysis').click()
  await page.getByTestId('analysis-subtab-probabilities').click()
  const results = page.getByTestId('analysis-results')
  await expect(results.getByText('Average CMC', { exact: true })).toBeVisible()
  return results
}

const cases = [
  {
    label: 'white spell and matching sources',
    deck: '56 Plains\n4 Savannah Lions\n\nSideboard\n1 Opt',
    lands: 56,
    spells: [['Savannah Lions', 4, 100]],
    average: 1,
    health: 100,
    risk: 0,
  },
  {
    label: 'red spell and no matching sources',
    deck: '56 Plains\n4 Lightning Bolt\n\nSideboard\n1 Opt',
    lands: 56,
    spells: [['Lightning Bolt', 4, 0]],
    average: 1,
    health: 0,
    risk: 100,
  },
  {
    label: 'lands only',
    deck: '60 Plains',
    lands: 60,
    spells: [],
    average: null,
    health: null,
    risk: null,
  },
  {
    label: 'zero-mana spells with lands',
    deck: '56 Plains\n4 Ornithopter',
    lands: 56,
    spells: [['Ornithopter', 4, 100]],
    average: 0,
    health: null,
    risk: 0,
  },
  {
    label: 'zero-mana spells without lands',
    deck: '60 Ornithopter',
    lands: 0,
    spells: [['Ornithopter', 60, 100]],
    average: 0,
    health: null,
    risk: 0,
  },
  {
    label: 'zero and positive generic costs',
    deck: '56 Plains\n1 Ornithopter\n3 Gingerbrute',
    lands: 56,
    spells: [
      ['Ornithopter', 1, 100],
      ['Gingerbrute', 3, 100],
    ],
    average: 0.75,
    health: 100,
    risk: 0,
  },
  {
    label: 'positive generic costs without lands',
    deck: '60 Gingerbrute',
    lands: 0,
    spells: [['Gingerbrute', 60, 0]],
    average: 1,
    health: 0,
    risk: 100,
  },
]

for (const { label, deck, lands, spells, average, health, risk } of cases) {
  test(`LOT 1 F01/F09 — ${label}`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await analyze(page, deck)

    const verdict = page.getByTestId('quick-verdict')
    if (health === null) {
      await expect(verdict).toContainText('Health Score not applicable')
      await expect(verdict).not.toContainText(/Excellent|Needs work/i)
      await expect(verdict).toContainText(
        average === null
          ? 'The main deck contains no spells.'
          : 'The modeled spell costs require no mana.'
      )
    } else {
      await expect(verdict).toContainText(`Health Score ${health}%`)
    }

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('manatuner_analyses')))
    expect(saved).toHaveLength(1)
    const analysis = saved[0].analysis
    expect(analysis.totalCards).toBe(60)
    expect(analysis.totalLands).toBe(lands)
    expect(analysis.totalNonLands).toBe(60 - lands)
    if (health === null) {
      expect(analysis).toMatchObject({
        consistencyUnavailable: true,
        manaAssessmentNotApplicable: average === null ? 'no-spells' : 'zero-mana-costs',
        rating: null,
      })
      expect(analysis.colorAccessByTurn).toBeUndefined()
    }
    expect(analysis.spellAnalysis).toEqual(
      Object.fromEntries(
        spells.map(([name, count, percent]) => [
          name,
          { castable: (count * percent) / 100, total: count, percentage: percent },
        ])
      )
    )
    if (average !== null) expect(analysis.averageCMC).toBe(average)

    await page.getByTestId('tab-analysis').click()
    for (const [name, count, percent] of spells) {
      const spell = page.locator('.MuiCard-root').filter({
        has: page.getByText(name, { exact: true }),
      })
      await expect(spell.getByText(`${percent}% castability`, { exact: true })).toBeVisible()
      await expect(
        spell.getByText(
          `${((count * percent) / 100).toFixed(2)}/${count} expected payable copies`,
          {
            exact: true,
          }
        )
      ).toBeVisible()
    }

    const results = await probabilities(page)
    await expect(
      results.getByText('Turn-by-Turn Casting Probability', { exact: true })
    ).toHaveCount(0)
    await expect(results.locator('.recharts-area')).toHaveCount(0)
    await expect(results.getByText('Overall Score', { exact: true })).toHaveCount(0)
    await expect(
      results
        .getByTestId('chart-average-mana-value')
        .getByText(average === null ? 'Not applicable' : average.toFixed(2), { exact: true })
    ).toBeVisible()
    await expect(
      results
        .getByTestId('chart-health-score')
        .getByText(health === null ? 'Not applicable' : `${health}%`, { exact: true })
    ).toBeVisible()
    const riskCard = results.locator('.mtg-card').filter({
      has: page.getByText('At-Risk Spells', { exact: true }),
    })
    await expect(
      riskCard.getByText(risk === null ? 'Not applicable' : `${risk}%`, { exact: true })
    ).toBeVisible()
    expect(errors).toEqual([])
  })
}

for (const width of [390, 768, 1440]) {
  for (const theme of ['light', 'dark']) {
    test(`LOT 1 Probabilities — ${width}px, ${theme}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript((mode) => localStorage.setItem('manatuner-theme', mode), theme)
      await analyze(page, '56 Plains\n4 Ornithopter')
      const results = await probabilities(page)

      await expect(results.getByTestId('chart-average-mana-value')).toContainText('0.00')
      await expect(results.getByTestId('chart-health-score')).toContainText('Not applicable')
      await expect(results.getByText('Color Distribution', { exact: true })).toBeVisible()
      await expect(results.getByText('Mana Curve Analysis', { exact: true })).toBeVisible()
      await expect(results.locator('.recharts-pie-sector').first()).toBeVisible()
      await expect(results.locator('.recharts-bar-rectangle path').first()).toBeVisible()
      const layout = await results.evaluate((element) => {
        const pageWidth = document.documentElement.scrollWidth
        const content = element.getBoundingClientRect()
        const cards = [...element.querySelectorAll('.mtg-card')].map((card) =>
          card.getBoundingClientRect()
        )
        return {
          pageFits: pageWidth <= innerWidth,
          cardFits: cards.every(
            (card) => card.left >= content.left - 1 && card.right <= content.right + 1
          ),
          darkBackground: getComputedStyle(document.body).backgroundColor === 'rgb(13, 13, 15)',
        }
      })
      expect(layout).toEqual({ pageFits: true, cardFits: true, darkBackground: theme === 'dark' })
      await results.getByTestId('chart-average-mana-value').scrollIntoViewIfNeeded()
      await page.screenshot({ path: testInfo.outputPath('probabilities.png'), fullPage: true })
    })
  }
}

test('LOT 1 S01 — Analyze and compare a land-only variant with the configured metrics mode', async ({
  page,
}) => {
  const enabled = process.env.VITE_ANALYSIS_METRICS_ENABLED === 'true'
  const requests = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.pathname !== metricsPath) return
    requests.push({
      method: request.method(),
      query: url.search,
      body: request.postData(),
    })
  })
  const completion = { method: 'POST', query: '', body: null }
  await analyze(page, '56 Plains\n4 Savannah Lions')
  if (enabled) await expect.poll(() => requests).toEqual([completion])
  else expect(requests).toEqual([])
  await page.getByRole('button', { name: 'Compare a change', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare a change' })
  await dialog.getByRole('textbox', { name: 'B — edit your variant deck list' }).fill('60 Plains')
  await dialog.getByRole('button', { name: 'Analyze variant', exact: true }).click()
  const comparison = dialog.getByRole('region', { name: 'Saved build comparison' })
  await expect(comparison.getByText('Health Score not applicable', { exact: true })).toBeVisible()
  await expect(comparison.getByText('Not applicable', { exact: true })).toHaveCount(2)
  if (enabled) await expect.poll(() => requests).toEqual([completion, completion])
  else expect(requests).toEqual([])
})

test('LOT 1 F09 — old land-only history hides the saved percentage without rewriting it', async ({
  page,
}) => {
  const storageKey = 'manatuner_analyses'
  const oldHistory = JSON.stringify([
    {
      id: 'legacy-plains',
      deckName: 'Legacy Plains',
      deckList: '60 Plains',
      timestamp: 0,
      consistency: 1,
      analysis: {
        totalCards: 60,
        totalLands: 60,
        averageCMC: 0,
        landRatio: 1,
        consistency: 1,
      },
    },
  ])
  await page.addInitScript(({ key, data }) => localStorage.setItem(key, data), {
    key: storageKey,
    data: oldHistory,
  })
  await page.goto('/my-analyses')
  await expect(page.getByText('Legacy Plains', { exact: true })).toBeVisible()
  await expect(page.getByText('Health Score not applicable', { exact: true })).toBeVisible()
  await expect(page.getByText('Not applicable', { exact: true })).toBeVisible()
  await expect(page.getByText('Excellent', { exact: true })).toHaveCount(0)
  expect(await page.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(oldHistory)
})

test('LOT 1 F09 — Blueprint and export distinguish a missing mean from zero', async ({
  page,
}, testInfo) => {
  for (const { deck, reason, average, csvValue } of [
    { deck: '60 Plains', reason: 'no-spells', average: 'Not applicable', csvValue: '' },
    { deck: '56 Plains\n4 Ornithopter', reason: 'zero-mana-costs', average: '0.00', csvValue: '0' },
  ]) {
    await analyze(page, deck)
    await page.getByTestId('tab-blueprint').click()
    const index = page.getByText('HEURISTIC MANA STABILITY INDEX', { exact: true }).locator('..')
    await expect(index.getByText('Not applicable', { exact: true })).toBeVisible()
    await expect(index.getByRole('progressbar')).toHaveCount(0)

    const contents = {}
    for (const [kind, label] of [
      ['txt', 'Text report (accessible)'],
      ['csv', 'CSV (Sheets / Pandas)'],
      ['json', 'JSON (Backup)'],
    ]) {
      await page.getByRole('button', { name: 'Export Blueprint', exact: true }).click()
      const pending = page.waitForEvent('download')
      await page.getByRole('menuitem', { name: label, exact: true }).click()
      if (kind === 'txt') {
        await page.getByRole('button', { name: 'Download text', exact: true }).click()
      }
      const path = testInfo.outputPath(reason + '.' + kind)
      await (await pending).saveAs(path)
      contents[kind] = await readFile(path, 'utf8')
      if (kind === 'txt') {
        await page
          .getByRole('dialog', { name: 'Text report' })
          .getByRole('button', { name: 'Close', exact: true })
          .click()
      }
    }
    expect(contents.txt).toContain('Health: Not applicable')
    expect(contents.txt).toContain('Average mana value: ' + average + ';')
    expect(contents.csv.split('\n')).toContain('summary,average_cmc,' + csvValue)
    const backup = JSON.parse(contents.json)
    expect(backup.stabilityScore).toBeNull()
    expect(backup.analysis.manaAssessmentNotApplicable).toBe(reason)
  }
})
