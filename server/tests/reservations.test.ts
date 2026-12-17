import type { PackageStatus } from '@zfw/shared'
import request from 'supertest'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { Package, type PackageDocument } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PASSWORD = 'Password1'
const UNKNOWN_ID = '000000000000000000000000'
const BUSINESS_PHONE = '+387 33 111 222'
const RECIPIENT_PHONE = '+387 61 333 444'

const HAS_ACTIVE =
  'You already have an active reservation. Collect or cancel it first.'
const SAME_DAY = 'You can take one package per business per day.'
const UNAVAILABLE = 'This package is no longer available.'

const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000)

// Hashing is slow on purpose, so all users in this file share one hash. The unique indexes
// must exist before the tests about two requests at the same moment.
let passwordHash: string
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD)
  await Reservation.init()
})

afterEach(() => {
  vi.useRealTimers()
})

// Only the clock is changed. Everything that waits still works.
const setTime = (time: string) =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(time) })

let userNumber = 0
const createUser = (fields: object) =>
  User.create({
    name: 'Test User',
    email: `user${++userNumber}@example.com`,
    passwordHash,
    ...fields,
  })

const createDonator = (fields: object = {}) =>
  createUser({
    role: 'donator',
    businessName: 'Test Bakery',
    phone: BUSINESS_PHONE,
    ...fields,
  })
const createRecipient = (fields: object = {}) =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    name: 'Test Recipient',
    phone: RECIPIENT_PHONE,
    ...fields,
  })
const createVolunteer = () => createUser({ role: 'volunteer' })
const createAdmin = () => createUser({ role: 'admin' })

const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    donator: donator._id,
    title: 'Bread and pastries',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: inHours(2),
    businessName: 'Test Bakery',
    pickupPin: toPoint({ latitude: 43.8563, longitude: 18.4131 }),
    ...fields,
  })

async function send(
  user: UserDocument | null,
  method: 'get' | 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  const cookie = user ? `${LOGIN_COOKIE}=${createToken(user.id)}` : ''
  return withoutHash(
    await request(app)[method](path).set('Cookie', cookie).send(body),
  )
}

const reserve = (user: UserDocument, item: PackageDocument) =>
  send(user, 'post', `/api/packages/${item.id}/reservation`)
const cancelReservation = (user: UserDocument, id: string) =>
  send(user, 'post', `/api/reservations/${id}/cancel`)
const setStatus = (user: UserDocument, item: PackageDocument, status: string) =>
  send(user, 'patch', `/api/packages/${item.id}/status`, { status })
const confirm = (user: UserDocument, id: string, pickupCode: unknown) =>
  send(user, 'post', `/api/reservations/${id}/confirm-pickup`, { pickupCode })
const getPackage = (user: UserDocument, item: PackageDocument) =>
  send(user, 'get', `/api/packages/${item.id}`)
const deleteAccount = (user: UserDocument) =>
  send(user, 'delete', '/api/users/me', { password: PASSWORD })

const statusOf = async (item: PackageDocument) =>
  (await Package.findById(item._id))?.status
const storedReservation = (id: string) =>
  Reservation.findById(id).select('+pickupCode').orFail()

// A donator whose package a recipient has reserved, and how far it is already.
async function setUpReserved(status: 'reserved' | 'preparing' | 'ready') {
  const donator = await createDonator()
  const recipient = await createRecipient()
  const item = await createPackage(donator)
  const { id, pickupCode } = (await reserve(recipient, item)).body.reservation
  if (status !== 'reserved') await setStatus(donator, item, status)
  expect(await statusOf(item)).toBe(status)
  return { donator, recipient, item, id, pickupCode } as {
    donator: UserDocument
    recipient: UserDocument
    item: PackageDocument
    id: string
    pickupCode: string
  }
}

// A code that is certainly not the right one
const otherCode = (code: string) => (code === '1111' ? '2222' : '1111')

// Reserves a package and collects it.
async function takePackage(
  recipient: UserDocument,
  donator: UserDocument,
  item: PackageDocument,
) {
  const { id, pickupCode } = (await reserve(recipient, item)).body.reservation
  expect((await confirm(donator, id, pickupCode)).status).toBe(200)
}

