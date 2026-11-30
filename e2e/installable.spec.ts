import { expect, test } from '@playwright/test'
import { DEFAULT_TOWN, THEME_COLOR } from '../src/lib/config/app'

test('the manifest makes the app installable and its icons are PNG', async ({ request }) => {
  const response = await request.get('/manifest.webmanifest')
  expect(response.ok()).toBe(true)
  const manifest: { display: string; start_url: string; lang: string; icons: { src: string; sizes: string }[] } =
    await response.json()
  expect(manifest).toMatchObject({ display: 'standalone', start_url: `/${DEFAULT_TOWN}`, lang: 'es-AR' })
  expect(manifest.icons.map((icon) => icon.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))

  for (const icon of manifest.icons) {
    const image = await request.get(icon.src)
    expect(image.ok()).toBe(true)
    expect(image.headers()['content-type']).toBe('image/png')
  }
})

test('pages link the manifest and declare the theme color', async ({ page }) => {
  await page.goto('/totoras')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', /\/manifest\.webmanifest/)
  // One theme color per scheme; the light one is the page background of the light theme.
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')).toHaveAttribute(
    'content',
    THEME_COLOR,
  )
})
