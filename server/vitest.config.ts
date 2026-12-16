import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'only-for-tests-not-a-real-secret-0123456789',
    },
    globalSetup: './tests/setup/globalSetup.ts',
    setupFiles: ['./tests/setup/database.ts', './tests/setup/loginLimit.ts'],
    // All test files share one database, so they run one after another.
    fileParallelism: false,
  },
})
