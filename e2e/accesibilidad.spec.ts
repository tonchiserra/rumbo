import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const RUTAS = [
  '/totoras',
  '/totoras/guardias',
  '/totoras/conductores',
  '/totoras/conductores/ana-perez',
  '/totoras/viajes',
  '/totoras/tarifas',
  '/totoras/conductores/no-existe',
]

for (const ruta of RUTAS) {
  test(`${ruta} no tiene problemas de accesibilidad detectables (WCAG 2.2 AA)`, async ({ page }) => {
    await page.goto(ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    // Esperar a que terminen de llegar los huecos dinámicos (guardia, disponibles, viajes).
    await page.waitForLoadState('networkidle')

    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze()
    expect(resultado.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length} nodos)`)).toEqual([])
  })
}