describe('POST /api/packages/:id/reservation', () => {
  test('reserves the package and answers with the pickup code', async () => {
    const recipient = await createRecipient()
    const item = await createPackage(await createDonator())
    const response = await reserve(recipient, item)

    expect(response.status).toBe(201)
    expect(response.body.reservation).toEqual({
      id: expect.any(String),
      method: 'collect',
      status: 'reserved',
      statusHistory: [{ status: 'reserved', at: expect.any(String) }],
      pickupCode: expect.stringMatching(/^[0-9]{4}$/),
      businessPhone: BUSINESS_PHONE,
      createdAt: expect.any(String),
      package: expect.objectContaining({ id: item.id, status: 'reserved' }),
    })
    const list = await send(recipient, 'get', '/api/packages')
    expect(list.body).toEqual({ packages: [] })
  })

  test('refuses a recipient who already has an active reservation', async () => {
    const recipient = await createRecipient()
    await reserve(recipient, await createPackage(await createDonator()))
    const second = await createPackage(await createDonator())
    const response = await reserve(recipient, second)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: HAS_ACTIVE })
    expect(await statusOf(second)).toBe('announced')
  })

  test.each<PackageStatus>([
    'reserved',
    'preparing',
    'ready',
    'pickedUp',
    'cancelled',
    'expired',
  ])('refuses a package that is %s', async (status) => {
    const item = await createPackage(await createDonator(), { status })
    const response = await reserve(await createRecipient(), item)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: UNAVAILABLE })
    expect(await statusOf(item)).toBe(status)
    expect(await Reservation.countDocuments()).toBe(0)
  })

  test('refuses an announced package past its deadline', async () => {
    const item = await createPackage(await createDonator(), {
      pickupUntil: inHours(-0.01),
    })
    const response = await reserve(await createRecipient(), item)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: UNAVAILABLE })
    expect(await Reservation.countDocuments()).toBe(0)
  })

  test.each([
    ['a donator', createDonator],
    ['a volunteer', createVolunteer],
    ['the admin', createAdmin],
  ])('refuses %s', async (_who, create) => {
    const item = await createPackage(await createDonator())

    expect((await reserve(await create(), item)).status).toBe(403)
    expect(await statusOf(item)).toBe('announced')
  })

  test.each([UNKNOWN_ID, 'not-an-id'])('answers 404 for %s', async (id) => {
    const path = `/api/packages/${id}/reservation`
    const response = await send(await createRecipient(), 'post', path)

    expect(response.status).toBe(404)
  })

  test('only one of several recipients at the same moment succeeds', async () => {
    const item = await createPackage(await createDonator())
    const recipients = await Promise.all(
      Array.from({ length: 6 }, () => createRecipient()),
    )
    const responses = await Promise.all(
      recipients.map((recipient) => reserve(recipient, item)),
    )

    const refused = responses.filter(({ status }) => status !== 201)
    expect(refused).toHaveLength(5)
    for (const { status, body } of refused) {
      expect(status).toBe(409)
      expect(body).toEqual({ message: UNAVAILABLE })
    }
    expect(await Reservation.countDocuments()).toBe(1)
    expect(await statusOf(item)).toBe('reserved')
  })

  test('one recipient reserving several packages at the same moment gets one', async () => {
    const recipient = await createRecipient()
    const items = await Promise.all(
      Array.from({ length: 6 }, async () =>
        createPackage(await createDonator()),
      ),
    )
    const responses = await Promise.all(
      items.map((item) => reserve(recipient, item)),
    )

    const refused = responses.filter(({ status }) => status !== 201)
    expect(refused).toHaveLength(5)
    for (const { status, body } of refused) {
      expect(status).toBe(409)
      expect(body).toEqual({ message: HAS_ACTIVE })
    }
    expect(await Reservation.countDocuments()).toBe(1)
    // The other packages are still there for others.
    expect(await Package.countDocuments({ status: 'reserved' })).toBe(1)
    expect(await Package.countDocuments({ status: 'announced' })).toBe(5)
  })

  test('one recipient reserving the same package twice at the same moment gets it once', async () => {
    const recipient = await createRecipient()
    const item = await createPackage(await createDonator())
    const responses = await Promise.all([
      reserve(recipient, item),
      reserve(recipient, item),
    ])

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409])
    expect(await Reservation.countDocuments()).toBe(1)
    expect(await statusOf(item)).toBe('reserved')
  })
})

