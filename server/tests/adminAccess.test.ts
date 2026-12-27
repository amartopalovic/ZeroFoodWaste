import { ROLES, type Role } from '@zfw/shared'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeAll, beforeEach, describe, expect, test } from 'vitest'
import app from '../src/app.ts'
import { config } from '../src/config/config.ts'
import { Package } from '../src/models/Package.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import adminRoutes from '../src/routes/adminRoutes.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { cookieLine, withoutHash } from './helpers/answers.ts'

// Nobody can become the admin or use what belongs to the admin. The rest of the admin's
// rules are in adminUsers.test.ts and adminPackages.test.ts.

const NOT_LOGGED_IN = { message: 'You need to log in.' }
const WRONG_ROLE = { message: 'Your role does not allow this action.' }

const donator = { role: 'donator', businessName: 'Test Bakery' }
const citizen = { role: 'recipient', recipientType: 'citizen' }
const organization = {
  role: 'recipient',
  recipientType: 'organization',
  organizationName: 'Test Charity',
}
const volunteer = { role: 'volunteer' }

let admin: UserDocument
beforeAll(async () => {
  await User.init()
})
beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'The Admin' })
})

let userNumber = 0
const createUser = (fields: object) =>
  User.create({
    name: 'Test User',
    email: `user${++userNumber}@example.com`,
    passwordHash: 'not-a-real-hash',
    ...fields,
  })

type Method = 'get' | 'post' | 'patch' | 'delete'

async function send(
  token: string | undefined,
  method: Method,
  path: string,
  body?: object,
) {
  const call = request(app)[method](`/api${path}`)
  if (token) call.set('Cookie', `${LOGIN_COOKIE}=${token}`)
  return withoutHash(await call.send(body))
}

// Everything that the database holds about the users and the packages
const everything = async () => ({
  users: await User.find().select('+passwordHash').sort({ _id: 1 }).lean(),
  packages: await Package.find().sort({ _id: 1 }).lean(),
})

describe('signing up as an admin', () => {
  const account = {
    name: 'Test User',
    email: 'new@example.com',
    password: 'Password1',
  }

  test.each([
    ['with the fields of a donator', { ...donator, role: 'admin' }],
    ['with the fields of a citizen', { ...citizen, role: 'admin' }],
    ['with the fields of an organization', { ...organization, role: 'admin' }],
    ['in capital letters', { role: 'ADMIN' }],
    ['with spaces', { role: ' admin ' }],
    ['in a list', { role: ['admin'] }],
    ['in a list with an allowed role', { role: ['volunteer', 'admin'] }],
    ['in an object', { role: { $eq: 'admin' } }],
  ])('is refused %s', async (_description, fields) => {
    const before = await everything()
    const response = await send(undefined, 'post', '/auth/signup', {
      ...account,
      ...fields,
    })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      {
        field: 'role',
        message: 'Choose a role: donator, recipient or volunteer.',
      },
    ])
    expect(cookieLine(response)).toBe('')
    expect(await everything()).toEqual(before)
  })
})

describe('PATCH /api/users/me', () => {
  const phone = '061 123 456'

  test.each([
    ['a donator', donator],
    ['a citizen', citizen],
    ['an organization', organization],
    ['a volunteer who never applied', volunteer],
    ['a pending volunteer', { ...volunteer, verification: 'pending' }],
    ['a rejected volunteer', { ...volunteer, verification: 'rejected' }],
    ['a suspended volunteer', { ...volunteer, verification: 'suspended' }],
  ])(
    'does not change the role, the block or the verification of %s',
    async (_who, fields) => {
      const user = await createUser(fields)
      const token = createToken(user.id)
      const before = await User.findById(user._id).lean()
      const forbidden = {
        role: 'admin',
        blocked: true,
        verification: 'verified',
      }
      const response = await send(token, 'patch', '/users/me', {
        ...forbidden,
        $set: forbidden,
        // The one allowed change, which shows that the request was really carried out
        phone,
      })

      expect(response.status).toBe(200)
      expect(response.body.user.role).toBe(fields.role)
      expect(await User.findById(user._id).lean()).toEqual({
        ...before,
        phone,
        updatedAt: expect.any(Date),
      })
      const list = await send(token, 'get', '/admin/users')
      expect(list.status).toBe(403)
    },
  )
})

describe('PATCH /api/admin/users/:id', () => {
  const phone = '061 123 456'

  test.each([
    ['a donator', donator],
    ['a citizen', citizen],
    ['an organization', organization],
    ['a volunteer', volunteer],
    ['an admin', { role: 'admin' }],
  ])(
    'does not change the role of %s to any other role',
    async (_who, fields) => {
      const user = await createUser(fields)
      const before = await User.findById(user._id).lean()

      for (const role of ROLES.filter((other) => other !== fields.role)) {
        const response = await send(
          createToken(admin.id),
          'patch',
          `/admin/users/${user.id}`,
          { role, phone },
        )

        expect(response.status).toBe(200)
        expect(response.body.user.role).toBe(fields.role)
        expect(await User.findById(user._id).lean()).toEqual({
          ...before,
          phone,
          updatedAt: expect.any(Date),
        })
      }
    },
  )
})

