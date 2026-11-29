import { expect, test } from '@playwright/test'
import { signIn } from './support/session'

// The admin never uses the driver pages (spec 6): they go to the admin instead of being offered a
// driver registration. Checked by URL only, like e2e/auth.spec.ts.
for (const path of ['/panel', '/panel/guardias', '/registro']) {
  test(`a signed-in admin who opens ${path} goes to /admin/conductores`, async ({ page }) => {
    await signIn(page, 'admin')
    await page.goto(path)
    await expect(page).toHaveURL(/\/admin\/conductores$/)
  })
}
