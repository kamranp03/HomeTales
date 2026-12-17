import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['{apps,packages}/*/src/**/*.test.ts', 'services/src/**/*.test.ts', 'infra/lib/**/*.test.ts'],
  },
})
