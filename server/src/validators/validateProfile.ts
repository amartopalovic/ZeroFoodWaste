import { getProfileSchema, type ProfileData } from '@zfw/shared'
import type { RequestHandler } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'

// Checks a profile update with the rules for the logged-in user's own role, and drops every
// field that this role may not edit. It always comes after requireAuth.
export const validateProfile: RequestHandler<
  ParamsDictionary,
  unknown,
  ProfileData
> = (req, _res, next) => {
  req.body = getProfileSchema(getCurrentUser(req)).parse(req.body ?? {})
  next()
}
