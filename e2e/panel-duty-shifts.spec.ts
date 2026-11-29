import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// Ana Pérez (ana@test.local) has duty shifts in the seed rotation for the next two months. Read only.
test('the dashboard lists her upcoming duty shifts', async ({ page }) => {
  await signIn(page, 'ana')
  await page.goto('/panel/guardias')
  await expect(page.getByRole('heading', { level: 1, name: 'Mis guardias' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Panel' }).getByRole('link', { name: 'Guardias' })).toHaveAttribute(
    'aria-current',
    'page',
  )

  const shifts = page.getByRole('list', { name: 'Mis guardias' }).getByRole('listitem')
  await expect(shifts.first()).toContainText(/Turno (día|noche), de \d{2}:\d{2} a \d{2}:\d{2}/)
  // At most one of them is the current shift.
  expect(await page.locator('li[aria-current="true"]').count()).toBeLessThanOrEqual(1)
})

test('without a session, the duty shifts ask to sign in and remember where to go back', async ({ page }) => {
  await page.goto('/panel/guardias')
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpanel%2Fguardias$/)
})
