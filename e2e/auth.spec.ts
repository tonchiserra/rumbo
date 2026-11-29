import { expect, test, type Page } from '@playwright/test'
import { signIn, TEST_USER_EMAILS, testUserPassword } from './support/session'

// Email + password sign-in (spec 9.1) against the development project. The seeded test users
// (supabase/seed.sql) already exist: these tests never create an account, because every real
// sign-up sends an email through Supabase's rate-limited default SMTP.
// /admin is not built yet: the redirects to it are checked by URL only.

async function submitSignIn(page: Page, email: string, password: string) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}

test('a driver signs in with email and password and lands on the dashboard (spec 6)', async ({ page, context }) => {
  await page.goto('/ingresar')
  await submitSignIn(page, TEST_USER_EMAILS.ana, testUserPassword())
  await expect(page).toHaveURL(/\/panel$/)

  // The session lives in httpOnly cookies only (spec 5).
  const session = (await context.cookies()).filter((cookie) => cookie.name.includes('-auth-token'))
  expect(session.length).toBeGreaterThan(0)
  expect(session.every((cookie) => cookie.httpOnly && cookie.sameSite === 'Lax')).toBe(true)
})

test('the admin signs in and lands on /admin/conductores (spec 6)', async ({ page }) => {
  await page.goto('/ingresar')
  await submitSignIn(page, TEST_USER_EMAILS.admin, testUserPassword())
  await expect(page).toHaveURL(/\/admin\/conductores$/)
})

test('signing in goes back to a safe ?volver=', async ({ page }) => {
  await page.goto('/ingresar?volver=%2Fpanel%2Fviajes')
  await submitSignIn(page, TEST_USER_EMAILS.ana, testUserPassword())
  await expect(page).toHaveURL(/\/panel\/viajes$/)
})

test('a wrong password shows the error without saying whether the email exists', async ({ page }) => {
  await page.goto('/ingresar')
  await submitSignIn(page, TEST_USER_EMAILS.ana, 'not-the-password-1')
  await expect(page.getByText('Email o contraseña incorrectos.')).toBeVisible()
  await expect(page).toHaveURL(/\/ingresar$/)
  // The form keeps the email, not the password.
  await expect(page.getByLabel('Email')).toHaveValue(TEST_USER_EMAILS.ana)
  await expect(page.getByLabel('Contraseña', { exact: true })).toHaveValue('')

  await submitSignIn(page, 'nobody@test.local', 'not-the-password-1')
  await expect(page.getByText('Email o contraseña incorrectos.')).toBeVisible()
})

test('/crear-cuenta explains a password that is too short', async ({ page }) => {
  await page.goto('/crear-cuenta')
  await page.getByLabel('Email').fill('nobody@test.local')
  await page.getByLabel('Contraseña', { exact: true }).fill('abc1')
  await page.getByLabel('Repetí la contraseña').fill('abc1')
  await page.getByRole('button', { name: 'Crear cuenta' }).click()

  const password = page.getByLabel('Contraseña', { exact: true })
  await expect(page.getByText('La contraseña tiene que tener al menos 10 caracteres.')).toBeVisible()
  await expect(password).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByText(/Te mandamos un mail/)).toHaveCount(0)
  await expect(page.getByLabel('Email')).toHaveValue('nobody@test.local')
})

test('a signed-in driver who opens /ingresar goes to the dashboard (spec 6)', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/panel$/)
})

test('a signed-in admin who opens /ingresar goes to /admin/conductores (spec 6)', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/ingresar')
  await expect(page).toHaveURL(/\/admin\/conductores$/)
})

test('an email link that does not work comes back to /ingresar with the explanation and the return path', async ({ page }) => {
  await page.goto('/auth/confirmar?token_hash=not-a-real-token&type=email&next=%2Fregistro')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fregistro&error=enlace$/)
  await expect(page.getByText(/^No pudimos usar ese enlace/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ingresar' })).toBeVisible()
})

test('/nueva-contrasena without a session asks to sign in first', async ({ page }) => {
  await page.goto('/nueva-contrasena')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fnueva-contrasena$/)
})

test('/ingresar links to creating an account and recovering the password', async ({ page }) => {
  await page.goto('/ingresar')
  await page.getByRole('link', { name: 'Olvidé mi contraseña' }).click()
  await expect(page).toHaveURL(/\/recuperar$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Olvidé mi contraseña' })).toBeVisible()

  await page.goto('/ingresar')
  await page.getByRole('link', { name: 'Crear cuenta' }).click()
  await expect(page).toHaveURL(/\/crear-cuenta$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Crear cuenta' })).toBeVisible()
})

test('the public site never sets cookies', async ({ page, context }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await context.cookies()).toEqual([])
})

test('the dashboard asks to sign in and remembers where to go back', async ({ page }) => {
  await page.goto('/panel')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpanel$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar' })).toBeVisible()
})

test('signing out goes back to the public site', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/panel')
  await page.getByRole('button', { name: 'Salir' }).click()
  await expect(page).toHaveURL(/\/totoras$/)
  await page.goto('/panel')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpanel$/)
})
