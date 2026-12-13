import { test, expect } from '../../fixtures/audit-browser.js'
import { readFile } from 'node:fs/promises'

test('Explicit source estimate, export and immediate invalidation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/analyzer')
  await page
    .getByPlaceholder(/paste your decklist/i)
    .fill('4 Blood Crypt\n16 Mountain\n40 Lightning Bolt')
  await page.getByRole('button', { name: 'Analyze Manabase' }).click()
  await page.getByRole('button', { name: 'Compare a change' }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare a change' })
  await expect(dialog).toContainText('0/1 exact · 1/1 estimated')
  const editor = dialog.getByRole('textbox', { name: /edit your variant/ })
  await editor.fill('4 Blood Crypt\n15 Mountain\n41 Lightning Bolt')
  await dialog.getByRole('button', { name: 'Analyze variant' }).click()
  await expect(dialog.getByRole('button', { name: 'Exact 0/1' })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(dialog.getByRole('button', { name: 'Save PNG' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Estimated 1/1' }).click()
  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: /Private JSON/ }).click()
  const file = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  expect(file.model).toBe('pool-v1')
  const odds = (lands) =>
    100 *
    (1 -
      Array.from({ length: 7 }, (_, i) => (60 - lands - i) / (60 - i)).reduce((a, b) => a * b, 1))
  expect(file.rows[0].delta).toBeCloseTo(odds(19) - odds(20), 9)
  await expect(dialog).toContainText(odds(20).toFixed(1) + '% → ' + odds(19).toFixed(1) + '%')
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await editor.fill('60 Mountain')
  await expect(dialog.getByRole('button', { name: /Private JSON/ })).toHaveCount(0)
})
