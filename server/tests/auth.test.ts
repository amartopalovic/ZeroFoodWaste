import { NOTIFICATION_SWITCHES, type Role } from '@zfw/shared'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeAll, describe, expect, test } from 'vitest'
import app from '../src/app.ts'
import { config } from '../src/config/config.ts'
import { User } from '../src/models/User.ts'
import { cookieFrom, cookieLine, withoutHash } from './helpers/answers.ts'

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60

const password = 'Password1'
const account = { name: 'Test User', email: 'test@example.com', password }
const volunteer = { ...account, role: 'volunteer' }
const credentials = { email: account.email, password }

async function post(path: string, body?: object, cookie = '') {
  return withoutHash(
    await request(app)
      .post(`/api/auth/${path}`)
      .set('Cookie', cookie)
      .send(body),
  )
}

async function getMe(cookie = '') {
  return withoutHash(
    await request(app).get('/api/auth/me').set('Cookie', cookie),
  )
}

function signToken(userId: string, secret: string, expiresIn: number) {
  return `token=${jwt.sign({}, secret, { subject: userId, expiresIn })}`
}

// The unique email is enforced by a database index, so the index must exist first.
beforeAll(async () => {
  await User.init()
})

describe('POST /api/auth/signup', () => {
  test('ignores a verification status supplied during volunteer signup', async () => {
    const response = await post('signup', {
      ...volunteer,
      verification: 'verified',
    })
    expect(response.body.user.verification).toBe('unverified')
  })
  test.each([
    ['a donator', { role: 'donator', businessName: 'Test Bakery' }],
    ['a volunteer', { role: 'volunteer' }],
    ['a citizen', { role: 'recipient', recipientType: 'citizen' }],
    [
      'an organization',
      {
        role: 'recipient',
        recipientType: 'organization',
        organizationName: 'Test Charity',
      },
    ],
  ])('creates %s and logs them in', async (_description, roleFields) => {
    const response = await post('signup', { ...account, ...roleFields })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: account.name,
        email: account.email,
        ...roleFields,
        ...(roleFields.role === 'volunteer' && { verification: 'unverified' }),
        // A donator starts with a closing time.
        ...(roleFields.role === 'donator' && { closingTime: '21:00' }),
        // Every notification is on.
        notificationPreferences: Object.fromEntries(
          NOTIFICATION_SWITCHES[roleFields.role as Role].map((name) => [
            name,
            true,
          ]),
        ),
      },
    })

    const me = await getMe(cookieFrom(response))
    expect(me.status).toBe(200)
    expect(me.body).toEqual(response.body)
  })

  test('stores the password only as a hash', async () => {
    await post('signup', volunteer)

    const user = await User.findOne().select('+passwordHash').lean()
    expect(JSON.stringify(user)).not.toContain(password)
    expect(await bcrypt.compare(password, user?.passwordHash ?? '')).toBe(true)
  })

  test('refuses an email that already has an account, in any letter case', async () => {
    await post('signup', volunteer)
    const response = await post('signup', {
      ...volunteer,
      email: 'TEST@example.com',
    })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'An account with this email already exists.',
    })
    expect(cookieLine(response)).toBe('')
    expect(await User.countDocuments()).toBe(1)
  })

  test('creates one account when the same email signs up twice at the same moment', async () => {
    const responses = await Promise.all([
      post('signup', volunteer),
      post('signup', volunteer),
    ])

    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 409,
    ])
    expect(await User.countDocuments()).toBe(1)
  })

  test('refuses an invalid body and names the fields', async () => {
    const response = await post('signup', {
      ...volunteer,
      email: 'not-an-email',
      password: 'Passwords',
    })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [
        { field: 'email', message: 'Enter a valid email address.' },
        {
          field: 'password',
          message: 'The password must contain at least one number.',
        },
      ],
    })
    expect(await User.countDocuments()).toBe(0)
  })

  test('refuses a request without a body', async () => {
    expect((await post('signup')).status).toBe(400)
  })

  test('refuses the role admin', async () => {
    const response = await post('signup', { ...account, role: 'admin' })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      {
        field: 'role',
        message: 'Choose a role: donator, recipient or volunteer.',
      },
    ])
    expect(await User.countDocuments()).toBe(0)
  })
})

describe('POST /api/auth/login', () => {
  test('logs in with the right email and password', async () => {
    const signup = await post('signup', volunteer)
    const response = await post('login', credentials)

    expect(response.status).toBe(200)
    expect(response.body).toEqual(signup.body)
    expect((await getMe(cookieFrom(response))).status).toBe(200)
  })

  test('answers a wrong password and an unknown email the same way', async () => {
    await post('signup', volunteer)
    const wrongPassword = await post('login', {
      ...credentials,
      password: 'Password2',
    })
    const unknownEmail = await post('login', {
      ...credentials,
      email: 'nobody@example.com',
    })

    for (const response of [wrongPassword, unknownEmail]) {
      expect(response.status).toBe(401)
      expect(response.body).toEqual({ message: 'Wrong email or password.' })
      expect(cookieLine(response)).toBe('')
    }
  })

  test('refuses a blocked account with its own message', async () => {
    await post('signup', volunteer)
    await User.updateOne({ email: account.email }, { blocked: true })
    const response = await post('login', credentials)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'Your account is blocked. Contact the administrator.',
    })
    expect(cookieLine(response)).toBe('')
  })

  test('does not reveal that an account is blocked when the password is wrong', async () => {
    await post('signup', volunteer)
    await User.updateOne({ email: account.email }, { blocked: true })
    const response = await post('login', {
      ...credentials,
      password: 'Password2',
    })

    expect(response.status).toBe(401)
  })

  test('refuses an invalid body', async () => {
    const response = await post('login', { email: account.email })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      { field: 'password', message: 'Enter your password.' },
    ])
  })
})

