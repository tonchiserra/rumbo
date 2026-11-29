import { expect, type Page } from '@playwright/test'

/**
 * Opens a public page until `check` passes. The first request after a dashboard change can still get
 * the previous content: with next 16.4.6, once a tag expires, `next start` answers with the route's
 * fallback shell (`/[town]/conductores/[slug]`, `/[town]/viajes`), whose build-time "use cache"
 * entries are not checked against expired tags, while it renders the page again. The next request
 * gets the fresh page. `check` should use short timeouts (a couple of seconds).
 */
export async function gotoUntil(page: Page, path: string, check: () => Promise<void>): Promise<void> {
  await expect(async () => {
    await page.goto(path)
    await check()
  }).toPass({ timeout: 30_000 })
}
