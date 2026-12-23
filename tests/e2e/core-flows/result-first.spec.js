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
    await expect(spells).toHaveCount(14, { timeout: 45000 })
    // Neither a tour nor a scroll stands between the visitor and three spells.
    await expect(page.getByRole('button', { name: 'Skip tour' })).toHaveCount(0)
    for (const index of [0, 1, 2]) await expect(spells.nth(index)).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#health-score-label')).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  })
}

test('Commander on a phone: zones in the verdict, first spell still on the first screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/analyzer?sample=edh')
  const spells = page.getByTestId('spell-odds').getByRole('listitem')
  await expect(spells.first()).toContainText('Atraxa', { timeout: 45000 })
  await expect(page.getByTestId('commander-verdict')).toHaveText(
    'Commander · 99 library cards · 1 commander'
  )
  await expect(page.getByTestId('identity-conflicts')).toHaveCount(0)
  await page.evaluate(() => scrollTo(0, 0))
  await expect(spells.first()).toBeInViewport({ ratio: 1 })
  await page.getByText('Which sources count?').click()
  for (const name of ['Farseek', "Nature's Lore", 'Three Visits'])
    await expect(page.getByText(`1× ${name}`, { exact: true })).toBeVisible()
})

test('each spell appears once, with its realistic and best-case odds', async ({ page }) => {
  await page.goto('/analyzer?sample=midrange')
  const rows = page.getByTestId('spell-odds').getByRole('listitem')
  await expect(rows).toHaveCount(14, { timeout: 45000 })
  await expect(page.getByText('Brightglass Gearhulk', { exact: true })).toHaveCount(1)
  // Four copies that often miss come first.
  await expect(rows.first()).toContainText('Brightglass Gearhulk')
  const percents = await rows.evaluateAll((items) =>
    items.map((item) =>
      ['mana-estimate', 'best-case'].map((id) =>
        Number(item.querySelector(`[data-testid="${id}"]`).textContent.match(/\d+/)[0])
      )
    )
  )
  for (const [realistic, best] of percents) expect(best).toBeGreaterThanOrEqual(realistic)
  // Format, play/draw and ramp stay one click away at most.
  await page.getByRole('button', { name: 'On the draw', exact: true }).click()
  await expect(rows.first().getByTestId('mana-estimate')).not.toHaveText(
    `Realistic: ${percents[0][0]}%`
  )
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

test.describe('on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test('a tap keeps the Karsten explanation open until the next one', async ({ page }) => {
    await page.goto('/analyzer?sample=midrange')
    const help = page.getByRole('button', { name: 'What is a Karsten target?' })
    await expect(help).toBeVisible({ timeout: 45000 })
    await help.tap()
    await page.waitForTimeout(2000) // The first version closed by itself.
    await expect(page.getByRole('tooltip')).toContainText('Frank Karsten')
    await help.tap()
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  })
})