describe('the login attempt limit', () => {
  test('answers the 11th attempt with 429', async () => {
    await post('signup', volunteer)
    for (let attempt = 1; attempt <= 10; attempt++) {
      const response = await post('login', {
        ...credentials,
        password: 'Password2',
      })
      expect(response.status).toBe(401)
    }

    // Even the right password has to wait.
    const response = await post('login', credentials)
    expect(response.status).toBe(429)
    expect(response.body).toEqual({
      message: 'Too many login attempts. Try again in 15 minutes.',
    })
  })

  test('starts from zero in the next test', async () => {
    await post('signup', volunteer)

    expect((await post('login', credentials)).status).toBe(200)
  })
})

describe('the login cookie', () => {
  test('is httpOnly, sent only to this site and valid for 7 days', async () => {
    const options = cookieLine(await post('signup', volunteer)).split('; ')

    expect(options).toContain('HttpOnly')
    expect(options).toContain('SameSite=Strict')
    expect(options).toContain(`Max-Age=${SEVEN_DAYS_IN_SECONDS}`)
    expect(options).not.toContain('Secure')
  })

  test('is secure in production', async () => {
    const { nodeEnv } = config
    config.nodeEnv = 'production'
    try {
      const response = await post('signup', volunteer)
      expect(cookieLine(response).split('; ')).toContain('Secure')
    } finally {
      config.nodeEnv = nodeEnv
    }
  })

  test("holds a token with only the user's id and its own dates", async () => {
    const response = await post('signup', volunteer)
    const token = cookieFrom(response).replace('token=', '')
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload

    expect(payload).toEqual({
      sub: response.body.user.id,
      iat: expect.any(Number),
      exp: (payload.iat ?? 0) + SEVEN_DAYS_IN_SECONDS,
    })
  })
})

describe('GET /api/auth/me', () => {
  const notLoggedIn = { message: 'You need to log in.' }

  test('answers the current user with a valid cookie', async () => {
    const signup = await post('signup', volunteer)
    const response = await getMe(cookieFrom(signup))

    expect(response.status).toBe(200)
    expect(response.body).toEqual(signup.body)
  })

  test('answers 401 without a cookie', async () => {
    const response = await getMe()

    expect(response.status).toBe(401)
    expect(response.body).toEqual(notLoggedIn)
  })

  test('answers 401 with a changed token', async () => {
    const signup = await post('signup', volunteer)
    const other = await post('signup', {
      ...volunteer,
      email: 'other@example.com',
    })
    // The other user's id with the first user's signature.
    const [header, , signature] = cookieFrom(signup).split('.')
    const payload = cookieFrom(other).split('.')[1]
    const response = await getMe([header, payload, signature].join('.'))

    expect(response.status).toBe(401)
    expect(response.body).toEqual(notLoggedIn)
  })

  test('answers 401 with a token signed with another secret', async () => {
    const { id } = (await post('signup', volunteer)).body.user
    const response = await getMe(signToken(id, 'another-secret', 60))

    expect(response.status).toBe(401)
  })

  test('answers 401 with an expired token', async () => {
    const { id } = (await post('signup', volunteer)).body.user

    // The same token works while it is valid, so only its date is the problem.
    const valid = await getMe(signToken(id, config.jwtSecret, 60))
    expect(valid.status).toBe(200)
    const expired = await getMe(signToken(id, config.jwtSecret, -60))
    expect(expired.status).toBe(401)
    expect(expired.body).toEqual(notLoggedIn)
  })

  test('answers 401 when the user no longer exists', async () => {
    const cookie = cookieFrom(await post('signup', volunteer))
    await User.deleteMany()

    expect((await getMe(cookie)).status).toBe(401)
  })

  test('answers 403 for a user blocked after logging in', async () => {
    const cookie = cookieFrom(await post('signup', volunteer))
    await User.updateOne({ email: account.email }, { blocked: true })
    const response = await getMe(cookie)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'Your account is blocked. Contact the administrator.',
    })
  })
})

describe('POST /api/auth/logout', () => {
  test('clears the cookie, and me then answers 401', async () => {
    // An agent keeps cookies between requests, as a browser does.
    const browser = request.agent(app)
    withoutHash(await browser.post('/api/auth/signup').send(volunteer))
    expect(withoutHash(await browser.get('/api/auth/me')).status).toBe(200)

    const response = withoutHash(await browser.post('/api/auth/logout'))
    expect(response.status).toBe(204)
    expect(cookieLine(response)).toMatch(/^token=;/)
    expect(withoutHash(await browser.get('/api/auth/me')).status).toBe(401)
  })

  test('answers 401 when nobody is logged in', async () => {
    expect((await post('logout')).status).toBe(401)
  })
})
