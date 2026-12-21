import type { Role } from '@zfw/shared'
import request from 'supertest'
import { beforeAll, describe, expect, test } from 'vitest'
import app from '../src/app.ts'
import { User } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { createToken } from '../src/utils/token.ts'
import { cookieLine, withoutHash } from './helpers/answers.ts'

const PASSWORD = 'Password1'
const EMAIL = 'test@example.com'
const SARAJEVO = { latitude: 43.8563, longitude: 18.4131 }

const donator = { role: 'donator', businessName: 'Test Bakery' } as const
const citizen = { role: 'recipient', recipientType: 'citizen' } as const
const organization = {
  role: 'recipient',
  recipientType: 'organization',
  organizationName: 'Test Charity',
} as const
const volunteer = { role: 'volunteer' } as const
const admin = { role: 'admin' } as const

// Hashing is slow on purpose, so all users in this file share one hash.
let passwordHash: string
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD)
})

// Creates a user and returns the cookie of their login.
async function logInAs(fields: { role: Role }) {
  const user = await User.create({
    name: 'Test User',
    email: EMAIL,
    passwordHash,
    ...fields,
  })
  return `${LOGIN_COOKIE}=${createToken(user.id)}`
}

async function send(
  method: 'patch' | 'delete',
  path: string,
  body: object,
  cookie = '',
) {
  return withoutHash(
    await request(app)[method](path).set('Cookie', cookie).send(body),
  )
}

const editProfile = (cookie: string, body: object) =>
  send('patch', '/api/users/me', body, cookie)

const changePassword = (cookie: string, body: object) =>
  send('patch', '/api/users/me/password', body, cookie)

const deleteAccount = (cookie: string, body: object) =>
  send('delete', '/api/users/me', body, cookie)

const getMe = async (cookie: string) =>
  withoutHash(await request(app).get('/api/auth/me').set('Cookie', cookie))

const logIn = async (password: string) =>
  withoutHash(
    await request(app).post('/api/auth/login').send({ email: EMAIL, password }),
  )

// The user as the database holds it, with every field.
const storedUser = () => User.findOne().select('+passwordHash').lean()

