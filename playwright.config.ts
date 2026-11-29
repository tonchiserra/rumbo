import { defineConfig, devices } from '@playwright/test'

const PUERTO = 3100
const baseURL = `http://localhost:${PUERTO}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL, trace: 'on-first-retry' },
  // Mobile first: los E2E corren en un celular emulado.
  projects: [{ name: 'movil', use: { ...devices['Pixel 7'] } }],
  webServer: {
    // Se prueba contra el build de producción, como recomienda la guía de Next.
    command: `pnpm build && pnpm start --port ${PUERTO}`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
  },
})
