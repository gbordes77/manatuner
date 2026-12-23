import { test, expect } from '../../fixtures/audit-browser.js'
import { readFile } from 'node:fs/promises'

test('Castability exports the effective board and restores controls without trusting imported values', async ({
  page,
}) => {
  await page.goto('/analyzer')
  await page
    .getByPlaceholder(/paste your decklist/i)
    .fill('24 Mountain\n36 Lightning Bolt\nSideboard\n2 Counterspell')
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  const scope = page.getByTestId('sideboard-scope')
  await scope.getByRole('button', { name: 'Post-board', exact: true }).click()
  await page.getByText('Post-Board Analysis', { exact: true }).click()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Increase sideboard Counterspell' }).click()
    await page.getByRole('button', { name: 'Increase maindeck Lightning Bolt' }).click()
  }
  await page.getByRole('button', { name: 'Apply Swaps' }).click()
  await page.getByText(/Save or restore Castability/).click()
  async function download() {
    const waiting = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download recipe' }).click()
    return JSON.parse(await readFile(await (await waiting).path(), 'utf8'))
  }
  const data = await download()
  expect(data.librarySize).toBe(60)
  expect(data.coverage).toEqual({ calculated: 2, total: 2 })
  expect(data.swaps).toEqual([{ cardIn: 'Counterspell', cardOut: 'Lightning Bolt', quantity: 2 }])
  expect(data.effectiveCards.find((c) => c.name === 'Lightning Bolt').quantity).toBe(34)
  expect(data.originalCards.find((c) => c.name === 'Lightning Bolt').quantity).toBe(36)
  expect(data.results.find((c) => c.name === 'Counterspell').probability).toBe(0)
  await scope.getByRole('button', { name: 'Main only' }).click()
  await page.getByLabel('Restore recipe').setInputFiles({
    name: 'recipe.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...data, results: [{ probability: 42 }] })),
  })
  await expect(page.getByText(/Settings and applied swaps loaded/)).toBeVisible()
  await expect(page.getByText(/Post-board castability — 2 card/)).toBeVisible()
  expect((await download()).results).toEqual(data.results)
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Exact goldfish potential' }).click()
  await expect(page.getByText(/^Potential castability: \d+%$/)).toHaveCount(2)
  const exact = await download()
  expect(exact.modelVersion).toBe('goldfish-v1')
  expect(exact.effectiveContext.removalRate).toBe(0)
  expect(exact.results.every((row) => row.status === 'exact')).toBe(true)
  const red = exact.results.find((row) => row.name === 'Lightning Bolt')
  const noLand = Array.from({ length: 7 }, (_, i) => (36 - i) / (60 - i)).reduce(
    (product, p) => product * p,
    1
  )
  expect(red.probability).toBeCloseTo(1 - noLand, 12)
  await expect(
    page.getByText('Potential castability: ' + Math.round(red.probability * 100) + '%')
  ).toBeVisible()
})