describe('the routes of the admin', () => {
  type Target = { user: UserDocument; packageId: string }
  type AdminRoute = {
    method: Method
    path: string
    // The path and the body of a request that the admin may make
    to?: (target: Target) => string
    body?: (target: Target) => object
  }

  const routes: AdminRoute[] = [
    { method: 'get', path: '/users' },
    {
      method: 'patch',
      path: '/users/:id',
      to: ({ user }) => `/users/${user.id}`,
      body: () => ({ blocked: true }),
    },
    { method: 'get', path: '/packages' },
    {
      method: 'delete',
      path: '/packages/:id',
      to: ({ packageId }) => `/packages/${packageId}`,
    },
    { method: 'get', path: '/stats' },
    {
      method: 'patch',
      path: '/users/:id/verification',
      to: ({ user }) => `/users/${user.id}/verification`,
      body: ({ user }) => ({ action: 'approve', checkedName: user.name }),
    },
  ]

  // A volunteer who waits for the review, and an announced package
  async function createTarget(): Promise<Target> {
    const user = await createUser({ ...volunteer, verification: 'pending' })
    const owner = await createUser(donator)
    const item = await Package.create({
      donator: owner._id,
      title: 'Bread bag',
      category: 'bakery',
      priceType: 'free',
      price: 0,
      pickupUntil: new Date(Date.now() + 60 * 60 * 1000),
      businessName: 'Test Bakery',
      pickupPin: toPoint({ latitude: 43.8563, longitude: 18.4131 }),
    })
    return { user, packageId: item.id }
  }

  const call = (
    token: string | undefined,
    { method, path, to, body }: AdminRoute,
    target: Target,
  ) => send(token, method, `/admin${to?.(target) ?? path}`, body?.(target))

  // Calls every route and expects the same refusal from each, with nothing changed.
  async function expectRefusals(
    token: string | undefined,
    status: number,
    answer: object,
  ) {
    const target = await createTarget()
    const before = await everything()
    for (const route of routes) {
      const response = await call(token, route, target)
      const name = `${route.method} ${route.path}`
      expect([name, response.status, response.body]).toEqual([
        name,
        status,
        answer,
      ])
    }
    expect(await everything()).toEqual(before)
  }

  // Read from the router, so that a new route cannot be forgotten in the list above.
  test('are all in the list of this test', () => {
    const registered = adminRoutes.stack.flatMap(({ route }) =>
      route
        ? [...new Set(route.stack.map(({ method }) => method))].map(
            (method) => `${method} ${route.path}`,
          )
        : [],
    )

    expect(registered.sort()).toEqual(
      routes.map(({ method, path }) => `${method} ${path}`).sort(),
    )
  })

  // Without this, a wrong address in the list would also be "refused".
  test.each(routes)('$method $path works for the admin', async (route) => {
    const response = await call(
      createToken(admin.id),
      route,
      await createTarget(),
    )

    expect(response.status).toBe(route.method === 'delete' ? 204 : 200)
  })

  test('answer 401 when nobody is logged in', async () => {
    await expectRefusals(undefined, 401, NOT_LOGGED_IN)
  })

  test.each(
    ROLES.filter((role): role is Exclude<Role, 'admin'> => role !== 'admin'),
  )('answer 403 for a %s', async (role) => {
    const user = await createUser({
      role,
      ...(role === 'volunteer' && { verification: 'verified' }),
    })

    await expectRefusals(createToken(user.id), 403, WRONG_ROLE)
  })

  describe("with a token that has the admin's id", () => {
    const sign = (secret: string, options: jwt.SignOptions) =>
      jwt.sign({}, secret, { subject: admin.id, ...options })

    test('work while it is valid', async () => {
      const token = sign(config.jwtSecret, { expiresIn: 60 })

      expect((await send(token, 'get', '/admin/users')).status).toBe(200)
    })

    test.each([
      [
        'signed with another secret',
        () => sign('another-secret-0123456789-0123456789', { expiresIn: 60 }),
      ],
      ['expired', () => sign(config.jwtSecret, { expiresIn: -60 })],
      ['not signed', () => sign('', { expiresIn: 60, algorithm: 'none' })],
    ])('answer 401 when it is %s', async (_description, createBadToken) => {
      await expectRefusals(createBadToken(), 401, NOT_LOGGED_IN)
    })
  })
})
