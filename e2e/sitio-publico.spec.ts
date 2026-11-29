import { expect, test } from '@playwright/test'

// Corre contra el proyecto de desarrollo con los datos ficticios de supabase/seed.sql (CI los vuelve a cargar).

test('el inicio muestra quién está de guardia ahora, con su teléfono', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1, name: 'Remises en Totoras' })).toBeVisible()

  const guardia = page.getByRole('region', { name: 'De guardia ahora' })
  await expect(guardia.getByText(/^Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}$/)).toBeVisible()
  await expect(guardia.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549\d{10}$/)
})

test('el directorio lista a los conductores visibles y filtra por servicio', async ({ page }) => {
  await page.goto('/totoras/conductores')
  await expect(page.getByRole('heading', { level: 1, name: 'Conductores' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toBeVisible()
  // Iván Molina está oculto (sin consentimiento): no figura.
  await expect(page.getByText('Iván Molina')).toHaveCount(0)

  const filtro = page.getByRole('navigation', { name: 'Filtrar por servicio' })
  await filtro.getByRole('link', { name: 'Aeropuerto' }).click()
  await expect(page).toHaveURL(/\?servicio=aeropuerto$/)
  await expect(filtro.getByRole('link', { name: 'Aeropuerto' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('link', { name: /Diego Ruiz/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toHaveCount(0)
})

test('el calendario de guardias resalta el turno actual y navega entre meses', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Guardias' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Guardias' })).toBeVisible()

  const ahora = page.locator('[aria-current="true"]')
  await expect(ahora).toHaveCount(1)
  await expect(ahora).toContainText('Ahora')
  await expect(ahora.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549/)

  const mes = page.getByRole('heading', { level: 2 })
  const mesActual = await mes.textContent()
  await page.getByRole('link', { name: /^Mes siguiente/ }).click()
  await expect(page).toHaveURL(/\?mes=\d{4}-\d{2}$/)
  await expect(mes).not.toHaveText(mesActual ?? '')
})
