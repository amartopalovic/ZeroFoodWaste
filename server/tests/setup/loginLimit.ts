import { afterEach } from 'vitest'
import { loginAttempts } from '../../src/middleware/loginLimiter.ts'
import { resetLinkRequests } from '../../src/middleware/resetLinkLimiter.ts'

// Every test starts with no login attempts and no requests for a link counted, so tests
// cannot block each other.
afterEach(async () => {
  await loginAttempts.resetAll()
  await resetLinkRequests.resetAll()
})
