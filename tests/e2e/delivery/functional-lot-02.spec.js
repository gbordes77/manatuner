import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import cards from '../../fixtures/scryfall-audit.json' with { type: 'json' }

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('manatuner-onboarding-completed', 'true'))
  const wanted = [
    ...cards.filter((card) => card.name === 'Lightning Bolt'),
    {
      name: 'Savannah Lions',
      mana_cost: '{W}',
      cmc: 1,
      type_line: 'Creature — Cat',
      layout: 'normal',
      colors: ['W'],
    },
    {
      name: 'Opt',
      mana_cost: '{U}',
      cmc: 1,
      type_line: 'Instant',
      layout: 'normal',
      colors: ['U'],
    },
    {
      name: 'Test Hybrid',
      mana_cost: '{W/U}',
      cmc: 1,
      type_line: 'Instant',
      layout: 'normal',
      colors: ['W', 'U'],
    },
  ]
  await page.route('https://api.scryfall.com/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/cards/collection') {
      const names = route
        .request()
        .postDataJSON()
        .identifiers.map(({ name }) => name.toLowerCase())
      return route.fulfill({
        json: { data: wanted.filter(({ name }) => names.includes(name.toLowerCase())) },
      })
    }
    const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy')
    const card = wanted.find((item) => item.name.toLowerCase() === name?.toLowerCase())
    return route.fulfill({ json: card ?? {}, status: card ? 200 : 404 })
  })
})

async function analyze(page, text) {
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill(text)
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
}

test('F03 Compare and Post-board preserve library quantities when copies span lines', async ({
  page,
}) => {
  const deck =
    '52 Plains\n4 Savannah Lions\n2 Lightning Bolt\n2 Lightning Bolt\n\nSideboard\n1 Opt\n1 Opt'
  await analyze(page, deck)
  await page.getByRole('button', { name: 'Compare a change', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare a change' })
  const variant = dialog.getByRole('textbox', { name: 'B — edit your variant deck list' })
  const analyzeVariant = dialog.getByRole('button', { name: 'Analyze variant', exact: true })
  const merged = '52 Plains\n4 Savannah Lions\n4 Lightning Bolt\n\nSideboard\n2 Opt'
  await variant.fill(merged)
  await expect(analyzeVariant).toBeDisabled()
  await variant.fill(merged + '\n1 Savannah Lions')
  await expect(analyzeVariant).toBeEnabled()
  await analyzeVariant.click()
  const comparison = dialog.getByRole('region', { name: 'Saved build comparison' })
  const bolt = comparison.getByTestId('comparison-spell').filter({ hasText: 'Lightning Bolt' })
  await expect(bolt).toBeVisible()
  await expect(bolt.getByText('0%', { exact: true })).toHaveCount(2)
  await dialog.getByRole('button', { name: 'Discard variant', exact: true }).click()
  await page.getByTestId('tab-castability').click()
  await page.getByRole('button', { name: 'Post-board', exact: true }).click()
  await page.getByRole('button', { name: 'Post-Board Analysis', exact: true }).click()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Increase sideboard Opt' }).click()
    await page.getByRole('button', { name: 'Increase maindeck Lightning Bolt' }).click()
  }
  await page.getByRole('button', { name: 'Apply Swaps' }).click()
  await expect(page.getByText(/2 card\(s\) swapped in from sideboard/)).toBeVisible()
  await expect(page.getByTestId('format-family-banner')).toContainText('52 lands in 60')
})

test('F08 has matching missing-source and hybrid rows on screen and in five exports', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.addInitScript(() => localStorage.setItem('manatuner-theme', 'dark'))
  await analyze(page, '1 Plains\n54 Forest\n4 Opt\n1 Test Hybrid')
  await page.getByTestId('tab-blueprint').click()
  const table = page.getByRole('table', { name: 'Color source probabilities' })
  const blue = table.getByRole('row').filter({
    has: page.getByRole('rowheader', { name: /^Blue Required/ }),
  })
  await expect(blue.getByText('0.00%', { exact: true })).toHaveCount(4)
  await expect(table.getByRole('rowheader').filter({ hasText: 'Green' })).toContainText(
    'Not required'
  )
  await expect(table.getByRole('row').filter({ hasText: 'White or Blue' })).toContainText('11.67%')
  const scrollable = page.getByRole('region', { name: 'Scrollable mana blueprint' })
  expect(
    await scrollable.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
      return el.scrollLeft > 0
    })
  ).toBe(true)
  const rightEdge = (await scrollable.boundingBox()).x + (await scrollable.boundingBox()).width
  const lastColumn = await table.getByRole('columnheader', { name: 'T4' }).boundingBox()
  expect(lastColumn.x + lastColumn.width).toBeLessThanOrEqual(rightEdge + 1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await page.setViewportSize({ width: 1280, height: 950 })
  const results = {}
  for (const [kind, label] of [
    ['txt', 'Text report (accessible)'],
    ['csv', 'CSV (Sheets / Pandas)'],
    ['json', 'JSON (Backup)'],
    ['png', 'PNG (Social Media)'],
    ['pdf', 'PDF (Documentation)'],
  ]) {
    await page.getByRole('button', { name: 'Export Blueprint', exact: true }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: label, exact: true }).click()
    if (kind === 'txt')
      await page.getByRole('button', { name: 'Download text', exact: true }).click()
    const path = testInfo.outputPath('F08.' + kind)
    await (await download).saveAs(path)
    results[kind] = await readFile(path)
    if (kind === 'txt') {
      await page
        .getByRole('dialog', { name: 'Text report' })
        .getByRole('button', { name: 'Close', exact: true })
        .click()
    }
  }
  expect(results.txt.toString()).toContain('U (Required, 0 sources): T1 0.00%')
  expect(results.txt.toString()).toContain('W/U (Either color, 1 source): T1 11.67%')
  expect(results.csv.toString()).toContain('source_access,U,required,0,0,0,0,0')
  expect(results.csv.toString()).toContain('source_access,G,not-required,54,,,,')
  const rows = JSON.parse(results.json.toString()).sourceAccess.rows
  expect(rows.find(({ colors }) => colors.join('/') === 'U').probabilities).toEqual([0, 0, 0, 0])
  expect(rows.find(({ colors }) => colors.join('/') === 'W/U').probabilities[0]).toBeCloseTo(7 / 60)
  expect(results.png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
  expect(results.pdf.subarray(0, 5).toString()).toBe('%PDF-')
})
