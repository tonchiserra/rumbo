import { expect, test } from '@playwright/test'

test('the root redirects to the town and responds with the security headers', async ({ page }) => {
  const response = await page.goto('/')
  await expect(page).toHaveURL(/\/totoras$/)
  expect(response?.status()).toBe(200)

  const headers = response?.headers() ?? {}
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(headers['content-security-policy']).toContain("object-src 'none'")
  expect(headers['x-content-type-options']).toBe('nosniff')
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(headers['x-powered-by']).toBeUndefined()
})

test('the CSP does not block the Next scripts or the connection to Supabase', async ({ page }) => {
  const violations: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
      violations.push(message.text())
    }
  })

  await page.goto('/totoras')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Every streamed section arrived and the Realtime WebSocket connected: both go through the CSP.
  await expect(page.locator('[data-skeleton]')).toHaveCount(0, { timeout: 15_000 })
  await expect(page.getByRole('region', { name: 'Disponibles ahora' })).toHaveAttribute(
    'data-connection',
    'connected',
    { timeout: 15_000 },
  )

  expect(violations).toEqual([])
})

test('a town that does not exist shows "not found"', async ({ page }) => {
  await page.goto('/no-existe')
  await expect(page.getByRole('heading', { name: 'No encontramos esta página' })).toBeVisible()
})
