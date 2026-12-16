import type { CookieOptions, Response } from 'express'
import { config } from '../config/config.ts'
import { createToken, TOKEN_LIFETIME_SECONDS } from './token.ts'

export const LOGIN_COOKIE = 'token'

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.nodeEnv === 'production',
  }
}

export function setLoginCookie(res: Response, userId: string) {
  res.cookie(LOGIN_COOKIE, createToken(userId), {
    ...cookieOptions(),
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  })
}

export function clearLoginCookie(res: Response) {
  res.clearCookie(LOGIN_COOKIE, cookieOptions())
}
