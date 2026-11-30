import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { signIn } from './support/session'

const PATHS = [
  '/totoras',
  '/totoras/guardias',
  '/totoras/conductores',
  '/totoras/conductores/ana-perez',
  '/totoras/viajes',
  '/totoras/colectivos',
  '/totoras/tarifas',
  '/totoras/ajustes',
  '/totoras/conductores/no-existe',
  '/ingresar',
  '/ingresar?error=enlace',
  '/crear-cuenta',
  '/recuperar',
]

async function expectNoViolations(page: Page) {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Wait for the dynamic holes (duty shift, available drivers, rides) to finish arriving: no
  // skeleton left. Not 'networkidle': it hung on the not-found page in CI with no pending request.
  await expect(page.locator('[data-skeleton]')).toHaveCount(0, { timeout: 15_000 })

  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([])
}

for (const path of PATHS) {
  test(`${path} has no detectable accessibility issues (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(path)
    await expectNoViolations(page)
  })
}

test('/nueva-contrasena (signed in) has no detectable accessibility issues (WCAG 2.2 AA)', async ({ page }) => {
  await signIn(page, 'new')
  await page.goto('/nueva-contrasena')
  await expect(page.getByLabel('Contraseña nueva', { exact: true })).toBeVisible()
  await expectNoViolations(page)
})

// Validation fails before Auth is called: no account is created.
test('the sign-up errors have no detectable accessibility issues (WCAG 2.2 AA)', async ({ page }) => {
  await page.goto('/crear-cuenta')
  await page.getByLabel('Email').fill('nobody@test.local')
  await page.getByLabel('Contraseña', { exact: true }).fill('remis2026ok')
  await page.getByLabel('Repetí la contraseña').fill('remis2026OK')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()
  await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible()
  await expectNoViolations(page)
})
