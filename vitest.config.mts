import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
    environment: 'node',
    // UTC on purpose: if some code accidentally uses the machine's local time, the tests catch it.
    env: { TZ: 'UTC' },
  },
})
