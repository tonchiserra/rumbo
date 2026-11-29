import { expect, test } from '@playwright/test'

// The invitation page and the return path through sign-up, without changing any data. The full
// claim (julian-rios with new@test.local) is in e2e/onboarding.spec.ts, serial with registration.

test('an invitation link that does not work explains it', async ({ page }) => {
  // Malformed: it never reaches the database.
  await page.goto('/reclamar/abc')
  await expect(page.getByRole('heading', { level: 1, name: 'Esta invitación no sirve' })).toBeVisible()

  // Well formed but unknown (or used, or expired).
  await page.goto(`/reclamar/${'A'.repeat(43)}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Esta invitación no sirve' })).toBeVisible()
  await expect(page.getByText('El enlace no es válido, ya se usó o venció')).toBeVisible()
})

test('the return path survives the way from /ingresar to /crear-cuenta and back', async ({ page }) => {
  const returnTo = encodeURIComponent('/reclamar/abc')

  await page.goto(`/ingresar?volver=${returnTo}`)
  await page.getByRole('link', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL(`/crear-cuenta?volver=${returnTo}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Crear cuenta' })).toBeVisible()

  await page.getByRole('link', { name: 'Ingresar', exact: true }).click()
  await expect(page).toHaveURL(`/ingresar?volver=${returnTo}`)
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible()
})

test('/crear-cuenta ignores an external return path', async ({ page }) => {
  await page.goto(`/crear-cuenta?volver=${encodeURIComponent('https://evil.example/reclamar/abc')}`)
  await expect(page.getByRole('link', { name: 'Ingresar', exact: true })).toHaveAttribute('href', '/ingresar')
})
