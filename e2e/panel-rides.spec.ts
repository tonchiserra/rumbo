import { expect, test, type Locator, type Page } from '@playwright/test'
import { gotoUntil } from './support/navigation'
import { signIn } from './support/session'

// Ana Pérez (ana@test.local, seed) publishes shared rides from her dashboard. Each run uses a unique
// destination, so a retry does not clash, and the test cancels what it publishes.

test.beforeEach(async ({ page }) => {
  await signIn(page, 'ana')
})

async function cancel(page: Page, card: Locator) {
  await card.getByRole('button', { name: 'Cancelar viaje', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sí, cancelar viaje' }).click()
  await expect(card).toContainText('Cancelado')
}

test('a shared ride is published on two dates, adjusted, duplicated and cancelled', async ({ page }) => {
  const destination = `Cañada de Gómez (prueba ${Date.now().toString(36)})`
  await page.goto('/panel/viajes')
  await page.getByLabel('Va a', { exact: true }).fill(destination)
  await page.getByLabel('Hora de salida').fill('21:00')
  // The last two offered dates (12 and 13 days ahead): always after the seed's rides (Bruno, the next
  // 3 days at 07:00), so public-site.spec.ts keeps finding Bruno's ride first in /totoras/viajes.
  const dates = page.getByRole('group', { name: 'Fechas' }).getByRole('checkbox')
  const count = await dates.count()
  await dates.nth(count - 2).check()
  await dates.nth(count - 1).check()
  await page.getByLabel('Lugares', { exact: true }).fill('3')
  await page.getByLabel('Precio por persona').fill('9.000')
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()
  await expect(page.getByText('Publicamos 2 viajes.')).toBeVisible()

  const cards = page.getByRole('article').filter({ hasText: destination })
  await expect(cards).toHaveCount(2)
  await cards.first().getByRole('button', { name: 'Quitar un lugar libre' }).click()
  await expect(cards.first().locator('output')).toHaveText('2 de 3 lugares libres')

  const publicCards = page.getByRole('article').filter({ hasText: destination })
  await gotoUntil(page, '/totoras/viajes', async () => {
    await expect(publicCards).toHaveCount(2, { timeout: 2_000 })
    await expect(publicCards.first()).toContainText('2 lugares libres', { timeout: 2_000 })
  })
  await expect(publicCards.first()).toContainText('Ana Pérez')
  await expect(publicCards.last()).toContainText('3 lugares libres')

  await page.goto('/panel/viajes')
  await cards.first().getByRole('link', { name: /^Duplicar/ }).click()
  await expect(page.getByRole('heading', { name: 'Duplicar un viaje' })).toBeVisible()
  await expect(page.getByLabel('Va a', { exact: true })).toHaveValue(destination)
  await expect(page.getByLabel('Hora de salida')).toHaveValue('21:00')
  await expect(page.getByLabel('Precio por persona')).toHaveValue('9.000')

  await cancel(page, cards.first())
  await gotoUntil(page, '/totoras/viajes', async () => {
    await expect(publicCards).toHaveCount(1, { timeout: 2_000 })
  })

  await page.goto('/panel/viajes')
  await cancel(page, cards.last())
  await gotoUntil(page, '/totoras/viajes', async () => {
    await expect(page.getByRole('heading', { level: 1, name: 'Viajes compartidos' })).toBeVisible({ timeout: 2_000 })
    await expect(publicCards).toHaveCount(0, { timeout: 2_000 })
  })
})

test('publishing without a date explains the error and keeps what was typed', async ({ page }) => {
  const destination = `Cañada de Gómez (prueba ${Date.now().toString(36)})`
  await page.goto('/panel/viajes')
  await page.getByLabel('Va a', { exact: true }).fill(destination)
  await page.getByLabel('Hora de salida').fill('21:00')
  await page.getByLabel('Precio por persona').fill('9.000')
  await page.getByRole('button', { name: 'Publicar', exact: true }).click()

  await expect(page.getByText('Elegí al menos una fecha.')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Fechas' })).toHaveAccessibleDescription(/Elegí al menos una fecha\./)
  await expect(page.getByLabel('Va a', { exact: true })).toHaveValue(destination)
})
