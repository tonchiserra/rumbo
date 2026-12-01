import { expect, test } from '@playwright/test'
import { APP_NAME } from '../src/lib/config/app'

// Runs against the development project with the fake data from supabase/seed.sql (CI reloads it).

test('the home page shows who is on duty now, with their phone', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1, name: 'Remises en Totoras' })).toBeVisible()

  const onDuty = page.getByRole('region', { name: 'De guardia ahora' })
  await expect(onDuty.getByText(/^Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}$/)).toBeVisible()
  await expect(onDuty.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549\d{10}$/)
})

test('the directory lists the visible drivers and filters by service', async ({ page }) => {
  await page.goto('/totoras/conductores')
  await expect(page.getByRole('heading', { level: 1, name: 'Conductores' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toBeVisible()
  // Iván Molina is hidden (no consent): he is not listed.
  await expect(page.getByText('Iván Molina')).toHaveCount(0)
  // Stars come from the fake ratings of the seed; Gabriela Luna has none, so she shows no stars.
  await expect(
    page.getByRole('link', { name: /Ana Pérez/ }).getByRole('img', { name: '4,8 de 5 estrellas, 8 calificaciones' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Gabriela Luna/ }).getByRole('img', { name: /estrellas/ })).toHaveCount(0)

  // The filters live in a panel: pick a service, then "Ver N conductores".
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const panel = page.getByRole('dialog', { name: 'Filtros' })
  await panel.getByRole('radio', { name: /^Aeropuerto/ }).check()
  await panel.getByRole('button', { name: /^Ver \d+ conductor(es)?$/ }).click()
  await expect(page).toHaveURL(/\?servicio=aeropuerto$/)
  await expect(panel).toBeHidden()
  await expect(page.getByRole('link', { name: 'Quitar el filtro Aeropuerto' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Diego Ruiz/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toHaveCount(0)

  // Removing the pill shows everyone again.
  await page.getByRole('link', { name: 'Quitar el filtro Aeropuerto' }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores$/)
  await expect(page.getByRole('link', { name: /Ana Pérez/ })).toBeVisible()
})

test('from the home page to the profile, with the right contact links', async ({ page }) => {
  await page.goto('/totoras')
  // Remises opens on the drivers directory.
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Remises' }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores$/)

  await page.getByRole('link', { name: /Ana Pérez/ }).click()
  await expect(page).toHaveURL(/\/totoras\/conductores\/ana-perez$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Ana Pérez' })).toBeVisible()

  const message = encodeURIComponent(`Hola Ana, te escribo desde ${APP_NAME}. Necesito un remis.`)
  await expect(page.getByRole('link', { name: 'WhatsApp a Ana Pérez' })).toHaveAttribute(
    'href',
    `https://wa.me/5493476000101?text=${message}`,
  )
  await expect(page.getByRole('link', { name: 'Llamar a Ana Pérez' })).toHaveAttribute('href', 'tel:+5493476000101')
})

test('the profile marks the reference fare and the stale one, and lists the upcoming duty shifts', async ({ page }) => {
  await page.goto('/totoras/conductores/bruno-gomez')
  const fares = page.getByRole('region', { name: 'Tarifas' })
  // Bruno set his fare to Rosario 90 days ago; the other destinations use the base fare.
  await expect(fares.getByText(/42\.000/)).toBeVisible()
  await expect(fares.getByText('Puede estar desactualizada')).toBeVisible()
  await expect(fares.getByText(/^Tarifa de referencia/).first()).toBeVisible()

  const dutyShifts = page.getByRole('region', { name: 'Próximas guardias' })
  await expect(dutyShifts.getByRole('listitem').first()).toContainText(/Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}/)
})

test('a hidden or missing driver responds with "not found"', async ({ page }) => {
  for (const slug of ['ivan-molina', 'no-existe']) {
    await page.goto(`/totoras/conductores/${slug}`)
    await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
  }
})

test('the duty shift calendar shows the current month and highlights the current shift', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Remises' }).click()
  await page.getByRole('navigation', { name: 'Remises' }).getByRole('link', { name: 'Guardias' }).click()
  await expect(page).toHaveURL(/\/totoras\/guardias$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Guardias' })).toBeVisible()

  const now = page.locator('[aria-current="true"]')
  await expect(now).toHaveCount(1)
  await expect(now).toContainText('Ahora')
  await expect(now.getByRole('link', { name: /^Llamar a / })).toHaveAttribute('href', /^tel:\+549/)
  await expect(now.getByRole('link', { name: /^WhatsApp a / })).toHaveAttribute('href', /^https:\/\/wa\.me\//)

  // Always the current month: there is no way to move to another one.
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(/^[A-ZÁÉÍÓÚ][a-záéíóú]+ de \d{4}$/)
  await expect(page.getByRole('link', { name: /^Mes (anterior|siguiente)/ })).toHaveCount(0)
})

test('a shared ride is booked over WhatsApp with the chosen number of seats', async ({ page }) => {
  await page.goto('/totoras/viajes')
  await expect(page.getByRole('heading', { level: 1, name: 'Viajes compartidos' })).toBeVisible()

  // The seed publishes 3 rides by Bruno, Totoras → Rosario; the first one has 4 seats available.
  const first = page.getByRole('article').first()
  await expect(first).toContainText('Rosario')
  await first.getByLabel('Lugares').selectOption('2')
  await expect(first.getByRole('link', { name: 'Reservar por WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/5493476000102\?text=.*quiero%20reservar%202%20lugares%20para%20el%20viaje%20a%20Rosario/,
  )
})

test('the home page shows the upcoming shared rides', async ({ page }) => {
  await page.goto('/totoras')
  const rides = page.getByRole('region', { name: 'Próximos viajes compartidos' })
  await expect(rides.getByRole('article')).toHaveCount(3)
})

test('the fares page shows the base fare of each destination', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Remises' }).click()
  await page.getByRole('navigation', { name: 'Remises' }).getByRole('link', { name: 'Tarifas' }).click()
  await expect(page).toHaveURL(/\/totoras\/tarifas$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Tarifas de referencia' })).toBeVisible()

  // Seed base fares: Dentro del pueblo 3.000, Rosario 45.000, Aeropuerto de Rosario 55.000, Cañada de Gómez 20.000.
  await expect(page.getByRole('term')).toHaveText(['Dentro del pueblo', 'Rosario', 'Aeropuerto de Rosario', 'Cañada de Gómez'])
  await expect(page.getByRole('definition').nth(1)).toContainText('45.000')
  // Every seed base fare is from today: the age is said once, below the list, not on each row.
  await expect(page.getByText('Actualizado hoy')).toBeVisible()
})

test('the bus page shows the next departures and the way back', async ({ page }) => {
  await page.goto('/totoras')
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name: 'Colectivos' }).click()
  await expect(page).toHaveURL(/\/totoras\/colectivos$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Colectivos' })).toBeVisible()

  // The seed's busiest destination is Rosario; there is always a next departure (today or tomorrow).
  const destinations = page.getByRole('navigation', { name: 'Destinos' })
  await expect(destinations.getByRole('link', { name: 'Rosario' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('article', { name: /^Próximo colectivo/ })).toBeVisible()
  // Seed prices: both companies publish one to Rosario; the full list also has Rafaela (no schedules).
  const fare = page.getByRole('list', { name: 'Precio del boleto Totoras – Rosario' })
  await expect(fare.getByRole('listitem')).toHaveCount(2)
  await expect(fare).toContainText('12.800')
  await expect(fare).toContainText('Solo en efectivo')
  await expect(page.getByRole('region', { name: 'Precios del boleto' })).toContainText('Rafaela')

  await page.getByRole('navigation', { name: 'Sentido' }).getByRole('link', { name: 'Vuelta a Totoras' }).click()
  await expect(page).toHaveURL(/\?destino=rosario&sentido=vuelta$/)
  await expect(page.getByRole('article', { name: /^Próximo colectivo/ })).toContainText('Sale de Terminal de Rosario')

  // The full timetable switches day types without leaving the page.
  await page.getByRole('radio', { name: 'Sábados' }).check({ force: true })
  await expect(page.getByRole('radio', { name: 'Sábados' })).toBeChecked()
})
