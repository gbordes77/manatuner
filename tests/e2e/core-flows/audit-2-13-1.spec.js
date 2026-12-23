import { test, expect } from '@playwright/test'

const dimir = `8 Swamp
10 Island
4 Gloomlake Verge
3 Restless Reef
4 Spyglass Siren
4 Deep-Cavern Bat
4 Faerie Mastermind
4 Enduring Curiosity
4 Preacher of the Schism
4 Go for the Throat
4 Cut Down
4 Phantom Interference
3 Tishana's Tidebinder`

test('Compare brings its result on screen, with the real cost of a Spree spell', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 820 })
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill(dimir)
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  const row = page
    .getByTestId('spell-odds')
    .getByRole('listitem')
    .filter({ hasText: 'Phantom Interference' })
  await expect(row).toContainText('T2', { timeout: 45000 })
  await expect(row).toContainText('Cheapest mode')
  await page.getByRole('button', { name: 'Compare a change', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Compare a change' })
  await dialog
    .getByRole('textbox', { name: /edit your variant/ })
    .fill(dimir.replace('10 Island', '11 Island').replace('4 Cut Down', '3 Cut Down'))
  await dialog.getByRole('button', { name: 'Analyze variant' }).click()
  await expect(dialog.getByTestId('compare-result')).toBeFocused({ timeout: 45000 })
  await expect(dialog.getByRole('button', { name: 'Copy result' })).toBeInViewport({ ratio: 1 })
})

test.describe('a French browser', () => {
  test.use({ locale: 'fr-FR' })
  test('is offered French until its reader chooses', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto('/')
    const link = page.getByRole('link', { name: 'Lire en français' })
    await expect(link).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    await link.click()
    await expect(page).toHaveURL(/\/fr$/)
    await page.getByRole('link', { name: /Switch to English/ }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(link).toHaveCount(0)
  })
})

test('an English browser keeps the EN/FR switch', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('language-switch')).toHaveText(/EN\s*FR/)
  await expect(page.getByText('Lire en français')).toHaveCount(0)
})
