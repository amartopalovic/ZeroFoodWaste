import type { Role } from '@zfw/shared'
import type { RequestHandler } from 'express'
import { AppError } from '../utils/AppError.ts'
import { getCurrentUser } from './requireAuth.ts'

// Lets only the given roles through. It always comes after requireAuth.
export function requireRole(...roles: [Role, ...Role[]]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(getCurrentUser(req).role)) {
      throw new AppError(403, 'Your role does not allow this action.')
    }
    next()
  }
}
