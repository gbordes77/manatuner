import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('the six HTML snapshots preserve the exact visible scenario without JavaScript', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await context.newPage()
  for (const [en, fr, choices, count] of [
    ['/land-calculator', '/fr/calculateur-terrains', ['60', '3', 'PLAY'], '23'],
    ['/mana-sources', '/fr/sources-de-mana', ['60', '2', '2', 'PLAY'], '20'],
    ['/commander-lands', '/fr/terrains-commander', ['99', '4', 'DRAW'], '36'],
  ]) {
    for (const path of [en, fr]) {
      await page.goto(path)
      const calc = page.locator('.mt-calc')
      await expect(calc.locator('select')).toHaveCount(choices.length)
      for (const [index, value] of choices.entries())
        await expect(calc.locator('select').nth(index)).toHaveValue(value)
      await expect(calc.locator('input')).toHaveValue(count)
      await expect(calc.locator('table tbody tr')).toHaveCount(3)
      await expect(calc.locator('.mt-row')).toHaveCount(2)
      await expect(page.locator('head link[hreflang]')).toHaveCount(3)
    }
  }
  await context.close()
})

for (const [theme, width, path] of [
  ['light', 1366, '/mana-sources'],
  ['dark', 360, '/fr/terrains-commander'],
]) {
  test(`accessible draw calculator, ${theme} ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.addInitScript((mode) => localStorage.setItem('manatuner-theme', mode), theme)
    await page.goto(path)
    await expect(page.locator('.mt-fields input')).toBeEnabled()
    await expect(page.locator('.mt-calc h1')).toHaveCSS('background-image', 'none')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const result = await new AxeBuilder({ page }).include('.mt-calc').analyze()
    expect(result.violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([])
    await page.locator('.mt-fields input').fill('')
    await expect(page.locator('#count-error')).toBeVisible()
    await expect(page.locator('.mt-row')).toHaveCount(0)
    await page.locator('.mt-fields input').fill('0')
    await expect(page.locator('.mt-row strong').first()).toHaveText(/^0[,.]0/)
    await page.locator('tbody a').first().press('Enter')
    await expect(page.locator('.mt-work')).toBeFocused()
    await expect(page.locator('.mt-row')).toHaveCount(2)
  })
}

test('a numeric scenario round-trips across languages without sending or copying any deck data', async ({
  page,
}) => {
  const lookups = []
  page.on('request', (req) => {
    if (/scryfall.com\/cards|sentry\.io|\/api\//.test(req.url())) lookups.push(req.url())
  })
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined })
  )
  await page.goto('/fr/terrains-commander?campaign=ignored#odds=99.39.6.1.0')
  await expect(page.locator('.mt-fields input')).toBeEnabled()
  await page.locator('.mt-fields select').first().selectOption('98')
  await page.getByRole('button', { name: 'Copier le lien du calcul' }).click()
  const shared = await page.locator('.mt-url input').inputValue()
  expect(shared).toBe(new URL(page.url()).origin + '/fr/terrains-commander#odds=98.39.6.1.0')
  await page.goto(shared)
  await expect(page.locator('.mt-fields input')).toBeEnabled()
  await page.locator('.mt-kicker a').click()
  await expect(page.locator('.mt-fields input')).toHaveValue('39')
  await expect(page.locator('.mt-results h2')).toContainText('6 lands in 12 cards')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US')
  expect(lookups).toEqual([])
  await page.locator('.mt-links a[href="/analyzer"]').click()
  await expect(page.getByPlaceholder(/paste your decklist/i)).toBeEnabled()
  // The analyzer has its own French address since the site became bilingual.
  await expect(page.locator('head link[hreflang]')).toHaveCount(3)
})

test('home links open the requested reading track and French calculator', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /paste a deck/i })).toBeEnabled()
  await page.locator('a[href="/library#track-commander"]').click()
  await expect(page.locator('#track-commander')).toBeInViewport()
  await page.locator('footer a[href="/fr/calculateur-terrains"]').click()
  await expect(page.locator('.mt-calc h1')).toBeInViewport()
  await expect(page.locator('.mt-calc h1')).toBeFocused()
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
})
