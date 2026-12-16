import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
    globalSetup: './tests/setup/globalSetup.ts',
    setupFiles: './tests/setup/database.ts',
    // All test files share one database, so they run one after another.
    fileParallelism: false,
  },
})
