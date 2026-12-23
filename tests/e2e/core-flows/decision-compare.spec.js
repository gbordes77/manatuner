import { test, expect } from '../../fixtures/audit-browser.js'
import { readFile } from 'node:fs/promises'

test('Compare opens on the estimate, exports it, reopens a 2.9.1 file and invalidates edits', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/analyzer')
  await page
    .getByPlaceholder(/paste your decklist/i)
    .fill('4 Blood Crypt\n16 Mountain\n40 Lightning Bolt')
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  await page.getByRole('button', { name: 'Compare a change' }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare a change' })
  await expect(dialog).toContainText('1/1 estimated · 0/1 exact')
  const editor = dialog.getByRole('textbox', { name: /edit your variant/ })
  await editor.fill('4 Blood Crypt\n15 Mountain\n41 Lightning Bolt')
  await dialog.getByRole('button', { name: 'Analyze variant' }).click()
  await expect(dialog.getByRole('button', { name: 'Estimated 1/1' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(dialog.getByRole('button', { name: 'Save PNG' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Exact 0/1' }).click()
  await expect(dialog.getByRole('button', { name: 'Save PNG' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Estimated 1/1' }).click()
  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Private JSON/ }).click()
  const file = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(file.model).toBe('joint-lands-v1')
  const odds = (lands) =>
    100 *
    (1 -
      Array.from({ length: 7 }, (_, i) => (60 - lands - i) / (60 - i)).reduce((a, b) => a * b, 1))
  expect(file.rows[0].delta).toBeCloseTo(odds(19) - odds(20), 9)
  await expect(dialog).toContainText(odds(20).toFixed(1) + '% → ' + odds(19).toFixed(1) + '%')
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await dialog.getByText('Restore a Compare recipe').click()
  await dialog.getByLabel('Import Compare JSON').setInputFiles({
    name: 'compare-2.9.1.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        ...file,
        model: 'pool-v1',
        parameters: {
          ...file.parameters,
          event: 'assignable-source-pool',
          budget: { maxTurn: 8, maxCards: 250, maxPipTypes: 2 },
        },
        rows: [{ delta: 123 }],
      })
    ),
  })
  await expect(dialog).toContainText('This file used the older estimate (pool-v1).')
  await expect(dialog).toContainText(odds(20).toFixed(1) + '% → ' + odds(19).toFixed(1) + '%')
  await editor.fill('60 Mountain')
  await expect(dialog.getByRole('button', { name: /Private JSON/ })).toHaveCount(0)
})
