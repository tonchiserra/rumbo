import { expect, test } from '@playwright/test'
import { gotoUntil } from './support/navigation'
import { signIn } from './support/session'

// Ana Pérez (ana@test.local, seed) sets her own fare for Cañada de Gómez, which uses the town's base
// fare in the seed, and clears it again at the end. Each run uses a unique price, so a retry does not clash.

test.beforeEach(async ({ page }) => {
  await signIn(page, 'ana')
})

test('an own fare replaces the reference fare on the public profile, and clearing it brings the reference back', async ({
  page,
}) => {
  const price = 21_000 + (Date.now() % 1000)
  const text = new Intl.NumberFormat('es-AR').format(price)
  const ownPrice = () => page.getByRole('group', { name: 'Cañada de Gómez' }).getByLabel('Tu precio')
  const fares = page.getByRole('region', { name: 'Tarifas' })

  await page.goto('/panel/tarifas')
  await expect(page.getByRole('heading', { level: 1, name: 'Mis tarifas' })).toBeVisible()
  await ownPrice().fill(text)
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()
  await expect(page.getByText('Guardamos tus tarifas.')).toBeVisible()
  await expect(ownPrice()).toHaveValue(text)
  await expect(ownPrice()).toHaveAccessibleDescription('Actualizado hoy')

  await gotoUntil(page, '/totoras/conductores/ana-perez', async () => {
    await expect(fares).toContainText(text, { timeout: 2_000 })
  })

  await page.goto('/panel/tarifas')
  await ownPrice().fill('')
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()
  await expect(page.getByText('Guardamos tus tarifas.')).toBeVisible()
  await expect(ownPrice()).toHaveValue('')
  await expect(ownPrice()).toHaveAccessibleDescription(/^Vacío: se muestra la tarifa de referencia/)

  await gotoUntil(page, '/totoras/conductores/ana-perez', async () => {
    await expect(fares).not.toContainText(text, { timeout: 2_000 })
  })
  await expect(fares).toContainText('20.000')
})

test('an invalid price keeps what was typed and explains the error', async ({ page }) => {
  await page.goto('/panel/tarifas')
  const group = page.getByRole('group', { name: 'Aeropuerto de Rosario' })
  await group.getByLabel('Nota (opcional)').fill('Con equipaje')
  await group.getByLabel('Tu precio').fill('caro')
  await page.getByRole('button', { name: 'Guardar tarifas' }).click()

  // Filtered: Next's route announcer is another role="alert" (in an open shadow root).
  await expect(page.getByRole('alert').filter({ hasText: 'Revisá los datos marcados.' })).toBeVisible()
  await expect(group.getByLabel('Tu precio')).toHaveAttribute('aria-invalid', 'true')
  await expect(group.getByLabel('Tu precio')).toHaveAccessibleDescription(/Escribí el precio en pesos/)
  await expect(group.getByLabel('Nota (opcional)')).toHaveValue('Con equipaje')
})
