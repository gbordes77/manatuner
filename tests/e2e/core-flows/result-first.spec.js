import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

/** The answer is on the first screen, and an example opens it in one click. */
for (const [width, height] of [
  [390, 844],
  [1280, 800],
]) {
  test(`first visit at ${width}px: one click from home to a readable result`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.getByRole('button', { name: /Try an example deck/ }).click()
    const spells = page.getByTestId('spell-odds').getByRole('listitem')
    await expect(spells).toHaveCount(5, { timeout: 45000 })
    // Neither a tour nor a scroll stands between the visitor and three spells.
    await expect(page.getByRole('button', { name: 'Skip tour' })).toHaveCount(0)
    for (const index of [0, 1, 2]) await expect(spells.nth(index)).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#health-score-label')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  })
}

test('spells are listed by cost to the score, and all of them can be shown', async ({ page }) => {
  await page.goto('/analyzer?sample=midrange')
  const odds = page.getByTestId('spell-odds')
  await expect(odds.getByRole('listitem')).toHaveCount(5, { timeout: 45000 })
  await expect(odds.getByRole('listitem').first()).toContainText('Brightglass Gearhulk')
  await odds.getByRole('button', { name: 'Show all 14 spells' }).click()
  await expect(odds.getByRole('listitem')).toHaveCount(14)
  await odds.getByRole('button', { name: /Castability/ }).click()
  await expect(page.getByTestId('tab-castability')).toBeFocused()
})

test('the tour starts only on request', async ({ page }) => {
  await page.goto('/analyzer')
  await expect(page.getByRole('button', { name: 'Show me how' })).toBeVisible()
  await page.waitForTimeout(1000) // the former tour opened by itself after 500 ms
  await expect(page.getByRole('button', { name: 'Skip tour' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Show me how' }).click()
  await page.getByRole('button', { name: 'Skip tour' }).click()
  await expect(page.getByRole('button', { name: 'Skip tour' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Try Example' })).toBeEnabled()
})

for (const theme of ['light', 'dark']) {
  test(`every result tab passes the automatic WCAG AA checks, ${theme}`, async ({ page }) => {
    test.setTimeout(90000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript((mode) => localStorage.setItem('manatuner-theme', mode), theme)
    await page.goto('/analyzer?sample=midrange')
    await expect(page.getByTestId('spell-odds')).toBeVisible({ timeout: 45000 })
    const found = []
    for (const tab of ['castability', 'analysis', 'mulligan', 'manabase', 'blueprint']) {
      await page.getByTestId(`tab-${tab}`).click()
      if (tab === 'mulligan')
        await expect(page.getByTestId('opening-hands')).toBeVisible({ timeout: 30000 })
      await page.waitForTimeout(700)
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      found.push(...violations.map(({ id, nodes }) => `${tab}: ${id} ${nodes[0].html}`))
    }
    expect(found).toEqual([])
  })
}
