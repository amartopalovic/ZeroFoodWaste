import jwt from 'jsonwebtoken'
import { config } from '../config/config.ts'

export const TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60

export function createToken(userId: string) {
  return jwt.sign({}, config.jwtSecret, {
    subject: userId,
    expiresIn: TOKEN_LIFETIME_SECONDS,
  })
}

// Returns the user's id, or undefined when the token is changed, expired or not a token.
export function readToken(token: string) {
  try {
    const payload = jwt.verify(token, config.jwtSecret, {
      algorithms: ['HS256'],
    })
    return typeof payload === 'string' ? undefined : payload.sub
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return undefined
    throw error
  }
}
