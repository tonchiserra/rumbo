import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // UTC a propósito: si algún código usa la hora local de la máquina sin querer, los tests lo detectan.
    env: { TZ: 'UTC' },
  },
})
