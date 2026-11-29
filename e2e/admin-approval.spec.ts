import { expect, test } from '@playwright/test'
import { adminFixture } from './support/admin'
import { signIn } from './support/session'

// A fake signup only this file uses; the public tests never look for it, and it never touches the
// drivers the other specs rely on (ana-perez, julian-rios, new@test.local).
// Both tests recreate it, so they run one after the other (the project is fullyParallel).
test.describe.configure({ mode: 'serial' })

const SLUG = 'pendiente-prueba'
const NAME = 'Pendiente Prueba'

test.beforeEach(() => adminFixture('pending-driver', SLUG, NAME))
test.afterEach(() => adminFixture('remove-driver', SLUG))

test('approving a signup publishes it, and suspending it hides it again', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/conductores')

  const navigation = page.getByRole('navigation', { name: 'Administración' })
  await expect(navigation.getByRole('link', { name: /^Conductores \d+ pendientes?$/ })).toBeVisible()

  const pending = page.getByRole('region', { name: /^Pendientes de aprobación/ })
  await pending.getByRole('article', { name: NAME }).getByRole('button', { name: `Aprobar ${NAME}` }).click()
  await expect(pending.getByRole('article', { name: NAME })).toHaveCount(0)

  // invalidateVisibility: the public directory shows the driver right away.
  await page.goto('/totoras/conductores')
  await expect(page.getByRole('link', { name: new RegExp(NAME) })).toBeVisible()

  await page.goto('/admin/conductores')
  const card = page.getByRole('region', { name: /^Todos los conductores/ }).getByRole('article', { name: NAME })
  await expect(card).toContainText('Visible')
  await card.getByRole('button', { name: `Suspender ${NAME}` }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Suspender', exact: true }).click()
  await expect(card).toContainText('Suspendido')

  await page.goto('/totoras/conductores')
  await expect(page.getByText(NAME)).toHaveCount(0)
})

test('rejecting a signup deletes it after confirming', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/conductores')

  const pending = page.getByRole('region', { name: /^Pendientes de aprobación/ })
  await pending.getByRole('article', { name: NAME }).getByRole('button', { name: `Rechazar ${NAME}` }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: `¿Rechazar a ${NAME}?` })).toBeVisible()
  await sheet.getByRole('button', { name: 'Rechazar', exact: true }).click()

  await expect(page.getByRole('article', { name: NAME })).toHaveCount(0)
})
