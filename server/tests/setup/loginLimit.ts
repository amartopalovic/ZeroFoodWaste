import { afterEach } from 'vitest'
import { loginAttempts } from '../../src/middleware/loginLimiter.ts'

// Every test starts with no login attempts counted, so tests cannot block each other.
afterEach(async () => {
  await loginAttempts.resetAll()
})
