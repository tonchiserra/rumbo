import { expect, test } from '@playwright/test'
import { NOMBRE_APP } from '../src/lib/config/app'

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

test('del inicio al perfil, con los links de contacto correctos', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Conductores' }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores$/)

  await page.getByRole('link', { name: /Ana Pérez/ }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores\/ana-perez$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeVisible()

  const mensaje = encodeURIComponent(`Hola Ana, te escribo desde ${NOMBRE_APP}. Necesito un remis.`)
  await expect(page.getByRole('link', { name: 'WhatsApp a Ana Pérez' })).toHaveAttribute(
    'href',
    `https://wa.me/5493476000101?text=${mensaje}`,
  )
  await expect(page.getByRole('link', { name: 'Llamar a Ana Pérez' })).toHaveAttribute('href', 'tel:+5493476000101')
})

test('el perfil marca la tarifa de referencia y la desactualizada, y lista las próximas guardias', async ({ page }) => {
  await page.goto('/totoras/conductores/bruno-gomez')
  const tarifas = page.getByRole('region', { name: 'Tarifas' })
  // Bruno cargó su tarifa a Rosario hace 90 días; el resto de los destinos usa la tarifa base.
  await expect(tarifas.getByText(/42\.000/)).toBeVisible()
  await expect(tarifas.getByText('Puede estar desactualizada')).toBeVisible()
  await expect(tarifas.getByText(/^Tarifa de referencia/).first()).toBeVisible()

  const guardias = page.getByRole('region', { name: 'Próximas guardias' })
  await expect(guardias.getByRole('listitem').first()).toContainText(/Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}/)
})

test('un conductor oculto o inexistente responde "no encontrado"', async ({ page }) => {
  for (const slug of ['ivan-molina', 'no-existe']) {
    await page.goto(`/totoras/conductores/${slug}`)
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
  }
})

test('la página de tarifas muestra la tarifa base de cada destino', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Tarifas' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tarifas de referencia' })).toBeVisible()

  // Tarifas base del seed: Dentro del pueblo 3.000, Rosario 45.000, Aeropuerto de Rosario 55.000, Cañada de Gómez 20.000.
  await expect(page.getByRole('term')).toHaveText(['Dentro del pueblo', 'Rosario', 'Aeropuerto de Rosario', 'Cañada de Gómez'])
  await expect(page.getByRole('definition').nth(1)).toContainText('45.000')
  await expect(page.getByRole('definition').first()).toContainText('Actualizado hoy')
})
