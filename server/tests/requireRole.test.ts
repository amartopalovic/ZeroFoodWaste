import type { Role } from '@zfw/shared'
import cookieParser from 'cookie-parser'
import express from 'express'
import request from 'supertest'
import { describe, expect, test } from 'vitest'
import { errorHandler } from '../src/middleware/errorHandler.ts'
import { requireAuth } from '../src/middleware/requireAuth.ts'
import { requireRole } from '../src/middleware/requireRole.ts'
import { User } from '../src/models/User.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { createToken } from '../src/utils/token.ts'

// No real route is limited to roles yet, so a small app with the real middleware is.
const limitedApp = express()
limitedApp.use(cookieParser())
limitedApp.get(
  '/limited',
  requireAuth,
  requireRole('donator', 'admin'),
  (_req, res) => {
    res.json({ message: 'You are in.' })
  },
)
limitedApp.use(errorHandler)

async function visitAs(role: Role) {
  const user = await User.create({
    name: 'Test User',
    email: `${role}@example.com`,
    passwordHash: 'not-a-real-hash',
    role,
  })
  return request(limitedApp)
    .get('/limited')
    .set('Cookie', `${LOGIN_COOKIE}=${createToken(user.id)}`)
}

describe('a route limited to donators and admins', () => {
  test.each(['donator', 'admin'] as const)(
    'lets a %s through',
    async (role) => {
      const response = await visitAs(role)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ message: 'You are in.' })
    },
  )

  test.each(['recipient', 'volunteer'] as const)(
    'answers 403 for a %s',
    async (role) => {
      const response = await visitAs(role)

      expect(response.status).toBe(403)
      expect(response.body).toEqual({
        message: 'Your role does not allow this action.',
      })
    },
  )

  test('answers 401 when nobody is logged in', async () => {
    const response = await request(limitedApp).get('/limited')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ message: 'You need to log in.' })
  })
})
