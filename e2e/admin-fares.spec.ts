import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// Same text as the driver's own fares (src/lib/validation/price.ts): both forms read the price alike.
const PRICE_MESSAGE = 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).'

// Edits the base fare of "Cañada de Gómez" and puts the seed value back. The public fares test only checks
// the order of the destinations and the Rosario fare, so both can run at the same time. The other tests
// of this file change nothing in the database.
test('the admin changes a base fare and the public fares page shows it', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/tarifas')
  const card = page.getByRole('article', { name: 'Cañada de Gómez', exact: true })
  await card.getByLabel('Tarifa base (en pesos)').fill('21.500')
  await card.getByRole('button', { name: /^Guardar la tarifa base/ }).click()
  await expect(card.getByText('Tarifa guardada.')).toBeVisible()
  await expect(card).toContainText('21.500')
  await expect(card).toContainText('Actualizado hoy')
  await expect(card.getByLabel('Tarifa base (en pesos)')).toHaveValue('21.500')

  // invalidateFares: the public page shows the new price right away.
  await page.goto('/totoras/tarifas')
  await expect(page.getByRole('definition').nth(3)).toContainText('21.500')

  await page.goto('/admin/tarifas')
  await card.getByLabel('Tarifa base (en pesos)').fill('20000')
  await card.getByRole('button', { name: /^Guardar la tarifa base/ }).click()
  await expect(card.getByText('Tarifa guardada.')).toBeVisible()
  await expect(card.getByLabel('Tarifa base (en pesos)')).toHaveValue('20.000')
})

test('a wrong price is rejected in Spanish and the field keeps what was typed', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/tarifas')
  const card = page.getByRole('article', { name: 'Rosario', exact: true })
  await card.getByLabel('Tarifa base (en pesos)').fill('mucho')
  await card.getByRole('button', { name: /^Guardar la tarifa base/ }).click()
  await expect(card.getByText(PRICE_MESSAGE)).toBeVisible()
  await expect(card.getByLabel('Tarifa base (en pesos)')).toHaveValue('mucho')
  await expect(card).toContainText('45.000')
})

test('a destination with a name already in use is not added', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/tarifas')
  const form = page.getByRole('form', { name: 'Agregar destino' })
  await form.getByLabel('Nombre del destino').fill('Rosario')
  await form.getByRole('button', { name: 'Agregar destino' }).click()
  // In the field and in the form notice.
  await expect(form.getByText('Ya hay un destino con ese nombre.').first()).toBeVisible()
  await expect(form.getByLabel('Nombre del destino')).toHaveValue('Rosario')
  await expect(page.getByRole('article', { name: 'Rosario', exact: true })).toHaveCount(1)
})
