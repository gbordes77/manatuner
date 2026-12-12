import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const opt = {
  name: 'Opt',
  mana_cost: '{U}',
  cmc: 1,
  type_line: 'Instant',
  layout: 'normal',
  colors: ['U'],
}

test('F02 incomplete metadata stays unknown in Analyzer, Blueprint, exports and history', async ({
  page,
  context,
}, testInfo) => {
  let available = false
  await context.addInitScript(() => localStorage.setItem('manatuner-onboarding-completed', 'true'))
  await context.route('https://api.scryfall.com/**', (route) => {
    const url = new URL(route.request().url())
    return url.pathname === '/cards/collection'
      ? route.fulfill({ json: { data: available ? [opt] : [] } })
      : route.fulfill({ status: available ? 200 : 403, json: available ? opt : {} })
  })
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill('56 Plains\n4 Opt')
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  const verdict = page.locator('#quick-verdict')
  await expect(verdict).toContainText('Health Score unavailable')
  await expect(verdict).toContainText('56 confirmed lands')
  await expect(page.getByText('Try again to resolve: Opt.', { exact: true })).toBeVisible()
  await page.getByTestId('tab-analysis').click()
  await page.getByTestId('analysis-subtab-probabilities').click()
  await expect(page.getByText('Unavailable until all library cards are identified.')).toBeVisible()
  await page.getByTestId('analysis-subtab-recommendations').click()
  await expect(page.getByText('Unavailable until all library cards are identified.')).toBeVisible()

  await page.getByTestId('tab-blueprint').click()
  await expect(page.getByText('Mana calculations unavailable', { exact: true })).toBeVisible()
  await expect(page.getByText('HYPERGEOMETRIC PROBABILITY MATRIX')).toBeHidden()

  const contents = {}
  for (const [kind, label] of [
    ['csv', 'CSV (Sheets / Pandas)'],
    ['json', 'JSON (Backup)'],
  ]) {
    await page.getByRole('button', { name: 'Export Blueprint', exact: true }).click()
    const pending = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: label, exact: true }).click()
    const path = testInfo.outputPath('F02.' + kind)
    await (await pending).saveAs(path)
    contents[kind] = await readFile(path, 'utf8')
  }
  const csv = contents.csv.split('\n')
  expect(csv).toContain('resolution,Opt,unavailable')
  expect(csv).toContain('summary,confirmed_lands,56')
  expect(csv).toContain('summary,average_cmc,')
  const json = JSON.parse(contents.json)
  expect(json.stabilityScore).toBeNull()
  expect(json.analysis.probabilities).toBeNull()
  expect(json.analysis.averageCMC).toBeNull()
  expect(json.analysis.cards.find((card) => card.name === 'Opt').isLand).toBeNull()

  const history = await context.newPage()
  await history.goto('/my-analyses')
  await expect(history.getByText('Confirmed lands', { exact: true })).toBeVisible()
  await expect(history.getByText('Unavailable', { exact: true }).first()).toBeVisible()
  await history.close()

  available = true
  await verdict.getByRole('button', { name: 'Retry analysis' }).click()
  await expect(verdict).toContainText('Health Score 0%')
  await expect(page.getByText('Try again to resolve: Opt.', { exact: true })).toHaveCount(0)
})
