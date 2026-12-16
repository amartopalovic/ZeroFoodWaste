import { MemoryStore, rateLimit } from 'express-rate-limit'
import { AppError } from '../utils/AppError.ts'

// Counts the attempts per address. Exported so that the tests can start from zero.
export const loginAttempts = new MemoryStore()

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  store: loginAttempts,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new AppError(429, 'Too many login attempts. Try again in 15 minutes.')
  },
})
