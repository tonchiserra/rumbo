import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

test('without a session, an admin page sends the visitor to sign in', async ({ page }) => {
  await page.goto('/admin/conductores')
  await expect(page).toHaveURL(/\/ingresar\?volver=(%2F|\/)admin(%2F|\/)conductores$/)
})

test('a signed-in driver who is not an admin gets "not found"', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/admin/conductores')
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Pendientes de aprobación/ })).toHaveCount(0)
})

test('/admin opens the drivers section of the admin', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin')
  await expect(page).toHaveURL(/\/admin\/conductores$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Conductores' })).toBeVisible()
  const navigation = page.getByRole('navigation', { name: 'Administración' })
  await expect(navigation.getByRole('link', { name: /^Conductores/ })).toHaveAttribute('aria-current', 'page')
})
