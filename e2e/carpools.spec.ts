import { expect, test } from '@playwright/test'
import { gotoUntil } from './support/navigation'
import { signIn } from './support/session'

// Any account can publish a private trip (spec "Carpools"). Ana is a driver too, which does not matter
// here; the destination is unique per run so other specs and reruns never see this trip.

test('a signed-in person publishes a private trip, people join it over WhatsApp, and the owner cancels it', async ({ page }) => {
  await signIn(page, 'ana')
  const destination = `Viaje E2E ${Date.now()}`

  await page.goto('/totoras/viajes/publicar')
  await expect(page.getByRole('heading', { level: 1, name: 'Publicá tu viaje' })).toBeVisible()
  await page.getByLabel('Vas a').fill(destination)
  await page.getByLabel('Fecha').selectOption({ index: 1 }) // tomorrow
  await page.getByLabel('Hora', { exact: true }).fill('10:00')
  await page.getByLabel('Aporte por persona').fill('5.000')
  await page.getByLabel('Tu nombre').fill('Ana Pérez')
  await page.getByLabel('Tu WhatsApp').fill('3476 15 000101')
  await page.getByLabel(/^Acepto que mi nombre/).check()
  await page.getByRole('button', { name: 'Publicar viaje' }).click()
  await expect(page.getByText('¡Listo! Publicamos tu viaje')).toBeVisible()

  const own = page.getByRole('article').filter({ hasText: destination })
  await expect(own).toBeVisible()

  const card = page.getByRole('article').filter({ hasText: destination })
  await gotoUntil(page, '/totoras/viajes', async () => {
    await expect(card).toBeVisible({ timeout: 2_000 })
  })
  await expect(card).toContainText('Auto particular')
  await expect(card).toContainText('5.000')
  await expect(card.getByRole('link', { name: 'Sumarme por WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/5493476000101\?text=.*Me%20puedo%20sumar/,
  )

  await page.goto('/totoras/viajes/publicar')
  await own.getByRole('button', { name: 'Cancelar viaje' }).click()
  await page.getByRole('button', { name: 'Sí, cancelar viaje' }).click()
  await expect(own).toContainText('Cancelado')
})

test('publishing asks to sign in first and comes back to the form', async ({ page }) => {
  await page.goto('/totoras/viajes')
  await page.getByRole('link', { name: 'Publicar' }).first().click()
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Ftotoras%2Fviajes%2Fpublicar$/)
})
