import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { settleForContrast } from '../../fixtures/audit-browser.js'

const cards = [
  {
    name: 'Savannah Lions',
    mana_cost: '{W}',
    cmc: 1,
    type_line: 'Creature — Cat',
    layout: 'normal',
    colors: ['W'],
  },
  { name: 'Opt', mana_cost: '{U}', cmc: 1, type_line: 'Instant', layout: 'normal', colors: ['U'] },
]

async function analyze(page, deck, theme = 'light') {
  const calls = []
  await page.addInitScript((mode) => {
    localStorage.setItem('manatuner-onboarding-completed', 'true')
    localStorage.setItem('manatuner-theme', mode)
  }, theme)
  await page.route('https://api.scryfall.com/**', (route) => {
    const url = new URL(route.request().url())
    calls.push(url.pathname)
    if (url.pathname === '/cards/collection') {
      const names = route
        .request()
        .postDataJSON()
        .identifiers.map(({ name }) => name.toLowerCase())
      return route.fulfill({
        json: { data: cards.filter(({ name }) => names.includes(name.toLowerCase())) },
      })
    }
    const name = url.searchParams.get('exact') ?? url.searchParams.get('fuzzy')
    const card = cards.find((card) => card.name.toLowerCase() === name?.toLowerCase())
    return route.fulfill({ json: card ?? {}, status: card ? 200 : 404 })
  })
  await page.goto('/analyzer')
  await page.getByPlaceholder(/paste your decklist/i).fill(deck)
  await page.getByRole('button', { name: /analyze manabase/i }).click()
  await expect(page.getByTestId('analysis-results')).toBeVisible()
  return calls
}

test('reuses one Scryfall collection and mounts the exact calculation worker', async ({ page }) => {
  const workers = []
  page.on('worker', (worker) => workers.push(worker.url()))
  const calls = await analyze(page, '24 Plains\n36 savannah lions')
  await page.getByTestId('tab-castability').click()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Exact goldfish potential' }).click()
  await expect(page.getByText('Potential castability: 98%')).toBeVisible()
  expect(workers.some((url) => /physicalMana\.worker/.test(url))).toBe(true)
  expect(calls).toEqual(['/cards/collection'])
})

test('post-board disclosure supports keyboard, quantity limits, focus recovery and clearing', async ({
  page,
}) => {
  await analyze(page, '56 Plains\n4 Savannah Lions\n\nSideboard\n1 Opt')
  await page.getByTestId('tab-castability').click()
  await page.getByRole('button', { name: 'Post-board', exact: true }).click()
  const trigger = page.getByRole('button', { name: /post-board analysis/i })
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  await trigger.focus()
  await page.keyboard.press('Enter')
  const region = page.getByRole('region', { name: /post-board analysis/i })
  const opt = region.getByRole('button', { name: 'Increase sideboard Opt' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(opt).toBeFocused()
  await page.keyboard.press('Space')
  await expect(opt).toBeFocused()
  await expect(opt).toHaveAttribute('aria-disabled', 'true')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(region).toBeHidden()
  await page.keyboard.press('Space')
  await region.getByRole('button', { name: 'Increase maindeck Savannah Lions' }).press('Enter')
  await region.getByRole('button', { name: 'Apply Swaps' }).press('Enter')
  await expect(trigger).toBeFocused()
  await expect(page.getByText(/1 card\(s\) swapped in from sideboard/)).toBeVisible()
  await page.keyboard.press('Enter')
  await region.getByRole('button', { name: 'Clear' }).press('Space')
  await expect(trigger).toBeFocused()
  await expect(page.getByText(/swapped in from sideboard/)).toHaveCount(0)
})

for (const theme of ['light', 'dark']) {
  test(`Probabilities exposes chart data and passes axe in ${theme} at 390 px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await analyze(page, '56 Plains\n4 Savannah Lions\n\nSideboard\n1 Opt', theme)
    await page.getByTestId('tab-analysis').click()
    await page.getByTestId('analysis-subtab-probabilities').click()
    await expect(page.getByRole('list', { name: 'Land sources by color' })).toContainText(
      'White: 56'
    )
    await expect(page.getByRole('list', { name: 'Spell counts by mana value' })).toContainText(
      'Mana value 1: 4'
    )
    await expect(
      page.getByRole('list', { name: 'Health score and land ratio values' })
    ).toContainText('Land Ratio: 93%')
    await settleForContrast(page)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect(
      result.violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')
    ).toEqual([])
  })
}

test('mana curve shortcut focuses the existing chart and excludes the sideboard', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await analyze(page, '56 Plains\n4 Savannah Lions\n\nSideboard\n1 Opt')
  const shortcut = page.getByRole('button', { name: 'View mana curve' })
  await shortcut.press('Enter')
  const title = page.getByText('Mana Curve Analysis', { exact: true })
  await expect(title).toBeFocused()
  await expect(title).toBeInViewport()
  await expect(page.getByRole('list', { name: 'Spell counts by mana value' })).toContainText(
    'Mana value 1: 4'
  )
  await page.getByTestId('analysis-subtab-recommendations').click()
  await shortcut.click()
  await expect(title).toBeFocused()
})
