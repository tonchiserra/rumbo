import { expect, test } from '@playwright/test'

test('la portada responde con las cabeceras de seguridad', async ({ page }) => {
  const respuesta = await page.goto('/')
  expect(respuesta).not.toBeNull()
  expect(respuesta?.status()).toBe(200)

  const cabeceras = respuesta?.headers() ?? {}
  expect(cabeceras['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(cabeceras['content-security-policy']).toContain("object-src 'none'")
  expect(cabeceras['x-content-type-options']).toBe('nosniff')
  expect(cabeceras['referrer-policy']).toBe('strict-origin-when-cross-origin')
  expect(cabeceras['x-powered-by']).toBeUndefined()
})

test('la CSP no bloquea los scripts de Next', async ({ page }) => {
  const violaciones: string[] = []
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' && mensaje.text().includes('Content Security Policy')) {
      violaciones.push(mensaje.text())
    }
  })

  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(violaciones).toEqual([])
})
