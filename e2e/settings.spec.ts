import { expect, test } from '@playwright/test'

// The settings of the public site live on the device (localStorage): no account and no cookies.

test('the theme follows the device by default and can be forced, and the choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/totoras')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Ajustes' }).click()
  await expect(page).toHaveURL(/\/totoras\/ajustes$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible()
  const theme = page.getByRole('group', { name: 'Tema' })
  await expect(theme.getByRole('radio', { name: /^Automático/ })).toBeChecked()

  await theme.getByRole('radio', { name: 'Claro' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  // Set before the first paint on the next load, even though the device is still dark.
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(theme.getByRole('radio', { name: 'Claro' })).toBeChecked()

  await theme.getByRole('radio', { name: 'Oscuro' }).check()
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  for (const meta of await page.locator('meta[name="theme-color"]').all()) {
    await expect(meta).toHaveAttribute('content', '#0d0d10')
  }

  await theme.getByRole('radio', { name: /^Automático/ }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('the location button opens the town picker, with the current town checked', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('button', { name: /^Estás en Totoras/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Elegí tu localidad' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('Totoras', { exact: true })).toBeVisible()
  await expect(sheet.getByText('Elegida')).toBeVisible()
  await sheet.getByRole('button', { name: 'Cerrar' }).click()
  await expect(sheet).toBeHidden()
})

test('the home page has shortcuts, the next bus and the base fares at hand', async ({ page }) => {
  await page.goto('/totoras')
  const shortcuts = page.getByRole('navigation', { name: 'Accesos directos' })
  await expect(shortcuts.getByRole('link')).toHaveText(['Conductores', 'Guardias', 'Tarifas', 'Publicar viaje'])

  const handy = page.getByRole('region', { name: 'Para tener a mano' })
  // The seed's busiest destination is Rosario, and there is always a next departure (today or tomorrow).
  await expect(handy.getByRole('link', { name: /^Próximo colectivo a Rosario \d{2}:\d{2}/ })).toHaveAttribute(
    'href',
    '/totoras/colectivos?destino=rosario',
  )
  await expect(handy.getByRole('link', { name: /^Tarifas de referencia/ })).toContainText('45.000')

  await page.getByRole('link', { name: /^Viajes compartidos/ }).first().click()
  await expect(page).toHaveURL(/\/totoras\/viajes$/)
})
