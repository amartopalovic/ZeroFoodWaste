import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'only-for-tests-not-a-real-secret-0123456789',
      // So that the results do not depend on what server/.env says
      WEBSITE_URL: 'http://website.test',
      SMTP_HOST: '',
      SMTP_PORT: '',
      SMTP_USER: '',
      SMTP_PASSWORD: '',
      MAIL_FROM: '',
      VITE_GOOGLE_MAPS_API_KEY: '',
    },
    globalSetup: './tests/setup/globalSetup.ts',
    setupFiles: ['./tests/setup/database.ts', './tests/setup/loginLimit.ts'],
    // All test files share one database, so they run one after another.
    fileParallelism: false,
  },
})