describe('one package per business per day', () => {
  test('refuses a second package from the same business on the same day', async () => {
    const [recipient, donator] = [
      await createRecipient(),
      await createDonator(),
    ]
    setTime('2026-12-17T12:00:00Z')
    await takePackage(recipient, donator, await createPackage(donator))
    const second = await createPackage(donator)
    const response = await reserve(recipient, second)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: SAME_DAY })
    expect(await statusOf(second)).toBe('announced')
  })

  test('allows another business once the first package is picked up', async () => {
    const [recipient, donator] = [
      await createRecipient(),
      await createDonator(),
    ]
    await takePackage(recipient, donator, await createPackage(donator))
    const other = await createPackage(await createDonator())

    expect((await reserve(recipient, other)).status).toBe(201)
  })

  test('limits each recipient on their own', async () => {
    const donator = await createDonator()
    const first = await createPackage(donator)
    await takePackage(await createRecipient(), donator, first)
    const second = await createPackage(donator)

    expect((await reserve(await createRecipient(), second)).status).toBe(201)
  })

  test.each([
    // In winter Sarajevo is one hour ahead of UTC, in summer two.
    ['winter', '2026-12-17T22:30:00Z', '2026-12-17T23:30:00Z'],
    ['summer', '2026-07-17T21:30:00Z', '2026-07-17T22:30:00Z'],
  ])(
    'allows the next calendar day in Sarajevo, in %s',
    async (_season, beforeMidnight, afterMidnight) => {
      const [recipient, donator] = [
        await createRecipient(),
        await createDonator(),
      ]
      setTime(beforeMidnight)
      await takePackage(recipient, donator, await createPackage(donator))
      setTime(afterMidnight)

      const response = await reserve(recipient, await createPackage(donator))
      expect(response.status).toBe(201)
    },
  )

  test('midnight in another time zone does not start a new day', async () => {
    const [recipient, donator] = [
      await createRecipient(),
      await createDonator(),
    ]
    setTime('2026-12-17T23:30:00Z')
    await takePackage(recipient, donator, await createPackage(donator))
    setTime('2026-12-18T00:30:00Z')

    const response = await reserve(recipient, await createPackage(donator))
    expect(response.body).toEqual({ message: SAME_DAY })
  })

  test('does not count a cancelled reservation', async () => {
    const { recipient, donator, id } = await setUpReserved('reserved')
    await cancelReservation(recipient, id)
    const second = await createPackage(donator)

    expect((await reserve(recipient, second)).status).toBe(201)
  })
})

describe('GET /api/reservations/mine', () => {
  test("lists only the recipient's own reservations, newest first", async () => {
    const { recipient, item, id } = await setUpReserved('reserved')
    await cancelReservation(recipient, id)
    const second = await createPackage(await createDonator())
    await reserve(recipient, second)
    await setUpReserved('reserved')
    const response = await send(recipient, 'get', '/api/reservations/mine')

    expect(response.status).toBe(200)
    expect(response.body.reservations).toEqual([
      expect.objectContaining({
        status: 'reserved',
        pickupCode: expect.stringMatching(/^[0-9]{4}$/),
        businessPhone: BUSINESS_PHONE,
        package: expect.objectContaining({ id: second.id, status: 'reserved' }),
      }),
      expect.objectContaining({
        id,
        status: 'cancelled',
        cancelledBy: 'recipient',
        package: expect.objectContaining({ id: item.id, status: 'announced' }),
      }),
    ])
    // A cancelled reservation has no use for these two.
    expect(response.body.reservations[1]).not.toHaveProperty('pickupCode')
    expect(response.body.reservations[1]).not.toHaveProperty('businessPhone')
  })

  test('refuses everyone who is not a recipient', async () => {
    for (const create of [createDonator, createVolunteer, createAdmin]) {
      const path = '/api/reservations/mine'
      expect((await send(await create(), 'get', path)).status).toBe(403)
    }
  })
})