describe('PATCH /api/users/me', () => {
  const everyone = { name: 'New Name', phone: '+387 (61) 123-456' }

  test.each([
    ['an admin', admin, everyone],
    [
      'a volunteer',
      volunteer,
      {
        ...everyone,
        notificationPreferences: {
          deliveryRequests: false,
          acceptedDeliveries: true,
          sponsoredPackages: false,
        },
      },
    ],
    [
      'a donator',
      donator,
      {
        ...everyone,
        businessName: 'New Bakery',
        closingTime: '19:30',
        address: 'Ferhadija 1, Sarajevo',
        pickupPin: SARAJEVO,
        notificationPreferences: {
          packageReservations: false,
          packageDeliveries: true,
          sponsoredPackages: true,
        },
      },
    ],
    [
      'a citizen',
      citizen,
      {
        ...everyone,
        deliveryAddress: 'Titova 2, Sarajevo',
        deliveryPin: SARAJEVO,
        notificationPreferences: {
          reservationUpdates: true,
          deliveryUpdates: false,
          sponsoredPackages: false,
        },
      },
    ],
    [
      'an organization',
      organization,
      {
        ...everyone,
        organizationName: 'New Charity',
        deliveryAddress: 'Titova 2, Sarajevo',
        deliveryPin: SARAJEVO,
        notificationPreferences: {
          reservationUpdates: false,
          deliveryUpdates: false,
          sponsoredPackages: true,
        },
      },
    ],
  ])('lets %s change all their own fields', async (_who, user, changes) => {
    const cookie = await logInAs(user)
    const response = await editProfile(cookie, changes)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        email: EMAIL,
        ...user,
        ...changes,
        ...(user.role === 'volunteer' && { verification: 'unverified' }),
      },
    })
    expect((await getMe(cookie)).body).toEqual(response.body)
  })

  test('changes only the fields that were sent', async () => {
    const cookie = await logInAs(donator)
    await editProfile(cookie, { phone: '061 123 456', closingTime: '20:00' })
    const response = await editProfile(cookie, { name: 'New Name' })

    expect(response.body.user).toMatchObject({
      name: 'New Name',
      phone: '061 123 456',
      closingTime: '20:00',
      businessName: donator.businessName,
    })
  })

  test('removes an optional text that is sent empty', async () => {
    const cookie = await logInAs(donator)
    await editProfile(cookie, { phone: '061 123 456', address: 'Ferhadija 1' })
    const response = await editProfile(cookie, { phone: '', address: ' ' })

    expect(response.status).toBe(200)
    expect(response.body.user).not.toHaveProperty('phone')
    expect(response.body.user).not.toHaveProperty('address')
    expect(await storedUser()).not.toHaveProperty('phone')
  })

  test('ignores email, role, blocked and everything else a user may not change', async () => {
    const cookie = await logInAs(citizen)
    const before = await storedUser()
    const response = await editProfile(cookie, {
      email: 'other@example.com',
      role: 'admin',
      recipientType: 'organization',
      blocked: true,
      passwordHash: 'changed',
      _id: '000000000000000000000000',
      unknown: 'field',
    })

    expect(response.status).toBe(200)
    expect({ ...(await storedUser()), updatedAt: null }).toEqual({
      ...before,
      updatedAt: null,
    })
  })

  const donatorFields = {
    businessName: 'Not Mine',
    closingTime: '10:00',
    address: 'Not mine',
    pickupPin: SARAJEVO,
  }
  const recipientFields = {
    organizationName: 'Not Mine',
    deliveryAddress: 'Not mine',
    deliveryPin: SARAJEVO,
  }

  test.each([
    [
      'a donator cannot set the fields of a recipient',
      donator,
      recipientFields,
    ],
    ['a recipient cannot set the fields of a donator', citizen, donatorFields],
    [
      'a citizen cannot set an organization name',
      citizen,
      { organizationName: 'Not Mine' },
    ],
    [
      'a volunteer cannot set the fields of either',
      volunteer,
      { ...donatorFields, ...recipientFields },
    ],
  ])('%s', async (_description, user, changes) => {
    const cookie = await logInAs(user)
    const before = (await getMe(cookie)).body
    const response = await editProfile(cookie, changes)

    expect(response.status).toBe(200)
    expect(response.body).toEqual(before)
  })

  const phoneLength = 'A phone number must have 6 to 20 characters.'
  const phoneCharacters =
    'A phone number can contain only digits, spaces, + - ( ).'
  const time = 'Enter a time such as 21:00.'
  const addressLength = 'The address can have at most 200 characters.'
  const latitude = 'The latitude must be between -90 and 90.'
  const longitude = 'The longitude must be between -180 and 180.'
  const noPin = 'Choose a point on the map.'

  test.each([
    [
      'a name that is too short',
      volunteer,
      { name: 'A' },
      'name',
      'Your name must have at least 2 characters.',
    ],
    [
      'a name that is too long',
      volunteer,
      { name: 'a'.repeat(81) },
      'name',
      'Your name can have at most 80 characters.',
    ],
    [
      'a name that is null',
      volunteer,
      { name: null },
      'name',
      'Enter your name.',
    ],
    [
      'a phone that is too short',
      volunteer,
      { phone: '12345' },
      'phone',
      phoneLength,
    ],
    [
      'a phone that is too long',
      volunteer,
      { phone: '1'.repeat(21) },
      'phone',
      phoneLength,
    ],
    [
      'a phone with letters',
      volunteer,
      { phone: '061 abc def' },
      'phone',
      phoneCharacters,
    ],
    [
      'an empty business name',
      donator,
      { businessName: ' ' },
      'businessName',
      'Enter the name of your business.',
    ],
    [
      'a business name that is too long',
      donator,
      { businessName: 'a'.repeat(121) },
      'businessName',
      'The name of your business can have at most 120 characters.',
    ],
    [
      'a closing time of 24:00',
      donator,
      { closingTime: '24:00' },
      'closingTime',
      time,
    ],
    [
      'a closing time with minute 60',
      donator,
      { closingTime: '21:60' },
      'closingTime',
      time,
    ],
    [
      'a closing time without a zero',
      donator,
      { closingTime: '9:00' },
      'closingTime',
      time,
    ],
    [
      'an empty closing time',
      donator,
      { closingTime: '' },
      'closingTime',
      time,
    ],
    [
      'an address that is too long',
      donator,
      { address: 'a'.repeat(201) },
      'address',
      addressLength,
    ],
    [
      'a pickup pin with latitude 90.1',
      donator,
      { pickupPin: { ...SARAJEVO, latitude: 90.1 } },
      'pickupPin.latitude',
      latitude,
    ],
    [
      'a pickup pin with longitude -180.1',
      donator,
      { pickupPin: { ...SARAJEVO, longitude: -180.1 } },
      'pickupPin.longitude',
      longitude,
    ],
    [
      'a pickup pin without a longitude',
      donator,
      { pickupPin: { latitude: 43 } },
      'pickupPin.longitude',
      longitude,
    ],
    [
      'a pickup pin that is not a point',
      donator,
      { pickupPin: 'here' },
      'pickupPin',
      noPin,
    ],
    [
      'an empty organization name',
      organization,
      { organizationName: '' },
      'organizationName',
      'Enter the name of your organization.',
    ],
    [
      'an organization name that is too long',
      organization,
      { organizationName: 'a'.repeat(121) },
      'organizationName',
      'The name of your organization can have at most 120 characters.',
    ],
    [
      'a delivery address that is too long',
      citizen,
      { deliveryAddress: 'a'.repeat(201) },
      'deliveryAddress',
      addressLength,
    ],
    [
      'a delivery pin with latitude -90.1',
      citizen,
      { deliveryPin: { ...SARAJEVO, latitude: -90.1 } },
      'deliveryPin.latitude',
      latitude,
    ],
    [
      'a delivery pin with longitude 180.1',
      citizen,
      { deliveryPin: { ...SARAJEVO, longitude: 180.1 } },
      'deliveryPin.longitude',
      longitude,
    ],
  ])(
    'refuses %s and saves nothing',
    async (_what, user, changes, field, message) => {
      const cookie = await logInAs(user)
      const before = await storedUser()
      // One valid change in the same request must not be saved either.
      const response = await editProfile(cookie, {
        name: 'New Name',
        ...changes,
      })

      expect(response.status).toBe(400)
      expect(response.body).toEqual({
        message: 'Some fields are not valid.',
        errors: [{ field, message }],
      })
      expect(await storedUser()).toEqual(before)
    },
  )
})

