import { expect, test, type Page } from '@playwright/test'
import { addMonths, monthRange } from '../src/lib/domain/calendar'
import { dayLabel } from '../src/lib/domain/duty-grid'
import { adminFixture } from './support/admin'
import { signIn } from './support/session'

// Months far enough ahead that the seed (from 7 days ago to 60 days ahead) never fills them.
const BASE = addMonths(new Date().toISOString().slice(0, 7), 6)
const NEXT = addMonths(BASE, 1)
const FIRST_DAY = dayLabel(monthRange(BASE).from)
const LAST_DAY = dayLabel(monthRange(BASE).to)
// copySourceDate: day 28 copies the shifts of four weeks earlier, the last day of the previous month.
const DAY_28 = dayLabel(`${NEXT}-28`)

// The tests build on each other: BASE is loaded first and then copied into NEXT.
test.describe.configure({ mode: 'serial' })

test.beforeAll(() => {
  adminFixture('clear-month', BASE)
  adminFixture('clear-month', NEXT)
})

test.afterAll(() => {
  adminFixture('clear-month', BASE)
  adminFixture('clear-month', NEXT)
})

function slot(page: Page, label: string, period: 'Día' | 'Noche') {
  return page.getByRole('button', { name: new RegExp(`^${label}, ${period} `) })
}

test('the grid opens on the current month and marks the shift in effect', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto('/admin/guardias')
  await expect(page.getByRole('heading', { level: 1, name: 'Guardias' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Turno actual' })).toContainText(/Turno (día|noche) del /)
  const now = page.locator('[aria-current="true"]')
  await expect(now).toHaveCount(1)
  await expect(now).toContainText('Ahora')
})

test('the admin loads the day and the night of a date and the public calendar shows them', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto(`/admin/guardias?mes=${BASE}`)
  await expect(page.getByText(/^Faltan \d+ turnos por cargar\.$/)).toBeVisible()

  await slot(page, LAST_DAY, 'Día').click()
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('heading', { name: `${LAST_DAY} · Día` })).toBeVisible()
  await sheet.getByRole('button', { name: /^Ana Pérez/ }).click()

  // It moves on to the night of the same date, which ends the next day.
  await expect(sheet.getByRole('heading', { name: `${LAST_DAY} · Noche` })).toBeVisible()
  await expect(sheet.getByText('del día siguiente', { exact: false })).toBeVisible()
  await sheet.getByRole('button', { name: /^Bruno Gómez/ }).click()

  // The night of the last day is the last shift of the month: the sheet closes.
  await expect(sheet).toBeHidden()
  await expect(slot(page, LAST_DAY, 'Día')).toContainText('Ana Pérez')
  await expect(slot(page, LAST_DAY, 'Noche')).toContainText('Bruno Gómez')

  await page.reload()
  await expect(slot(page, LAST_DAY, 'Día')).toContainText('Ana Pérez')
  await expect(slot(page, LAST_DAY, 'Noche')).toContainText('Bruno Gómez')

  // invalidateDutyShifts: the public calendar shows them right away.
  await page.goto(`/totoras/guardias?mes=${BASE}`)
  const lastRow = page.locator('main ol > li').last()
  await expect(lastRow).toContainText('Ana Pérez')
  await expect(lastRow).toContainText('Bruno Gómez')
})

test('a slot is cleared from the sheet', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto(`/admin/guardias?mes=${BASE}`)

  await slot(page, FIRST_DAY, 'Día').click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: /^Carla Díaz/ }).click()
  await expect(sheet.getByRole('heading', { name: `${FIRST_DAY} · Noche` })).toBeVisible()

  // Back to the day shift, without jumping ahead this time: the sheet closes after the change.
  await sheet.getByRole('button', { name: 'Turno anterior' }).click()
  await expect(sheet.getByRole('button', { name: /^Carla Díaz/ })).toHaveAttribute('aria-pressed', 'true')
  await sheet.getByLabel('Pasar al turno siguiente al elegir').uncheck()
  await sheet.getByRole('button', { name: 'Quitar guardia' }).click()
  await expect(sheet).toBeHidden()

  await page.reload()
  await expect(slot(page, FIRST_DAY, 'Día')).toContainText('Sin asignar')
})

test('"Copiar mes anterior" fills the empty shifts keeping the weekday', async ({ page }) => {
  await signIn(page, 'admin')
  await page.goto(`/admin/guardias?mes=${NEXT}`)

  await page.getByRole('button', { name: 'Copiar mes anterior' }).click()
  const confirm = page.getByRole('dialog')
  await expect(confirm).toContainText('2 turnos vacíos')
  await confirm.getByRole('button', { name: 'Copiar', exact: true }).click()

  await expect(page.getByText('Copiamos 2 turnos.')).toBeVisible()
  await expect(slot(page, DAY_28, 'Día')).toContainText('Ana Pérez')
  await expect(slot(page, DAY_28, 'Noche')).toContainText('Bruno Gómez')
  await expect(page.getByRole('button', { name: 'Copiar mes anterior' })).toBeDisabled()
})
