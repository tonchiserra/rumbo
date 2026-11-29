import { expect, test } from '@playwright/test'
import { adminFixture } from './support/admin'
import { signIn } from './support/session'

// A driver only this file creates and removes; it never touches the drivers the other specs rely on
// (ana-perez, julian-rios, new@test.local). Both tests clean it up, so they run one after the other
// (the project is fullyParallel).
test.describe.configure({ mode: 'serial' })

const SLUG = 'invitada-prueba'
const NAME = 'Invitada Prueba'

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

test.beforeEach(() => adminFixture('remove-driver', SLUG))
test.afterEach(() => adminFixture('remove-driver', SLUG))

test('the admin loads a driver, generates the invitation once and shares it over WhatsApp', async ({ page, browser }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/conductores')

  await page.getByText('Cargar un conductor nuevo').click()
  const form = page.getByRole('form', { name: 'Agregar conductor' })
  await form.getByLabel('Nombre y apellido').fill(NAME)
  await form.getByLabel('Teléfono', { exact: true }).fill('3476 000177')
  await form.getByRole('button', { name: 'Agregar conductor' }).click()
  await expect(form.getByText(`Listo: cargamos a ${NAME}.`, { exact: false })).toBeVisible()
  // After a success the form starts clean.
  await expect(form.getByLabel('Nombre y apellido')).toHaveValue('')

  // Born active and hidden, without an account (spec 8.5).
  const card = page.getByRole('region', { name: /^Todos los conductores/ }).getByRole('article', { name: NAME })
  await expect(card).toContainText('Activo')
  await expect(card).toContainText('Oculto')
  await expect(card).toContainText('Sin cuenta')

  await card.getByRole('button', { name: 'Generar invitación' }).click()
  const link = card.getByRole('textbox', { name: 'Enlace de invitación' })
  await expect(link).toHaveValue(/\/reclamar\/[A-Za-z0-9_-]{43}$/)
  const url = await link.inputValue()
  await expect(card.getByRole('link', { name: 'Compartir por WhatsApp' })).toHaveAttribute(
    'href',
    new RegExp(`^https://wa\\.me/5493476000177\\?text=Hola%20Invitada.*${escapeRegExp(encodeURIComponent(url))}`),
  )

  // The token is shown only once: after a reload the card only says there is a pending invitation.
  await page.reload()
  await expect(card.getByRole('textbox', { name: 'Enlace de invitación' })).toHaveCount(0)
  await expect(card).toContainText('Tiene una invitación sin usar')

  // The link opens the claim preview of plan 3 ("¿Sos {nombre}?", spec 9.4 A) for an anonymous visitor.
  const visitor = await browser.newContext()
  const preview = await visitor.newPage()
  await preview.goto(url)
  await expect(preview.getByText(/¿Sos Invitada/)).toBeVisible()
  await visitor.close()
})

test('a driver with errors is not added and the form keeps what was typed', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/conductores')

  await page.getByText('Cargar un conductor nuevo').click()
  const form = page.getByRole('form', { name: 'Agregar conductor' })
  await form.getByLabel('Nombre y apellido').fill(NAME)
  await form.getByLabel('Teléfono', { exact: true }).fill('123')
  await form.getByRole('button', { name: 'Agregar conductor' }).click()

  await expect(form.getByText('Revisá el teléfono', { exact: false })).toBeVisible()
  await expect(form.getByLabel('Nombre y apellido')).toHaveValue(NAME)
  await expect(page.getByRole('article', { name: NAME })).toHaveCount(0)
})
