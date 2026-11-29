import { expect, test } from '@playwright/test'

test('robots.txt lets crawlers index the public site and keeps the private areas out', async ({ request }) => {
  const response = await request.get('/robots.txt')
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('text/plain')

  const body = await response.text()
  expect(body).toContain('User-Agent: *')
  expect(body).toContain('Allow: /')
  for (const path of ['/panel', '/admin', '/ingresar', '/registro', '/reclamar', '/auth', '/api']) {
    expect(body).toContain(`Disallow: ${path}`)
  }
})
