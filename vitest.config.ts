import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['tests/v8/*.spec.ts'], environment: 'node', testTimeout: 30000, hookTimeout: 30000 },
})
