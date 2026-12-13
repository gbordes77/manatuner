import { test, expect } from '../../fixtures/audit-browser.js'
import { readFile } from 'node:fs/promises'

const upload = (data) => ({
  name: 'replay.json',
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(data)),
})
async function download(page, button) {
  const event = page.waitForEvent('download')
  await button.click()
  return JSON.parse(await readFile(await (await event).path(), 'utf8'))
}
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill('20 Mountain\n40 Lightning Bolt')
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
})
test('Tempo replays on draw, cancels after edits and preserves the model', async ({ page }) => {
  await page.getByRole('button', { name: 'Compare a change' }).click()
  const d = page.getByRole('dialog', { name: 'Compare a change' })
  const edit = d.getByRole('textbox', { name: /edit your variant/ })
  await edit.fill('16 Mountain\n4 Restless Vents\n40 Lightning Bolt')
  const analyze = d.getByRole('button', { name: 'Analyze variant' })
  await analyze.click()
  const tempo = d.getByRole('button', { name: /Tempo · simulation/ })
  await tempo.click()
  await d.getByLabel('Tempo samples').selectOption('10000')
  await d.getByLabel('Tempo draw rule').selectOption('DRAW')
  await d.getByLabel('Seed', { exact: true }).fill('0')
  await d.getByRole('button', { name: 'Run seed' }).click()
  await expect(d.getByText(/95% sampling bound/)).toBeVisible()
  expect(await d.evaluate((x) => x.scrollWidth <= x.clientWidth + 1)).toBe(true)
  const save = d.getByRole('button', { name: /Private JSON/ })
  const file = await download(page, save)
  expect(file.rows[0].delta).toBeLessThan(-file.rows[0].margin)
  expect(file.parameters).toMatchObject({ seed: 0, samples: 10000, playDraw: 'DRAW' })
  await d.getByLabel('Tempo samples').selectOption('2000')
  await edit.fill('21 Mountain\n39 Lightning Bolt')
  await expect(save).toHaveCount(0)
  await analyze.click()
  await expect(tempo).toHaveAttribute('aria-pressed', 'true')
  await d.getByText('Restore a Compare recipe').click()
  await d
    .getByLabel('Import Compare JSON')
    .setInputFiles(upload({ ...file, rows: [{ delta: 123 }] }))
  await expect(d.getByText(/Imported scores ignored|Card metadata or order changed/)).toBeVisible()
  expect((await download(page, save)).rows).toEqual(file.rows)
})
test('Mulligan restore ignores old scores and rejects metadata or budget tampering', async ({
  page,
}) => {
  await page.getByTestId('tab-mulligan').click()
  await page.getByText('Replay & export').click()
  const save = page.getByRole('button', { name: /Export mulligan JSON/ })
  const file = await download(page, save)
  const restore = page.getByLabel('Import mulligan JSON')
  await restore.setInputFiles(upload({ ...file, input: { ...file.input, iterations: 99999999 } }))
  await expect(page.getByText(/Invalid mulligan recipe/)).toBeVisible()
  await restore.setInputFiles(upload({ ...file, input: { ...file.input, cards: [] } }))
  await expect(page.getByText(/Cards, order, zones or metadata differ/)).toBeVisible()
  await restore.setInputFiles(
    upload({ ...file, input: { ...file.input, seed: 0, multiplayer: true }, result: {} })
  )
  await expect(page.getByText(/Seed 0 · .*Multiplayer/)).toBeVisible()
  expect((await download(page, save)).input.multiplayer).toBe(true)
  await restore.setInputFiles(upload({ ...file, result: {} }))
  await expect(page.getByText(/Local replay complete/)).toBeVisible()
  expect(await download(page, save)).toEqual(file)
})