describe('POST /api/reservations/:id/cancel', () => {
  test.each(['reserved', 'preparing'] as const)(
    'is possible while %s, and the package is available again',
    async (status) => {
      const { recipient, item, id } = await setUpReserved(status)
      const response = await cancelReservation(recipient, id)

      expect(response.status).toBe(200)
      expect(response.body.reservation).toMatchObject({
        id,
        status: 'cancelled',
        cancelledBy: 'recipient',
        package: { id: item.id, status: 'announced' },
      })
      const list = await send(recipient, 'get', '/api/packages')
      expect(list.body.packages).toHaveLength(1)
      expect((await reserve(await createRecipient(), item)).status).toBe(201)
    },
  )

  test('is refused once the package is ready', async () => {
    const { recipient, item, id } = await setUpReserved('ready')
    const response = await cancelReservation(recipient, id)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This reservation can no longer be cancelled.',
    })
    expect(await statusOf(item)).toBe('ready')
    expect((await storedReservation(id)).status).toBe('ready')
  })

  test('is refused for a reservation that is already cancelled', async () => {
    const { recipient, item, id } = await setUpReserved('reserved')
    await cancelReservation(recipient, id)
    await reserve(await createRecipient(), item)

    expect((await cancelReservation(recipient, id)).status).toBe(409)
    // The package now belongs to the other recipient.
    expect(await statusOf(item)).toBe('reserved')
  })

  test('is refused for another recipient and for other roles', async () => {
    const { donator, item, id } = await setUpReserved('reserved')
    const others = [await createRecipient(), donator, await createAdmin()]
    for (const user of others) {
      expect((await cancelReservation(user, id)).status).toBe(403)
    }
    expect(await statusOf(item)).toBe('reserved')
  })

  test('a package past its deadline expires instead of returning to the list', async () => {
    const { recipient, item, id } = await setUpReserved('reserved')
    await Package.updateOne({ _id: item._id }, { pickupUntil: inHours(-1) })

    expect((await cancelReservation(recipient, id)).status).toBe(200)
    expect(await statusOf(item)).toBe('expired')
    const list = await send(recipient, 'get', '/api/packages')
    expect(list.body).toEqual({ packages: [] })
  })

  test.each([UNKNOWN_ID, 'not-an-id'])('answers 404 for %s', async (id) => {
    const response = await cancelReservation(await createRecipient(), id)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({
      message: 'This reservation does not exist.',
    })
  })
})

describe('PATCH /api/packages/:id/status', () => {
  test.each([
    ['reserved', 'preparing'],
    ['reserved', 'ready'],
    ['preparing', 'ready'],
  ] as const)('changes %s to %s', async (from, to) => {
    const { donator, item, id } = await setUpReserved(from)
    const response = await setStatus(donator, item, to)

    expect(response.status).toBe(200)
    expect(response.body.package).toMatchObject({ id: item.id, status: to })
    const { status, statusHistory } = await storedReservation(id)
    expect(status).toBe(to)
    expect(statusHistory.at(-1)).toMatchObject({
      status: to,
      at: expect.any(Date),
    })
  })

  test.each([
    ['ready', 'preparing'],
    ['preparing', 'preparing'],
    ['ready', 'ready'],
  ] as const)('refuses %s to %s', async (from, to) => {
    const { donator, item } = await setUpReserved(from)
    const response = await setStatus(donator, item, to)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'The status of this package cannot be changed like that.',
    })
    expect(await statusOf(item)).toBe(from)
  })

  test.each<PackageStatus>(['announced', 'pickedUp', 'cancelled', 'expired'])(
    'refuses a package that is %s',
    async (status) => {
      const donator = await createDonator()
      const item = await createPackage(donator, { status })

      expect((await setStatus(donator, item, 'ready')).status).toBe(409)
      expect(await statusOf(item)).toBe(status)
    },
  )

  test.each(['reserved', 'pickedUp', 'cancelled', undefined])(
    'does not accept the status %s',
    async (status) => {
      const { donator, item } = await setUpReserved('reserved')
      const path = `/api/packages/${item.id}/status`
      const response = await send(donator, 'patch', path, { status })

      expect(response.status).toBe(400)
      expect(response.body.errors).toEqual([
        { field: 'status', message: 'Choose Preparing or Ready for pickup.' },
      ])
    },
  )

  test('is refused for another donator and for other roles', async () => {
    const { recipient, item } = await setUpReserved('reserved')
    const others = [await createDonator(), recipient, await createAdmin()]
    for (const user of others) {
      expect((await setStatus(user, item, 'ready')).status).toBe(403)
    }
    expect(await statusOf(item)).toBe('reserved')
  })
})

