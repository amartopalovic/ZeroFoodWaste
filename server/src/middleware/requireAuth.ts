import type { Request, RequestHandler } from 'express'
import { User } from '../models/User.ts'
import { BLOCKED_MESSAGE } from '../services/authService.ts'
import { AppError } from '../utils/AppError.ts'
import { LOGIN_COOKIE } from '../utils/loginCookie.ts'
import { readToken } from '../utils/token.ts'

// Lets only logged-in users through. The user is loaded on every request, so blocking or
// deleting an account takes effect immediately.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const token: unknown = req.cookies[LOGIN_COOKIE]
  const userId = typeof token === 'string' ? readToken(token) : undefined
  const user = userId ? await User.findById(userId) : null

  if (!user) throw new AppError(401, 'You need to log in.')
  if (user.blocked) throw new AppError(403, BLOCKED_MESSAGE)

  req.user = user
  next()
}

// The logged-in user, for controllers behind requireAuth.
export function getCurrentUser(req: Request) {
  if (!req.user) throw new Error('This route is missing requireAuth.')
  return req.user
}
