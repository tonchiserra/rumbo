import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

// Escribe en la base de desarrollo con el script (la publishable key no puede escribir).
function disponibilidad(accion: 'prender' | 'apagar', slug: string) {
  execFileSync('node', ['--env-file-if-exists=.env.db', 'scripts/e2e-disponibilidad.mjs', accion, slug], {
    stdio: 'inherit',
  })
}

test('quien se marca disponible aparece sin recargar, y desaparece al apagarlo', async ({ page }) => {
  disponibilidad('apagar', 'carla-diaz')
  await page.goto('/totoras')

  const disponibles = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(disponibles).toHaveAttribute('data-conexion', 'conectado', { timeout: 15_000 })
  await expect(disponibles.getByText('Carla Díaz')).toHaveCount(0)

  disponibilidad('prender', 'carla-diaz')
  await expect(disponibles.getByRole('link', { name: 'Carla Díaz' })).toBeVisible({ timeout: 15_000 })

  disponibilidad('apagar', 'carla-diaz')
  await expect(disponibles.getByText('Carla Díaz')).toHaveCount(0, { timeout: 15_000 })
})

test('los disponibles del seed figuran con su horario', async ({ page }) => {
  await page.goto('/totoras')
  const disponibles = page.getByRole('region', { name: 'Disponibles ahora' })
  await expect(disponibles.getByRole('link', { name: 'Ana Pérez' })).toBeVisible()
  await expect(disponibles.getByText(/^Disponible hasta las \d{2}:\d{2}/).first()).toBeVisible()
})
