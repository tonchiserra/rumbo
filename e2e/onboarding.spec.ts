import { expect, test } from '@playwright/test'
import { createInvitation, resetTestUser } from './support/fixtures'
import { signIn, TEST_USER_EMAILS, testUserPassword } from './support/session'

// new@test.local (seed, no driver) goes through both ways in (spec 9.4 A and B).
// Serial: both steps use the same user, and each one starts by resetting it. The claim also stays
// here (not in its own file) because julian-rios and new@test.local must not be shared with a
// test running in parallel: a new invitation invalidates the previous one.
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

test('an invited driver signs in from the invitation, claims the profile and lands on the dashboard (spec 9.4 A)', async ({
  page,
}) => {
  resetTestUser('new@test.local')
  const token = createInvitation('julian-rios')
  const claimPath = `/reclamar/${token}`
  const returnTo = encodeURIComponent(claimPath)

  await page.goto(claimPath)
  await expect(page.getByRole('heading', { level: 1, name: '¿Sos Julián Ríos?' })).toBeVisible()
  // A new account would come back here too: the return path goes on to /crear-cuenta.
  await expect(page.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', `/crear-cuenta?volver=${returnTo}`)
  await page.getByRole('link', { name: 'Ingresar', exact: true }).click()
  await expect(page).toHaveURL(`/ingresar?volver=${returnTo}`)

  await page.getByLabel('Email').fill(TEST_USER_EMAILS.new)
  await page.getByLabel('Contraseña', { exact: true }).fill(testUserPassword())
  await page.getByRole('button', { name: 'Ingresar' }).click()
  await expect(page).toHaveURL(claimPath)

  await page.getByRole('button', { name: 'Sí, soy yo: tomar mi perfil' }).click()
  await expect(page.getByText('Para tomar tu perfil tenés que aceptar que se publiquen tus datos.')).toBeVisible()

  await page.getByRole('checkbox', { name: /^Acepto que mi nombre/ }).check()
  await page.getByRole('button', { name: 'Sí, soy yo: tomar mi perfil' }).click()
  await expect(page).toHaveURL(/\/panel$/)
  await expect(page.getByRole('group', { name: 'Estoy disponible' })).toBeVisible()

  await page.goto('/totoras/conductores')
  await expect(page.getByRole('link', { name: /Julián Ríos/ })).toBeVisible()

  // The link works only once.
  await page.goto(claimPath)
  await expect(page.getByRole('heading', { level: 1, name: 'Esta invitación no sirve' })).toBeVisible()
})
