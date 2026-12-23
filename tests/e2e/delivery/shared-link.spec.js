import { expect, test } from '@playwright/test'
import samples from '../../fixtures/scryfall-sample-audit.json' with { type: 'json' }

const deck = ['4 Llanowar Elves', '4 Icetill Explorer', '28 Mossborn Hydra', '24 Forest'].join('\n')
const link = `/analyzer#d=${Buffer.from(deck).toString('base64url')}&name=From%20a%20friend`

test('a shared link opens on its result, without a click', async ({ page }) => {
  await page.route('https://api.scryfall.com/**', (route) =>
    route.fulfill({ json: { object: 'list', data: samples } })
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(link)
  await expect(page.getByTestId('quick-verdict')).toContainText('Health Score', { timeout: 15_000 })
  await expect(page.getByText('From a friend').first()).toBeVisible()
  // The deck leaves the address bar, and so the browser history.
  expect(new URL(page.url()).hash).toBe('')
})

test('a link pasted in a tab already on the analyzer opens too', async ({ page }) => {
  await page.route('https://api.scryfall.com/**', (route) =>
    route.fulfill({ json: { object: 'list', data: samples } })
  )
  await page.goto('/analyzer')
  await expect(page.locator('#deck-editor textarea').first()).toBeEnabled()
  await page.goto(link)
  await expect(page.getByTestId('quick-verdict')).toContainText('Health Score', { timeout: 15_000 })
  // Someone else's deck is shown, not saved.
  expect(await page.evaluate(() => localStorage.getItem('manatuner_analyses'))).toBeNull()
})

test('a card service outage is named, and the list stays', async ({ page }) => {
  let requests = 0
  await page.route('https://api.scryfall.com/**', (route) => {
    requests++
    return route.fulfill({ status: 503, body: '' })
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(link)
  await expect(page.getByText(/card service, is not answering/).first()).toBeVisible({
    timeout: 10_000,
  })
  await page.getByRole('button', { name: 'Edit Deck' }).click()
  await expect(page.locator('#deck-editor textarea').first()).toHaveValue(deck)
  expect(requests).toBeLessThanOrEqual(3)
})

for (const path of ['/library', '/fr/guide', '/land-calculator']) {
  test(`${path} never gives way to a loading screen`, async ({ page }) => {
    await page.addInitScript(() => {
      window.__shortest = Infinity
      const watch = () => {
        const main = document.querySelector('main')
        if (main) window.__shortest = Math.min(window.__shortest, main.innerText.length)
        requestAnimationFrame(watch)
      }
      addEventListener('DOMContentLoaded', watch)
    })
    await page.route(/\/assets\/.*\.js$/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 150))
      await route.continue()
    })
    await page.goto(path)
    await expect(page.locator('header button').last()).toBeEnabled()
    await page.waitForTimeout(500)
    expect(await page.evaluate(() => window.__shortest)).toBeGreaterThan(500)
  })
}

test('the page does not move when the app takes over', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    window.__shift = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__shift += entry.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/land-calculator')
  await expect(page.getByRole('region', { name: 'Feedback banner' })).toBeVisible()
  await expect(page.getByLabel('Target turn')).toBeEnabled()
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => window.__shift)).toBeLessThan(0.02)
})