describe('the closing time and the pins', () => {
  test('a new donator closes at 21:00, and nobody else has a closing time', async () => {
    const created = await User.create({
      name: 'Test User',
      email: EMAIL,
      passwordHash,
      ...donator,
    })
    const other = await User.create({
      name: 'Test User',
      email: 'other@example.com',
      passwordHash,
      ...citizen,
    })

    expect(created.closingTime).toBe('21:00')
    expect(other.closingTime).toBeUndefined()
  })

  test('a donator from before this field also closes at 21:00', async () => {
    const cookie = await logInAs(donator)
    await User.updateOne({}, { $unset: { closingTime: 1 } })
    expect(await storedUser()).not.toHaveProperty('closingTime')

    expect((await getMe(cookie)).body.user.closingTime).toBe('21:00')
  })

  test('a pin is stored as a GeoJSON point, with the longitude first', async () => {
    const cookie = await logInAs(donator)
    await editProfile(cookie, { pickupPin: SARAJEVO })

    expect((await storedUser())?.pickupPin).toEqual({
      type: 'Point',
      coordinates: [SARAJEVO.longitude, SARAJEVO.latitude],
    })
  })

  test('a pin of 0, 0 and the outermost points are accepted', async () => {
    const cookie = await logInAs(donator)
    for (const pickupPin of [
      { latitude: 0, longitude: 0 },
      { latitude: 90, longitude: 180 },
      { latitude: -90, longitude: -180 },
    ]) {
      const response = await editProfile(cookie, { pickupPin })
      expect(response.body.user.pickupPin).toEqual(pickupPin)
    }
  })
})

