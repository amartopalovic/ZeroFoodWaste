import type {
  ForgotPasswordData,
  LoginData,
  ResetPasswordData,
  SignupData,
} from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as authService from '../services/authService.ts'
import * as passwordResetService from '../services/passwordResetService.ts'
import { clearLoginCookie, setLoginCookie } from '../utils/loginCookie.ts'
import { toUserAnswer } from '../utils/toUserAnswer.ts'

export async function signup(
  req: Request<ParamsDictionary, unknown, SignupData>,
  res: Response,
) {
  const user = await authService.signUp(req.body)
  setLoginCookie(res, user.id)
  res.status(201).json({ user: toUserAnswer(user) })
}

export async function login(
  req: Request<ParamsDictionary, unknown, LoginData>,
  res: Response,
) {
  const user = await authService.logIn(req.body)
  setLoginCookie(res, user.id)
  res.json({ user: toUserAnswer(user) })
}

export function logout(_req: Request, res: Response) {
  clearLoginCookie(res)
  res.status(204).end()
}

export function me(req: Request, res: Response) {
  res.json({ user: toUserAnswer(getCurrentUser(req)) })
}

// The same answer for every email, so it does not reveal which accounts exist.
export async function forgotPassword(
  req: Request<ParamsDictionary, unknown, ForgotPasswordData>,
  res: Response,
) {
  await passwordResetService.sendResetLink(req.body)
  res.json({
    message:
      'If an account with this email exists, we sent a link to reset the password.',
  })
}

export async function resetPassword(
  req: Request<ParamsDictionary, unknown, ResetPasswordData>,
  res: Response,
) {
  await passwordResetService.resetPassword(req.body)
  res.json({ message: 'Your password is changed. Log in with the new one.' })
}
