import AxeBuilder from '@axe-core/playwright'
import { devices, expect, test, type Page } from '@playwright/test'
import { clearRideRequests } from './support/fixtures'
import { signIn } from './support/session'

// Spec "Ride requests": new@test.local (seed, a passenger) asks for a taxi and Ana (ana-perez, active
// and visible in Totoras) takes it from her dashboard in a second browser. The pickup address is unique
// per run, so reruns and other specs never mix with it. Both pages change live, without a reload.
// Serial: the passenger can have only one open request, so these tests must not overlap.
test.describe.configure({ mode: 'serial' })

async function expectNoViolations(page: Page) {
  await expect(page.locator('[data-skeleton]')).toHaveCount(0, { timeout: 15_000 })
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodes)`)).toEqual([])
}

test('a passenger requests a ride, a driver accepts it, and both get each other’s WhatsApp at once', async ({ page, browser }) => {
  clearRideRequests('new@test.local')
  const origin = `Calle E2E ${Date.now()}`

  // The passenger asks for the ride.
  await signIn(page, 'new')
  await page.goto('/totoras/pedir')
  await expect(page.getByRole('heading', { level: 1, name: 'Pedí un remis' })).toBeVisible()
  await page.getByLabel('¿Dónde te buscamos?').fill(origin)
  await page.getByLabel('¿A dónde vas?').fill('Hospital')
  await page.getByRole('button', { name: 'Sumar uno a pasajeros' }).click()
  await page.getByLabel('Tu nombre').fill('Paula Gómez')
  await page.getByLabel('Tu WhatsApp').fill('3476 15 000777')
  await page.getByLabel(/^Acepto que el conductor/).check()
  await page.getByRole('button', { name: 'Pedir remis' }).click()

  await expect(page).toHaveURL(/\/totoras\/pedir\/[0-9a-f-]{36}$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Buscando conductor…' })).toBeVisible()
  await expect(page.locator('[data-connection]')).toHaveAttribute('data-connection', 'connected', { timeout: 15_000 })
  await expectNoViolations(page)

  // The driver sees it, without the passenger's contact, and takes it.
  const driverContext = await browser.newContext({ ...devices['Pixel 7'], baseURL: test.info().project.use.baseURL })
  const driver = await driverContext.newPage()
  try {
    await signIn(driver, 'ana')
    await driver.goto('/panel/pedidos')
    const open = driver.getByRole('region', { name: 'Abiertos' }).getByRole('article').filter({ hasText: origin })
    await expect(open).toBeVisible({ timeout: 15_000 })
    await expect(open).toContainText('2 pasajeros')
    await expect(driver.getByText('Paula Gómez')).toHaveCount(0)
    await expectNoViolations(driver)
    await open.getByRole('button', { name: 'Aceptar viaje' }).click()

    const accepted = driver.getByRole('region', { name: 'Aceptados por vos' }).getByRole('article').filter({ hasText: origin })
    await expect(accepted).toContainText('Paula Gómez')
    await expect(accepted.getByRole('link', { name: 'WhatsApp a Paula Gómez' })).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/5493476000777\?text=Hola%20Paula%2C%20soy%20Ana%2C%20de%20Rumbo\.%20Tom%C3%A9%20tu%20pedido/,
    )
    await expect(open).toHaveCount(0)

    // The passenger's page changes by itself.
    await expect(page.getByRole('heading', { level: 1, name: '¡Ana aceptó tu pedido!' })).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText('Toyota Etios')).toBeVisible()
    await expect(page.getByRole('link', { name: 'WhatsApp a Ana Pérez' })).toHaveAttribute(
      'href',
      /^https:\/\/wa\.me\/5493476000101\?text=Hola%20Ana%2C%20te%20escribo%20desde%20Rumbo%20por%20mi%20pedido/,
    )
    await expectNoViolations(page)

    // The passenger cancels; the driver's card says so, live too.
    await page.getByRole('button', { name: 'Ya no lo necesito' }).click()
    await page.getByRole('button', { name: 'Sí, cancelar pedido' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Cancelaste el pedido' })).toBeVisible()
    await expect(accepted).toContainText('El pasajero canceló', { timeout: 15_000 })
    await expect(accepted.getByRole('link', { name: 'WhatsApp a Paula Gómez' })).toHaveCount(0)
  } finally {
    await driverContext.close()
  }
})

test('while the passenger waits, a popup follows the search on every screen and says when a driver accepts', async ({ page, browser }) => {
  clearRideRequests('new@test.local')
  const origin = `Popup E2E ${Date.now()}`
  const popup = page.getByRole('region', { name: 'Tu pedido de remis' })

  await signIn(page, 'new')
  await page.goto('/totoras/pedir')
  await page.getByLabel('¿Dónde te buscamos?').fill(origin)
  await page.getByLabel('¿A dónde vas?').fill('Plaza San Martín')
  await page.getByLabel('Tu nombre').fill('Paula Gómez')
  await page.getByLabel('Tu WhatsApp').fill('3476 15 000777')
  await page.getByLabel(/^Acepto que el conductor/).check()
  await page.getByRole('button', { name: 'Pedir remis' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Buscando conductor…' })).toBeVisible()
  // The request's own page shows everything: no popup there.
  await expect(popup).toHaveCount(0)

  await page.getByRole('link', { name: 'Volver al inicio' }).click()
  await expect(popup).toContainText('Buscando conductor…')
  await expect(popup).toContainText('Tu pedido a Plaza San Martín')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Colectivos' }).click()
  await expect(page).toHaveURL(/\/totoras\/colectivos$/)
  await expect(popup).toContainText('Buscando conductor…')
  await expectNoViolations(page)

  const driverContext = await browser.newContext({ ...devices['Pixel 7'], baseURL: test.info().project.use.baseURL })
  const driver = await driverContext.newPage()
  try {
    await signIn(driver, 'ana')
    await driver.goto('/panel/pedidos')
    await driver.getByRole('article').filter({ hasText: origin }).getByRole('button', { name: 'Aceptar viaje' }).click()
    await expect(driver.getByRole('region', { name: 'Aceptados por vos' })).toContainText(origin)
  } finally {
    await driverContext.close()
  }

  // Still on Colectivos, the popup changes by itself; tapping it opens the request.
  await expect(popup).toContainText('¡Ana aceptó tu pedido!', { timeout: 15_000 })
  await popup.getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1, name: '¡Ana aceptó tu pedido!' })).toBeVisible()
  // Once seen, it no longer follows the passenger around.
  await page.getByRole('link', { name: 'Volver al inicio' }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'De guardia ahora' })).toBeVisible()
  await expect(popup).toHaveCount(0)
})

test('asking for a ride from the home page signs in first and comes back to the form', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('link', { name: /¿A dónde vas\?/ }).click()
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Ftotoras%2Fpedir$/)
})