describe('PATCH /api/users/me/password', () => {
  const change = { currentPassword: PASSWORD, newPassword: 'NewPassword2' }

  test('changes the password and keeps the user logged in', async () => {
    const cookie = await logInAs(volunteer)
    const response = await changePassword(cookie, change)

    expect(response.status).toBe(204)
    expect((await getMe(cookie)).status).toBe(200)
    expect((await logIn(change.newPassword)).status).toBe(200)
    expect((await logIn(PASSWORD)).status).toBe(401)
    expect(JSON.stringify(await storedUser())).not.toContain(change.newPassword)
  })

  test.each([
    [
      'a wrong current password',
      { ...change, currentPassword: 'Password9' },
      'currentPassword',
      'This is not your current password.',
    ],
    [
      'a missing current password',
      { newPassword: change.newPassword },
      'currentPassword',
      'Enter your current password.',
    ],
    [
      'a weak new password',
      { ...change, newPassword: 'newpassword2' },
      'newPassword',
      'The password must contain at least one capital letter.',
    ],
  ])('refuses %s', async (_what, body, field, message) => {
    const cookie = await logInAs(volunteer)
    const response = await changePassword(cookie, body)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field, message }],
    })
    expect((await logIn(PASSWORD)).status).toBe(200)
  })
})

describe('DELETE /api/users/me', () => {
  test.each([
    ['a donator', donator],
    ['a recipient', citizen],
    ['a volunteer', volunteer],
  ])('removes the account of %s and clears the cookie', async (_who, user) => {
    const cookie = await logInAs(user)
    const response = await deleteAccount(cookie, { password: PASSWORD })

    expect(response.status).toBe(204)
    expect(cookieLine(response)).toMatch(/^token=;/)
    expect(await User.countDocuments()).toBe(0)
    expect((await logIn(PASSWORD)).status).toBe(401)
    // The old cookie, if someone kept it, is worthless too.
    expect((await getMe(cookie)).status).toBe(401)
  })

  test('removes only the account of the logged-in user', async () => {
    await User.create({
      name: 'Other User',
      email: 'other@example.com',
      passwordHash,
      ...volunteer,
    })
    await deleteAccount(await logInAs(volunteer), { password: PASSWORD })

    expect((await User.find()).map((user) => user.email)).toEqual([
      'other@example.com',
    ])
  })

  test.each([
    [
      'a wrong password',
      { password: 'Password9' },
      'This is not your password.',
    ],
    ['a missing password', {}, 'Enter your password.'],
  ])('refuses %s and keeps the account', async (_what, body, message) => {
    const cookie = await logInAs(volunteer)
    const response = await deleteAccount(cookie, body)

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field: 'password', message }],
    })
    expect(cookieLine(response)).toBe('')
    expect((await getMe(cookie)).status).toBe(200)
  })

  test('refuses the admin, even with the right password', async () => {
    const cookie = await logInAs(admin)
    const response = await deleteAccount(cookie, { password: PASSWORD })

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'Your role does not allow this action.',
    })
    expect(await User.countDocuments()).toBe(1)
  })
})

describe('without a login', () => {
  test.each([
    ['patch', '/api/users/me'],
    ['patch', '/api/users/me/password'],
    ['delete', '/api/users/me'],
  ] as const)('%s %s answers 401', async (method, path) => {
    const response = await send(method, path, {})

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ message: 'You need to log in.' })
  })
})
