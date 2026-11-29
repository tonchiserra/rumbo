import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// Ana Pérez (ana@test.local, seed) uses her dashboard and the changes show on the public site.
// Serial: the steps share Ana's data. Each run uses unique values, so a retry does not clash.
test.describe.configure({ mode: 'serial' })

test.beforeEach(async ({ page }) => {
  await signIn(page, 'ana')
})

const STATUS = /^(Estás disponible hasta las \d{2}:\d{2}|No estás disponible)$/

test('the availability marked in the dashboard shows on the public site', async ({ page }) => {
  await page.goto('/panel')
  const status = page.getByText(STATUS)
  await expect(status).toBeVisible()

  if ((await status.textContent())?.startsWith('Estás')) {
    await page.getByRole('button', { name: 'Ya no estoy disponible' }).click()
  }
  await expect(status).toHaveText('No estás disponible')

  await page.goto('/totoras')
  const available = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(available).toHaveAttribute('data-connection', 'connected', { timeout: 15_000 })
  await expect(available.getByText('Ana Pérez')).toHaveCount(0)

  await page.goto('/panel')
  await page.getByRole('group', { name: 'Estoy disponible' }).getByRole('button', { name: '2 horas' }).click()
  await expect(status).toHaveText(/^Estás disponible hasta las \d{2}:\d{2}$/)

  // She stays available: the seed state, which other tests may rely on.
  await page.goto('/totoras')
  await expect(available.getByRole('link', { name: 'Ana Pérez', exact: true })).toBeVisible({ timeout: 15_000 })
})
