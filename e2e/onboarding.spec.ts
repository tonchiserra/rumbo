import { expect, test } from '@playwright/test'
import { resetTestUser } from './support/fixtures'
import { signIn } from './support/session'

// new@test.local (seed, no driver) goes through both ways in (spec 9.4 A and B).
// Serial: both steps use the same user, and each one starts by resetting it.
// The account itself is seeded: these tests create a driver profile, never an account.
test.describe.configure({ mode: 'serial' })

test('a new user registers as a driver and stays pending', async ({ page }) => {
  resetTestUser('new@test.local')
  await signIn(page, 'new')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/registro$/)

  await page.getByLabel('Nombre y apellido', { exact: true }).fill('Nora Núñez')
  await page.getByLabel('Teléfono', { exact: true }).fill('3476 15 656875')
  await page.getByRole('checkbox', { name: 'Dentro del pueblo' }).check()
  await page.getByRole('button', { name: 'Enviar mi registro' }).click()
  await expect(page.getByText('Para registrarte tenés que aceptar que se publiquen tus datos.')).toBeVisible()
  // The form kept what was typed.
  await expect(page.getByLabel('Nombre y apellido', { exact: true })).toHaveValue('Nora Núñez')

  await page.getByRole('checkbox', { name: /^Acepto que mi nombre/ }).check()
  await page.getByRole('button', { name: 'Enviar mi registro' }).click()
  await expect(page).toHaveURL(/\/panel$/)
  await expect(page.getByText('Tu perfil está en revisión')).toBeVisible()
  await expect(page.getByText('Todavía no podés marcarte disponible')).toBeVisible()

  await page.goto('/totoras/conductores')
  await expect(page.getByText('Nora Núñez')).toHaveCount(0)
})
