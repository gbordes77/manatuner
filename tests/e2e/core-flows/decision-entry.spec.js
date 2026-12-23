import { test, expect } from '../../fixtures/audit-browser.js'

for (const [width, mode, count] of [[390, 'dark', 2], [1440, 'light', 1]]) {
  test(`Decision entry · ${width}px · ${mode} · ${count} marked commanders`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.addInitScript(theme => {
      localStorage.setItem('manatuner-theme', theme)
      Object.defineProperty(navigator, 'clipboard', { value: undefined })
    }, mode)
    await page.goto('/')
    await expect(page.getByRole('button', { name: /paste a deck/i })).toBeInViewport()
    await page.getByText('Try Commander · Atraxa').click()
    const editor = page.getByPlaceholder(/paste your decklist/i)
    const name = page.getByLabel('Deck Name (optional)')
    const banner = page.getByTestId('commander-preset-banner')
    // Card requests are blocked here: editing must cancel the example that is loading.
    await expect(editor).toHaveValue(/Atraxa/)
    await expect(banner).toBeVisible()
    await name.fill('User title')
    // Deliberately nonlegal zone fixture. No external card requests necessary.
    await editor.fill(count === 2 ? '98 Plains\n1 Forest *CMDR*\n1 Mountain *CMDR*' : '99 Plains\n1 Forest *CMDR*')
    await expect(banner).toHaveCount(0)
    await expect(name).toHaveValue('User title')
    await page.getByRole('button', { name: 'Analyze Manabase' }).click()
    await expect(banner).toContainText(count === 2 ? '98 library cards · 2 commanders' : '99 library cards · 1 commander')
    await expect(banner).not.toContainText('Atraxa')
    await page.getByRole('button', { name: 'Share', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Share link' })).toHaveValue(/#d=.*name=User\+title/)
  })
}
