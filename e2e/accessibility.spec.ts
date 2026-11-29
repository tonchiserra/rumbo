import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const PATHS = [
  '/totoras',
  '/totoras/guardias',
  '/totoras/conductores',
  '/totoras/conductores/ana-perez',
  '/totoras/viajes',
  '/totoras/tarifas',
  '/totoras/conductores/no-existe',
]

for (const path of PATHS) {
  test(`${path} has no detectable accessibility issues (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Wait for the dynamic holes (duty shift, available drivers, rides) to finish arriving: no
    // skeleton left. Not 'networkidle': it hung on the not-found page in CI with no pending request.
    await expect(page.locator('[data-skeleton]')).toHaveCount(0, { timeout: 15_000 })

    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([])
  })
}