describe('POST /api/reservations/:id/confirm-pickup', () => {
  test.each(['reserved', 'preparing', 'ready'] as const)(
    'the right code sets picked up while %s',
    async (status) => {
      const { donator, item, id, pickupCode } = await setUpReserved(status)
      const response = await confirm(donator, id, pickupCode)

      expect(response.status).toBe(200)
      expect(response.body.package).toMatchObject({
        id: item.id,
        status: 'pickedUp',
      })
      const stored = await storedReservation(id)
      expect(stored.status).toBe('pickedUp')
      expect(stored.statusHistory.at(-1)?.status).toBe('pickedUp')
    },
  )

  test('accepts a code that starts with zeros', async () => {
    const { donator, id } = await setUpReserved('reserved')
    await Reservation.updateOne({ _id: id }, { pickupCode: '0042' })

    expect((await confirm(donator, id, '42')).status).toBe(400)
    expect((await confirm(donator, id, '0042')).status).toBe(200)
  })

  test('a wrong code is reported under the field', async () => {
    const { donator, item, id, pickupCode } = await setUpReserved('ready')
    const response = await confirm(donator, id, otherCode(pickupCode))

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field: 'pickupCode', message: 'This is not the right code.' }],
    })
    expect(await statusOf(item)).toBe('ready')
  })

  test.each(['123', '12345', '12a4', '', 1234, undefined])(
    'does not accept %j as a code',
    async (code) => {
      const { donator, id } = await setUpReserved('reserved')
      const response = await confirm(donator, id, code)

      expect(response.status).toBe(400)
      expect(response.body.errors).toEqual([
        {
          field: 'pickupCode',
          message: 'Enter the 4 digits of the pickup code.',
        },
      ])
    },
  )

  test('is refused for another donator and for other roles', async () => {
    const { recipient, item, id, pickupCode } = await setUpReserved('ready')
    const others = [await createDonator(), recipient, await createAdmin()]
    for (const user of others) {
      expect((await confirm(user, id, pickupCode)).status).toBe(403)
    }
    expect(await statusOf(item)).toBe('ready')
  })

  test('is refused after the package is picked up', async () => {
    const { donator, id, pickupCode } = await setUpReserved('ready')
    await confirm(donator, id, pickupCode)
    const response = await confirm(donator, id, pickupCode)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This package is not waiting for pickup.',
    })
  })

  test('is refused for a cancelled reservation', async () => {
    const { donator, recipient, item, id, pickupCode } =
      await setUpReserved('reserved')
    await cancelReservation(recipient, id)

    expect((await confirm(donator, id, pickupCode)).status).toBe(409)
    expect(await statusOf(item)).toBe('announced')
  })

  test('answers 404 for an unknown id', async () => {
    const response = await confirm(await createDonator(), UNKNOWN_ID, '1234')

    expect(response.status).toBe(404)
  })
})

describe('cancelling a reserved package', () => {
  test.each(['reserved', 'preparing', 'ready'] as const)(
    'by the donator also cancels its reservation, while %s',
    async (status) => {
      const { donator, recipient, item, id } = await setUpReserved(status)
      const path = `/api/packages/${item.id}/cancel`
      const response = await send(donator, 'post', path)

      expect(response.status).toBe(200)
      expect(response.body.package.status).toBe('cancelled')
      expect(await storedReservation(id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'donator',
      })
      // The recipient can reserve again, also from the same business.
      const next = await createPackage(donator)
      expect((await reserve(recipient, next)).status).toBe(201)
    },
  )

  test('by the admin records that it was the admin', async () => {
    const { item, id } = await setUpReserved('reserved')
    await send(await createAdmin(), 'post', `/api/packages/${item.id}/cancel`)

    expect(await storedReservation(id)).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'admin',
    })
  })
})

describe('deleting an account', () => {
  test.each(['reserved', 'preparing', 'ready'] as const)(
    "a recipient's package becomes available again, also while %s",
    async (status) => {
      const { recipient, item, id } = await setUpReserved(status)

      expect((await deleteAccount(recipient)).status).toBe(204)
      expect(await statusOf(item)).toBe('announced')
      expect(await storedReservation(id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'recipient',
      })
    },
  )

  test('a package that the recipient has picked up stays picked up', async () => {
    const { donator, recipient, item, id, pickupCode } =
      await setUpReserved('ready')
    await confirm(donator, id, pickupCode)

    expect((await deleteAccount(recipient)).status).toBe(204)
    expect(await statusOf(item)).toBe('pickedUp')
    expect((await storedReservation(id)).status).toBe('pickedUp')
    // The donator still sees the package, only without the name.
    const { package: answer } = (await getPackage(donator, item)).body
    expect(answer.reservation).toEqual({ id, method: 'collect' })
  })

  test("a donator's packages are cancelled together with their reservations", async () => {
    const { donator, recipient, item, id } = await setUpReserved('ready')
    const other = await setUpReserved('reserved')

    expect((await deleteAccount(donator)).status).toBe(204)
    expect(await statusOf(item)).toBe('cancelled')
    expect(await storedReservation(id)).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'donator',
    })
    expect(await statusOf(other.item)).toBe('reserved')
    const list = await send(recipient, 'get', '/api/reservations/mine')
    expect(list.body.reservations).toHaveLength(1)
  })
})

