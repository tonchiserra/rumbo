import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// Same text as the driver's own fares (src/lib/validation/price.ts): both forms read the price alike.
const PRICE_MESSAGE = 'Escribí el precio en pesos, sin centavos (por ejemplo 45.000).'

// Edits the base fare of "Aeropuerto de Rosario" and puts the seed value back (55.000). No other spec reads
// that fare: e2e/panel-fares.spec.ts relies on the Cañada de Gómez base fare and e2e/public-site.spec.ts on
// the order of the destinations and the Rosario fare, and the specs run in parallel against the same
// database. The other tests of this file change nothing in the database.
test('the admin changes a base fare and the public fares page shows it', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/tarifas')
  const card = page.getByRole('article', { name: 'Aeropuerto de Rosario', exact: true })
  await card.getByLabel('Tarifa base (en pesos)').fill('56.500')
  await card.getByRole('button', { name: /^Guardar la tarifa base/ }).click()
  await expect(card.getByText('Tarifa guardada.')).toBeVisible()
  await expect(card).toContainText('56.500')
  await expect(card).toContainText('Actualizado hoy')
  await expect(card.getByLabel('Tarifa base (en pesos)')).toHaveValue('56.500')

  // invalidateFares: the public page shows the new price right away.
  await page.goto('/totoras/tarifas')
  await expect(page.getByRole('definition').nth(2)).toContainText('56.500')

  await page.goto('/admin/tarifas')
  await card.getByLabel('Tarifa base (en pesos)').fill('55000')
  await card.getByRole('button', { name: /^Guardar la tarifa base/ }).click()
  await expect(card.getByText('Tarifa guardada.')).toBeVisible()
  await expect(card.getByLabel('Tarifa base (en pesos)')).toHaveValue('55.000')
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
