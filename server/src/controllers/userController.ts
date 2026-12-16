import type {
  AccountDeletionData,
  PasswordChangeData,
  ProfileData,
} from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as userService from '../services/userService.ts'
import { clearLoginCookie } from '../utils/loginCookie.ts'
import { toUserAnswer } from '../utils/toUserAnswer.ts'

export async function updateMe(
  req: Request<ParamsDictionary, unknown, ProfileData>,
  res: Response,
) {
  const user = await userService.updateProfile(getCurrentUser(req), req.body)
  res.json({ user: toUserAnswer(user) })
}

export async function changeMyPassword(
  req: Request<ParamsDictionary, unknown, PasswordChangeData>,
  res: Response,
) {
  await userService.changePassword(getCurrentUser(req), req.body)
  res.status(204).end()
}

export async function deleteMe(
  req: Request<ParamsDictionary, unknown, AccountDeletionData>,
  res: Response,
) {
  await userService.deleteAccount(getCurrentUser(req), req.body)
  clearLoginCookie(res)
  res.status(204).end()
}