describe('who sees what', () => {
  // Nothing in an answer may name the pickup code or hold contact details.
  function expectNoSecrets(text: string, recipient: UserDocument) {
    expect(text).not.toContain('pickupCode')
    expect(text).not.toContain(RECIPIENT_PHONE)
    expect(text).not.toContain(BUSINESS_PHONE)
    expect(text).not.toContain(recipient.email)
  }

  test('the recipient sees their reservation with the code and the phone number', async () => {
    const { recipient, item, id, pickupCode } = await setUpReserved('ready')
    const response = await getPackage(recipient, item)

    expect(response.body.package.reservation).toMatchObject({
      id,
      status: 'ready',
      pickupCode,
      businessPhone: BUSINESS_PHONE,
    })
  })

  test('a business without a phone number has none in the answer', async () => {
    const recipient = await createRecipient()
    const donator = await createDonator({ phone: undefined })
    const { reservation } = (
      await reserve(recipient, await createPackage(donator))
    ).body

    expect(reservation).toHaveProperty('pickupCode')
    expect(reservation).not.toHaveProperty('businessPhone')
  })

  test("the owner sees only the recipient's name, in every answer", async () => {
    const { donator, recipient, item, id, pickupCode } =
      await setUpReserved('reserved')
    const expected = {
      id,
      method: 'collect',
      recipientName: 'Test Recipient',
    }

    const details = await getPackage(donator, item)
    const list = await send(donator, 'get', '/api/packages/mine')
    const afterStatus = await setStatus(donator, item, 'ready')
    const afterPickup = await confirm(donator, id, pickupCode)

    expect(list.body.packages[0].reservation).toEqual(expected)
    for (const { body } of [details, afterStatus, afterPickup]) {
      expect(body.package.reservation).toEqual(expected)
    }
    for (const { text } of [details, list, afterStatus, afterPickup]) {
      expectNoSecrets(text, recipient)
    }
  })

  test("the admin sees only the recipient's name", async () => {
    const { recipient, item, id } = await setUpReserved('reserved')
    const response = await getPackage(await createAdmin(), item)

    expect(response.body.package.reservation).toEqual({
      id,
      method: 'collect',
      recipientName: 'Test Recipient',
    })
    expectNoSecrets(response.text, recipient)
  })

  test.each([
    ['another recipient', createRecipient],
    ['another donator', createDonator],
    ['a volunteer', createVolunteer],
  ])('%s sees nothing about the reservation', async (_who, create) => {
    const { recipient, item } = await setUpReserved('reserved')
    const response = await getPackage(await create(), item)

    expect(response.status).toBe(200)
    expect(response.body.package.status).toBe('reserved')
    expect(response.body.package).not.toHaveProperty('reservation')
    expect(response.text).not.toContain('Test Recipient')
    expectNoSecrets(response.text, recipient)
  })

  test('after a cancelled reservation nobody sees it on the package', async () => {
    const { donator, recipient, item, id } = await setUpReserved('reserved')
    await cancelReservation(recipient, id)

    for (const user of [donator, recipient, await createAdmin()]) {
      const { body } = await getPackage(user, item)
      expect(body.package).not.toHaveProperty('reservation')
    }
  })
})

describe('the Reservation model', () => {
  test('has the unique indexes that enforce the limits', async () => {
    const indexes = await Reservation.collection.indexes()
    const unique = indexes.filter((index) => index.unique)

    expect(unique.map((index) => index.key)).toEqual([
      { recipient: 1 },
      { recipient: 1, donator: 1, day: 1 },
      { volunteer: 1 },
    ])
  })
})

describe('without a login', () => {
  test.each([
    ['post', `/api/packages/${UNKNOWN_ID}/reservation`],
    ['patch', `/api/packages/${UNKNOWN_ID}/status`],
    ['get', '/api/reservations/mine'],
    ['post', `/api/reservations/${UNKNOWN_ID}/cancel`],
    ['post', `/api/reservations/${UNKNOWN_ID}/confirm-pickup`],
  ] as const)('%s %s answers 401', async (method, path) => {
    const response = await send(null, method, path)

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ message: 'You need to log in.' })
  })
})
