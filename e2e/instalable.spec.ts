import { expect, test } from '@playwright/test'
import { COLOR_TEMA, LOCALIDAD_POR_DEFECTO } from '../src/lib/config/app'

test('el manifest permite instalar la app y sus íconos son PNG', async ({ request }) => {
  const respuesta = await request.get('/manifest.webmanifest')
  expect(respuesta.ok()).toBe(true)
  const manifest: { display: string; start_url: string; lang: string; icons: { src: string; sizes: string }[] } =
    await respuesta.json()
  expect(manifest).toMatchObject({ display: 'standalone', start_url: `/${LOCALIDAD_POR_DEFECTO}`, lang: 'es-AR' })
  expect(manifest.icons.map((icono) => icono.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))

  for (const icono of manifest.icons) {
    const imagen = await request.get(icono.src)
    expect(imagen.ok()).toBe(true)
    expect(imagen.headers()['content-type']).toBe('image/png')
  }
})

test('las páginas enlazan el manifest y declaran el color del tema', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /\/manifest\.webmanifest/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', COLOR_TEMA)
})
