import { readFile } from 'node:fs/promises'
import { test, expect } from '../../fixtures/audit-browser.js'
import cards from '../../fixtures/scryfall-persona-edh.json' with { type: 'json' }

test('optional Commander identity, ramp details and reproducible worker result', async ({
  page,
}, testInfo) => {
  test.setTimeout(80000)
  await page.route('https://api.scryfall.com/**', async (route) => {
    const names =
      route
        .request()
        .postDataJSON()
        ?.identifiers?.map((item) => item.name) ?? []
    if (!names.length) return route.fallback()
    await route.fulfill({ json: { data: cards.filter((c) => names.includes(c.name)) } })
  })
  await page.goto('/analyzer')
  await page
    .getByPlaceholder(/paste your decklist/i)
    .fill(
      "1 Atraxa, Praetors' Voice *CMDR*\n1 Sol Ring\n1 Arcane Signet\n1 Chromatic Lantern\n1 Cultivate\n35 Forest\n60 Counterspell"
    )
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible({ timeout: 20000 })
  await page.getByTestId('tab-castability').click()
  await expect(page.getByText(/Commander color identity · Not checked/)).toBeVisible()
  await page.getByRole('button', { name: 'Check color identity' }).click()
  await expect(page.getByText(/Commander color identity · Compatible · WUBG/)).toBeVisible()
  await page.getByText('Which sources count?').click()
  await expect(page.getByText(/Universal land fixing is omitted/)).toBeVisible()
  await expect(page.getByText(/Commander-dependent fixing/)).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('ramp.png') })
  await page.getByTestId('tab-mulligan').click()
  await page.getByText('Replay & export').click()
  const save = page.getByRole('button', { name: /Export mulligan JSON/ })
  const download = async () => {
    await expect(save).toBeVisible({ timeout: 30000 })
    const [file] = await Promise.all([page.waitForEvent('download'), save.click()])
    return JSON.parse(await readFile(await file.path(), 'utf8'))
  }
  await expect(save).toBeVisible({ timeout: 30000 })
  await page.getByLabel('Replay seed').fill('0')
  await page.getByRole('button', { name: 'Run seed' }).click()
  const first = await download()
  expect(first.input.seed).toBe(0)
  expect(first.result.iterations).toBe(10000)
  expect(first.result.keepThresholds).toBeNull()
  expect(JSON.stringify(first.result)).not.toMatch(/keepSeven|"recommendation"|policyValues/)
  await page.getByRole('button', { name: 'Re-run Analysis' }).click()
  expect(await download()).toEqual(first)
  await page.screenshot({ path: testInfo.outputPath('seed.png') })
  await page.getByTestId('tab-castability').click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: /Use pod rules/ }).click()
  await page.getByTestId('tab-mulligan').click()
  await expect(page.getByText(/Seed .* · Multiplayer/).first()).toBeVisible()
  if (!(await save.isVisible())) await page.getByText('Replay & export').click()
  await expect(page.getByText(/Replay summary .*free redraw/)).toBeVisible({ timeout: 30000 })
})
