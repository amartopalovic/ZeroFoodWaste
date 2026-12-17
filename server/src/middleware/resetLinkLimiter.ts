import { MemoryStore, rateLimit } from 'express-rate-limit'
import { AppError } from '../utils/AppError.ts'

// Counts the requests per address. Exported so that the tests can start from zero.
export const resetLinkRequests = new MemoryStore()

export const resetLinkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  store: resetLinkRequests,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: () => {
    throw new AppError(
      429,
      'Too many requests for a link. Try again in 15 minutes.',
    )
  },
})
