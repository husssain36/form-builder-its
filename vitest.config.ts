import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['shared/**', 'server/**', 'src/**'],
      exclude: ['src/main.tsx'],
      reporter: ['text', 'html'],
    },
  },
})