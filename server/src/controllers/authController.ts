import type { LoginData, SignupData } from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as authService from '../services/authService.ts'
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
