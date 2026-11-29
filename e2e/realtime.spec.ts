import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

// Writes to the development database through the script (the publishable key cannot write).
function availability(action: 'on' | 'off', slug: string) {
  execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-availability.mjs', action, slug], {
    stdio: 'inherit',
  })
}

test('a driver who marks themselves available appears without reloading, and disappears when turned off', async ({
  page,
}) => {
  availability('off', 'carla-diaz')
  await page.goto('/totoras')

  const available = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(available).toHaveAttribute('data-connection', 'connected', { timeout: 15_000 })
  await expect(available.getByText('Carla Díaz')).toHaveCount(0)

  availability('on', 'carla-diaz')
  await expect(available.getByRole('link', { name: 'Carla Díaz', exact: true })).toBeVisible({ timeout: 15_000 })

  availability('off', 'carla-diaz')
  await expect(available.getByText('Carla Díaz')).toHaveCount(0, { timeout: 15_000 })
})

test('the available drivers from the seed show up with their time', async ({ page }) => {
  await page.goto('/totoras')
  const available = page.getByRole('region', { name: 'Disponibles ahora' })
  // Elena, not Ana: e2e/driver-dashboard.spec.ts turns Ana's availability off and on again.
  await expect(available.getByRole('link', { name: 'Elena Sosa', exact: true })).toBeVisible()
  await expect(available.getByText(/^Disponible hasta las \d{2}:\d{2}/).first()).toBeVisible()
})
