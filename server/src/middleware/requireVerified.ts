import type { RequestHandler } from 'express'
import { AppError } from '../utils/AppError.ts'
import { getCurrentUser } from './requireAuth.ts'

export const requireVerified: RequestHandler = (req, _res, next) => {
  if (getCurrentUser(req).verification !== 'verified')
    throw new AppError(403, 'Volunteer verification is required.')
  next()
}
