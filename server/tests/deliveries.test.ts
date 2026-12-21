import type { ReservationStatus } from '@zfw/shared'
import request from 'supertest'
import { beforeAll, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { Notification } from '../src/models/Notification.ts'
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

// Everything that only some may see has its own text, so that a test can search for it.
const BUSINESS_PHONE = '+387 33 111 222'
const RECIPIENT_PHONE = '+387 61 333 444'
const VOLUNTEER_PHONE = '+387 62 555 666'
const RECIPIENT_NAME = 'Test Recipient'
const VOLUNTEER_NAME = 'Test Volunteer'
const DELIVERY_ADDRESS = 'Titova 20, third floor'
const DELIVERY_PIN = { latitude: 43.8501, longitude: 18.3902 }

const NO_PIN =
  'Set your delivery location in Settings before asking for delivery.'
const UNAVAILABLE = 'This delivery is no longer available.'
const HAS_ACTIVE =
  'You already have an active delivery. Finish it or give it up first.'
const NOT_YOURS = 'This is not your delivery.'
const COLLECTED =
  'You already collected this package, so you can no longer give it up.'
const NOT_IN_DELIVERY = 'This package is not in delivery.'
const NO_DELETING =
  'You have a package in delivery. Delete your account after it is delivered.'
const NOT_CANCELLABLE = 'This package can no longer be cancelled.'

const WAITING = ['reserved', 'preparing', 'ready'] as const

// Hashing is slow on purpose, so all users in this file share one hash. The unique indexes
// must exist before the tests about two requests at the same moment.
let passwordHash: string
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD)
  await Reservation.init()
})

let userNumber = 0
const createUser = (fields: object) =>
  User.create({
    name: 'Test User',
    email: `user${++userNumber}@example.com`,
    passwordHash,
    ...fields,
  })
const createDonator = () =>
  createUser({
    role: 'donator',
    businessName: 'Test Bakery',
    phone: BUSINESS_PHONE,
  })
const createRecipient = (fields: object = {}) =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    name: RECIPIENT_NAME,
    phone: RECIPIENT_PHONE,
    deliveryPin: toPoint(DELIVERY_PIN),
    deliveryAddress: DELIVERY_ADDRESS,
    ...fields,
  })
const createVolunteer = (fields: object = {}) =>
  createUser({
    role: 'volunteer',
    verification: 'verified',
    name: VOLUNTEER_NAME,
    phone: VOLUNTEER_PHONE,
    ...fields,
  })
const createAdmin = () => createUser({ role: 'admin' })

const createPackage = (donator: UserDocument) =>
  Package.create({
    donator: donator._id,
    title: 'Bread and pastries',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + 2 * 60 * 60 * 1000),
    businessName: 'Test Bakery',
    pickupPin: toPoint({ latitude: 43.8563, longitude: 18.4131 }),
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

const reserve = (user: UserDocument, item: PackageDocument, body?: object) =>
  send(user, 'post', `/api/packages/${item.id}/reservation`, body)
const askForDelivery = (user: UserDocument, item: PackageDocument) =>
  reserve(user, item, { method: 'delivery' })
const setStatus = (user: UserDocument, item: PackageDocument, status: string) =>
  send(user, 'patch', `/api/packages/${item.id}/status`, { status })
const confirm = (user: UserDocument, id: string, pickupCode: string) =>
  send(user, 'post', `/api/reservations/${id}/confirm-pickup`, { pickupCode })
const cancelReservation = (user: UserDocument, id: string) =>
  send(user, 'post', `/api/reservations/${id}/cancel`)
const cancelPackage = (user: UserDocument, item: PackageDocument) =>
  send(user, 'post', `/api/packages/${item.id}/cancel`)
const accept = (user: UserDocument, id: string) =>
  send(user, 'post', `/api/reservations/${id}/accept-delivery`)
const giveUp = (user: UserDocument, id: string) =>
  send(user, 'post', `/api/reservations/${id}/give-up-delivery`)
const setDelivered = (user: UserDocument, id: string) =>
  send(user, 'post', `/api/reservations/${id}/delivered`)
const deleteAccount = (user: UserDocument) =>
  send(user, 'delete', '/api/users/me', { password: PASSWORD })
const listOpen = async (user: UserDocument) =>
  (await send(user, 'get', '/api/deliveries/open')).body.deliveries
const listMine = async (user: UserDocument) =>
  (await send(user, 'get', '/api/deliveries/mine')).body.deliveries
const packageSeenBy = async (user: UserDocument, item: PackageDocument) =>
  (await send(user, 'get', `/api/packages/${item.id}`)).body.package

const statusOf = async (item: PackageDocument) =>
  (await Package.findById(item._id))?.status
const stored = (id: string) =>
  Reservation.findById(id).select('+pickupCode').orFail()

async function expectStatus(
  { item, id }: { item: PackageDocument; id: string },
  status: ReservationStatus,
) {
  expect(await statusOf(item)).toBe(status)
  expect((await stored(id)).status).toBe(status)
}

// An open delivery request, and how far its package is already
async function setUpRequest(status: (typeof WAITING)[number] = 'reserved') {
  const donator = await createDonator()
  const recipient = await createRecipient()
  const item = await createPackage(donator)
  const response = await askForDelivery(recipient, item)
  expect(response.status).toBe(201)
  const id: string = response.body.reservation.id
  const pickupCode: string = response.body.reservation.pickupCode
  if (status !== 'reserved') await setStatus(donator, item, status)
  return { donator, recipient, item, id, pickupCode }
}

async function setUpAccepted(status?: (typeof WAITING)[number]) {
  const request = await setUpRequest(status)
  const volunteer = await createVolunteer()
  expect((await accept(volunteer, request.id)).status).toBe(200)
  return { ...request, volunteer }
}

async function setUpInDelivery() {
  const delivery = await setUpAccepted('ready')
  const { donator, id, pickupCode } = delivery
  expect((await confirm(donator, id, pickupCode)).status).toBe(200)
  await expectStatus(delivery, 'inDelivery')
  return delivery
}

async function setUpDelivered() {
  const delivery = await setUpInDelivery()
  expect((await setDelivered(delivery.volunteer, delivery.id)).status).toBe(200)
  return delivery
}

function expectRefusal(
  response: { status: number; body: unknown },
  status: number,
  message: string,
) {
  expect(response.body).toEqual({ message })
  expect(response.status).toBe(status)
}

describe('choosing how to get the package', () => {
  test.each([
    ['no body', undefined],
    ['an empty body', {}],
    ['"collect"', { method: 'collect' }],
  ])('%s means collect', async (_case, body) => {
    const recipient = await createRecipient()
    const item = await createPackage(await createDonator())
    const response = await reserve(recipient, item, body)

    expect(response.status).toBe(201)
    expect(response.body.reservation.method).toBe('collect')
    const reservation = await stored(response.body.reservation.id)
    expect(reservation.method).toBe('collect')
    expect(reservation.deliveryPin).toBeUndefined()
    expect(reservation.deliveryAddress).toBeUndefined()
    expect(await listOpen(await createVolunteer())).toEqual([])
  })

  test('collecting needs no delivery pin', async () => {
    const recipient = await createRecipient({ deliveryPin: undefined })
    const item = await createPackage(await createDonator())

    expect((await reserve(recipient, item)).status).toBe(201)
  })

  test('copies the delivery pin and address, so a later change does not move it', async () => {
    const { recipient, id } = await setUpRequest()
    const response = await send(recipient, 'patch', '/api/users/me', {
      deliveryAddress: 'Somewhere else',
      deliveryPin: { latitude: 44, longitude: 18 },
    })
    expect(response.status).toBe(200)

    const volunteer = await createVolunteer()
    const [open] = await listOpen(volunteer)
    expect(open.deliveryPin).toEqual(DELIVERY_PIN)
    const { delivery } = (await accept(volunteer, id)).body
    expect(delivery.deliveryPin).toEqual(DELIVERY_PIN)
    expect(delivery.deliveryAddress).toBe(DELIVERY_ADDRESS)
  })

  test('is refused for delivery without a delivery pin', async () => {
    const recipient = await createRecipient({ deliveryPin: undefined })
    const item = await createPackage(await createDonator())

    expectRefusal(await askForDelivery(recipient, item), 409, NO_PIN)
    expect(await statusOf(item)).toBe('announced')
    expect(await Reservation.countDocuments()).toBe(0)
  })

  test.each(['pigeon', '', null, 1])('does not accept %j', async (method) => {
    const item = await createPackage(await createDonator())
    const response = await reserve(await createRecipient(), item, { method })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      {
        field: 'method',
        message: 'Choose whether you collect the package or need delivery.',
      },
    ])
    expect(await statusOf(item)).toBe('announced')
  })

  test('a reservation from before this choice counts as collect', async () => {
    const recipient = await createRecipient()
    const item = await createPackage(await createDonator())
    const { id } = (await reserve(recipient, item)).body.reservation
    await Reservation.collection.updateMany({}, { $unset: { method: 1 } })

    const { reservation } = await packageSeenBy(recipient, item)
    expect(reservation).toMatchObject({ id, method: 'collect' })
    expect(await listOpen(await createVolunteer())).toEqual([])
  })
})

describe('GET /api/deliveries/open', () => {
  test('shows a request to every volunteer, with the pin and nothing more', async () => {
    const { item, id, recipient, pickupCode } = await setUpRequest()

    for (const volunteer of [
      await createVolunteer(),
      await createVolunteer(),
    ]) {
      const response = await send(volunteer, 'get', '/api/deliveries/open')
      expect(response.status).toBe(200)
      expect(response.body.deliveries).toEqual([
        {
          id,
          status: 'reserved',
          createdAt: expect.any(String),
          package: expect.objectContaining({
            id: item.id,
            businessName: 'Test Bakery',
            pickupPin: { latitude: 43.8563, longitude: 18.4131 },
          }),
          deliveryPin: DELIVERY_PIN,
        },
      ])
      for (const secret of [
        RECIPIENT_NAME,
        RECIPIENT_PHONE,
        DELIVERY_ADDRESS,
        BUSINESS_PHONE,
        recipient.id,
        recipient.email,
        `"${pickupCode}"`,
        'pickupCode',
      ]) {
        expect(response.text).not.toContain(secret)
      }
    }
  })

  test('lists the requests that wait for a volunteer, oldest first', async () => {
    const first = await setUpRequest('reserved')
    const second = await setUpRequest('preparing')
    const third = await setUpRequest('ready')
    await setUpAccepted()
    await setUpInDelivery()
    await setUpDelivered()
    const cancelled = await setUpRequest()
    await cancelReservation(cancelled.recipient, cancelled.id)
    const collected = await setUpRequest()
    await confirm(collected.donator, collected.id, collected.pickupCode)
    await reserve(
      await createRecipient(),
      await createPackage(await createDonator()),
    )

    const open = await listOpen(await createVolunteer())
    expect(open.map(({ id }: { id: string }) => id)).toEqual([
      first.id,
      second.id,
      third.id,
    ])
  })
})

describe('accepting a delivery', () => {
  test.each(WAITING)('works while the package is %s', async (status) => {
    const { item, id, pickupCode } = await setUpRequest(status)
    const volunteer = await createVolunteer()
    const response = await accept(volunteer, id)

    expect(response.status).toBe(200)
    expect(response.body.delivery).toEqual({
      id,
      status,
      createdAt: expect.any(String),
      package: expect.objectContaining({ id: item.id, status }),
      deliveryPin: DELIVERY_PIN,
      deliveryAddress: DELIVERY_ADDRESS,
      recipient: { name: RECIPIENT_NAME, phone: RECIPIENT_PHONE },
      businessPhone: BUSINESS_PHONE,
      pickupCode,
    })
    expect(await listMine(volunteer)).toEqual([response.body.delivery])
    expect(await listOpen(volunteer)).toEqual([])
  })

  test('leaves out what the recipient and the business have not filled in', async () => {
    const donator = await createUser({
      role: 'donator',
      businessName: 'Test Bakery',
    })
    const recipient = await createRecipient({
      phone: undefined,
      deliveryAddress: undefined,
    })
    const item = await createPackage(donator)
    const { id } = (await askForDelivery(recipient, item)).body.reservation
    const { delivery } = (await accept(await createVolunteer(), id)).body

    expect(delivery.recipient).toEqual({ name: RECIPIENT_NAME })
    expect(delivery).not.toHaveProperty('deliveryAddress')
    expect(delivery).not.toHaveProperty('businessPhone')
  })

  test('is refused for a second volunteer', async () => {
    const { id, volunteer } = await setUpAccepted()

    expectRefusal(await accept(await createVolunteer(), id), 409, UNAVAILABLE)
    expect((await stored(id)).volunteer?.toString()).toBe(volunteer.id)
  })

  test.each([
    ['waits for pickup', setUpAccepted],
    ['is in delivery', setUpInDelivery],
  ])('is refused while another delivery %s', async (_case, setUp) => {
    const { volunteer } = await setUp()
    const { id } = await setUpRequest()

    expectRefusal(await accept(volunteer, id), 409, HAS_ACTIVE)
    expect((await stored(id)).volunteer).toBeUndefined()
  })

  test('is possible again after the delivery is delivered', async () => {
    const { volunteer } = await setUpDelivered()
    const { id } = await setUpRequest()

    expect((await accept(volunteer, id)).status).toBe(200)
  })

  test('is refused when the request was cancelled or collected meanwhile', async () => {
    const cancelled = await setUpRequest()
    await cancelReservation(cancelled.recipient, cancelled.id)
    const collected = await setUpRequest()
    await confirm(collected.donator, collected.id, collected.pickupCode)
    const volunteer = await createVolunteer()

    for (const { id } of [cancelled, collected]) {
      expectRefusal(await accept(volunteer, id), 409, UNAVAILABLE)
      expect((await stored(id)).volunteer).toBeUndefined()
    }
  })

  test('is refused when the recipient collects it', async () => {
    const item = await createPackage(await createDonator())
    const recipient = await createRecipient()
    const { id } = (await reserve(recipient, item)).body.reservation

    expectRefusal(await accept(await createVolunteer(), id), 409, UNAVAILABLE)
  })
})

describe('giving up a delivery', () => {
  test.each(WAITING)(
    'opens the request again with a new code, while %s',
    async (status) => {
      const delivery = await setUpAccepted(status)
      const { donator, recipient, item, volunteer, id, pickupCode } = delivery
      const response = await giveUp(volunteer, id)

      expect(response.status).toBe(200)
      expect(response.body.delivery).toEqual({
        id,
        status,
        createdAt: expect.any(String),
        package: expect.objectContaining({ id: item.id }),
        deliveryPin: DELIVERY_PIN,
      })
      await expectStatus(delivery, status)
      expect(await listMine(volunteer)).toEqual([])
      expect(await listOpen(volunteer)).toEqual([response.body.delivery])

      const { reservation } = await packageSeenBy(recipient, item)
      expect(reservation.pickupCode).toMatch(/^[0-9]{4}$/)
      expect(reservation.pickupCode).not.toBe(pickupCode)
      expect(reservation).not.toHaveProperty('volunteer')

      const old = await confirm(donator, id, pickupCode)
      expect(old.status).toBe(400)
      expect(old.body.errors).toEqual([
        { field: 'pickupCode', message: 'This is not the right code.' },
      ])
      const right = await confirm(donator, id, reservation.pickupCode)
      expect(right.body.package.status).toBe('pickedUp')
    },
  )

  test('the volunteer can accept another delivery, or the same one again', async () => {
    const { volunteer, id } = await setUpAccepted()
    const other = await setUpRequest()
    await giveUp(volunteer, id)
    expect((await accept(volunteer, other.id)).status).toBe(200)
    await giveUp(volunteer, other.id)

    expect((await accept(volunteer, id)).status).toBe(200)
  })

  test('is refused once the package is collected', async () => {
    const delivery = await setUpInDelivery()
    const { volunteer, id } = delivery

    expectRefusal(await giveUp(volunteer, id), 409, COLLECTED)
    await expectStatus(delivery, 'inDelivery')
    await setDelivered(volunteer, id)
    expectRefusal(await giveUp(volunteer, id), 409, COLLECTED)
    await expectStatus(delivery, 'delivered')
  })

  test('is refused after the reservation was cancelled', async () => {
    const { recipient, volunteer, id } = await setUpAccepted()
    await cancelReservation(recipient, id)

    expectRefusal(await giveUp(volunteer, id), 409, UNAVAILABLE)
  })

  test("is refused for someone else's delivery and for an open request", async () => {
    const { volunteer, id } = await setUpAccepted()
    const other = await createVolunteer()
    expectRefusal(await giveUp(other, id), 403, NOT_YOURS)
    expect((await stored(id)).volunteer?.toString()).toBe(volunteer.id)

    await giveUp(volunteer, id)
    expectRefusal(await giveUp(volunteer, id), 403, NOT_YOURS)
  })
})

describe('confirming the pickup code', () => {
  test.each(WAITING)(
    'sets in delivery when a volunteer accepted, while %s',
    async (status) => {
      const delivery = await setUpAccepted(status)
      const { donator, item, id, pickupCode } = delivery
      const response = await confirm(donator, id, pickupCode)

      expect(response.status).toBe(200)
      expect(response.body.package).toMatchObject({
        id: item.id,
        status: 'inDelivery',
      })
      await expectStatus(delivery, 'inDelivery')
      const { statusHistory } = await stored(id)
      expect(statusHistory.at(-1)?.status).toBe('inDelivery')
      expect(statusHistory).toHaveLength(status === 'reserved' ? 2 : 3)
    },
  )

  test('sets picked up when nobody accepted the request', async () => {
    const request = await setUpRequest()
    const { donator, id, pickupCode } = request

    expect((await confirm(donator, id, pickupCode)).status).toBe(200)
    await expectStatus(request, 'pickedUp')
    expect((await stored(id)).statusHistory).toHaveLength(2)
  })

  test('a wrong code changes nothing for a delivery', async () => {
    const delivery = await setUpAccepted()
    const { donator, id, pickupCode } = delivery
    const response = await confirm(
      donator,
      id,
      pickupCode === '1111' ? '2222' : '1111',
    )

    expect(response.status).toBe(400)
    await expectStatus(delivery, 'reserved')
  })

  test('is refused for a package already in delivery or delivered', async () => {
    for (const setUp of [setUpInDelivery, setUpDelivered]) {
      const { donator, id, pickupCode } = await setUp()
      expectRefusal(
        await confirm(donator, id, pickupCode),
        409,
        'This package is not waiting for pickup.',
      )
    }
  })

  test('the donator cannot change the status of a package in delivery', async () => {
    const delivery = await setUpInDelivery()

    for (const status of ['preparing', 'ready']) {
      const response = await setStatus(delivery.donator, delivery.item, status)
      expect(response.status).toBe(409)
    }
    await expectStatus(delivery, 'inDelivery')
  })
})

describe('setting delivered', () => {
  test('works for a package in delivery, and is final', async () => {
    const delivery = await setUpInDelivery()
    const { volunteer, donator, item, id } = delivery
    const response = await setDelivered(volunteer, id)

    expect(response.status).toBe(200)
    expect(response.body.delivery).toEqual({
      id,
      status: 'delivered',
      createdAt: expect.any(String),
      package: expect.objectContaining({ id: item.id, status: 'delivered' }),
    })
    await expectStatus(delivery, 'delivered')
    expect((await stored(id)).statusHistory.at(-1)?.status).toBe('delivered')

    expectRefusal(await setDelivered(volunteer, id), 409, NOT_IN_DELIVERY)
    expectRefusal(await cancelPackage(donator, item), 409, NOT_CANCELLABLE)
    await expectStatus(delivery, 'delivered')
  })

  test.each(WAITING)('is refused while the package is %s', async (status) => {
    const delivery = await setUpAccepted(status)

    expectRefusal(
      await setDelivered(delivery.volunteer, delivery.id),
      409,
      NOT_IN_DELIVERY,
    )
    await expectStatus(delivery, status)
  })

  test("is refused for someone else's delivery", async () => {
    const delivery = await setUpInDelivery()

    expectRefusal(
      await setDelivered(await createVolunteer(), delivery.id),
      403,
      NOT_YOURS,
    )
    await expectStatus(delivery, 'inDelivery')
  })
})

describe('cancelling', () => {
  test.each(['reserved', 'preparing'] as const)(
    'the recipient can, with or without a volunteer, while %s',
    async (status) => {
      const open = await setUpRequest(status)
      const accepted = await setUpAccepted(status)

      for (const { recipient, item, id } of [open, accepted]) {
        expect((await cancelReservation(recipient, id)).status).toBe(200)
        expect(await statusOf(item)).toBe('announced')
        expect((await stored(id)).status).toBe('cancelled')
      }
    },
  )

  test.each([
    ['ready', () => setUpAccepted('ready')],
    ['in delivery', setUpInDelivery],
    ['delivered', setUpDelivered],
  ])('the recipient cannot once it is %s', async (_status, setUp) => {
    const { recipient, item, id } = await setUp()
    const before = await statusOf(item)

    expectRefusal(
      await cancelReservation(recipient, id),
      409,
      'This reservation can no longer be cancelled.',
    )
    expect(await statusOf(item)).toBe(before)
  })

  test.each(WAITING)(
    'the donator and the admin can, while %s',
    async (status) => {
      const first = await setUpAccepted(status)
      const second = await setUpAccepted(status)
      expect((await cancelPackage(first.donator, first.item)).status).toBe(200)
      const admin = await createAdmin()
      expect((await cancelPackage(admin, second.item)).status).toBe(200)

      await expectStatus(first, 'cancelled')
      await expectStatus(second, 'cancelled')
      expect((await stored(first.id)).cancelledBy).toBe('donator')
      expect((await stored(second.id)).cancelledBy).toBe('admin')
    },
  )

  test('the donator and the admin cannot once it is in delivery', async () => {
    const delivery = await setUpInDelivery()

    for (const user of [delivery.donator, await createAdmin()]) {
      expectRefusal(
        await cancelPackage(user, delivery.item),
        409,
        NOT_CANCELLABLE,
      )
    }
    await expectStatus(delivery, 'inDelivery')
  })

  // The moment between the two changes of a confirmed pickup: the reservation first, then
  // the package.
  test('is refused when the pickup was confirmed just before', async () => {
    for (const status of ['inDelivery', 'pickedUp'] as const) {
      const delivery = await setUpAccepted('ready')
      await Reservation.updateOne({ _id: delivery.id }, { status })

      expectRefusal(
        await cancelPackage(delivery.donator, delivery.item),
        409,
        NOT_CANCELLABLE,
      )
      await expectStatus(delivery, status)
    }
  })

  test('frees the volunteer, who keeps it in their list as cancelled', async () => {
    const { recipient, volunteer, item, id } = await setUpAccepted()
    await cancelReservation(recipient, id)

    expect(await listMine(volunteer)).toEqual([
      {
        id,
        status: 'cancelled',
        createdAt: expect.any(String),
        package: expect.objectContaining({ id: item.id }),
      },
    ])
    const next = await setUpRequest()
    expect((await accept(volunteer, next.id)).status).toBe(200)
  })
})

describe('the limits of the recipient', () => {
  test('a package in delivery is still their active reservation', async () => {
    const { recipient } = await setUpInDelivery()
    const other = await createPackage(await createDonator())

    expectRefusal(
      await reserve(recipient, other),
      409,
      'You already have an active reservation. Collect or cancel it first.',
    )
    expect(await statusOf(other)).toBe('announced')
  })

  test('a delivered one is not, but it counts for the business that day', async () => {
    const { recipient, donator } = await setUpDelivered()

    expectRefusal(
      await reserve(recipient, await createPackage(donator)),
      409,
      'You can take one package per business per day.',
    )
    const other = await createPackage(await createDonator())
    expect((await reserve(recipient, other)).status).toBe(201)
  })
})

describe('deleting an account', () => {
  test('is refused for the recipient and the volunteer of a package in delivery', async () => {
    const delivery = await setUpInDelivery()
    const { recipient, volunteer, id } = delivery

    for (const user of [recipient, volunteer]) {
      expectRefusal(await deleteAccount(user), 409, NO_DELETING)
      expect(await User.exists({ _id: user._id })).not.toBeNull()
    }
    await expectStatus(delivery, 'inDelivery')

    await setDelivered(volunteer, id)
    for (const user of [recipient, volunteer]) {
      expect((await deleteAccount(user)).status).toBe(204)
    }
    await expectStatus(delivery, 'delivered')
  })

  test.each(WAITING)(
    'of a volunteer gives up the delivery, while %s',
    async (status) => {
      const delivery = await setUpAccepted(status)
      const { volunteer, id, pickupCode } = delivery

      expect((await deleteAccount(volunteer)).status).toBe(204)
      await expectStatus(delivery, status)
      const reservation = await stored(id)
      expect(reservation.volunteer).toBeUndefined()
      expect(reservation.pickupCode).not.toBe(pickupCode)
      expect(await listOpen(await createVolunteer())).toHaveLength(1)
    },
  )

  test('of a recipient cancels a delivery that waits for pickup', async () => {
    const { recipient, volunteer, item, id } = await setUpAccepted('ready')

    expect((await deleteAccount(recipient)).status).toBe(204)
    expect(await statusOf(item)).toBe('announced')
    expect((await stored(id)).status).toBe('cancelled')
    const next = await setUpRequest()
    expect((await accept(volunteer, next.id)).status).toBe(200)
  })

  test('of a donator leaves a package in delivery as it is', async () => {
    const delivery = await setUpInDelivery()
    const { donator, volunteer, id } = delivery
    const waiting = await createPackage(donator)

    expect((await deleteAccount(donator)).status).toBe(204)
    expect(await statusOf(waiting)).toBe('cancelled')
    await expectStatus(delivery, 'inDelivery')
    expect((await setDelivered(volunteer, id)).status).toBe(200)
    await expectStatus(delivery, 'delivered')
  })
})

describe('who sees what', () => {
  test('the recipient sees the method, then the volunteer with their phone', async () => {
    const { recipient, item, id } = await setUpRequest()
    const before = (await packageSeenBy(recipient, item)).reservation
    expect(before.method).toBe('delivery')
    expect(before).not.toHaveProperty('volunteer')

    await accept(await createVolunteer(), id)
    const list = await send(recipient, 'get', '/api/reservations/mine')
    for (const reservation of [
      (await packageSeenBy(recipient, item)).reservation,
      list.body.reservations[0],
    ]) {
      expect(reservation.volunteer).toEqual({
        name: VOLUNTEER_NAME,
        phone: VOLUNTEER_PHONE,
      })
      expect(reservation).toHaveProperty('pickupCode')
    }
  })

  test("the recipient keeps the volunteer's phone in delivery, and only the name after it", async () => {
    const { recipient, volunteer, item, id } = await setUpInDelivery()
    expect(
      (await packageSeenBy(recipient, item)).reservation.volunteer,
    ).toEqual({ name: VOLUNTEER_NAME, phone: VOLUNTEER_PHONE })

    await setDelivered(volunteer, id)
    const cancelled = await setUpAccepted()
    await cancelReservation(cancelled.recipient, cancelled.id)
    for (const user of [recipient, cancelled.recipient]) {
      const list = await send(user, 'get', '/api/reservations/mine')
      const [reservation] = list.body.reservations
      expect(reservation.volunteer).toEqual({ name: VOLUNTEER_NAME })
      expect(list.text).not.toContain(VOLUNTEER_PHONE)
    }
  })

  test("the donator and the admin see the method and the volunteer's name, never a phone or the code", async () => {
    const { donator, recipient, item, id, pickupCode } = await setUpRequest()
    const admin = await createAdmin()
    const open = { id, method: 'delivery', recipientName: RECIPIENT_NAME }
    const accepted = { ...open, volunteerName: VOLUNTEER_NAME }

    const expectSeen = async (expected: object) => {
      const answers = [
        await send(donator, 'get', `/api/packages/${item.id}`),
        await send(admin, 'get', `/api/packages/${item.id}`),
      ]
      const list = await send(donator, 'get', '/api/packages/mine')
      for (const { body } of answers) {
        expect(body.package.reservation).toEqual(expected)
      }
      expect(list.body.packages[0].reservation).toEqual(expected)
      for (const { text } of [...answers, list]) {
        for (const secret of [
          VOLUNTEER_PHONE,
          RECIPIENT_PHONE,
          DELIVERY_ADDRESS,
          String(DELIVERY_PIN.latitude),
          recipient.email,
          'pickupCode',
        ]) {
          expect(text).not.toContain(secret)
        }
      }
    }

    await expectSeen(open)
    const volunteer = await createVolunteer()
    await accept(volunteer, id)
    await expectSeen(accepted)
    await confirm(donator, id, pickupCode)
    await expectSeen(accepted)
    await setDelivered(volunteer, id)
    await expectSeen(accepted)
  })

  test('the volunteer no longer gets the pickup code once the package is collected', async () => {
    const { volunteer, item, id } = await setUpInDelivery()

    expect(await listMine(volunteer)).toEqual([
      {
        id,
        status: 'inDelivery',
        createdAt: expect.any(String),
        package: expect.objectContaining({ id: item.id, status: 'inDelivery' }),
        deliveryPin: DELIVERY_PIN,
        deliveryAddress: DELIVERY_ADDRESS,
        recipient: { name: RECIPIENT_NAME, phone: RECIPIENT_PHONE },
        businessPhone: BUSINESS_PHONE,
      },
    ])
  })

  test('after the delivery the volunteer gets nothing about the recipient', async () => {
    const { volunteer, item, id } = await setUpDelivered()
    const response = await send(volunteer, 'get', '/api/deliveries/mine')

    expect(response.body.deliveries).toEqual([
      {
        id,
        status: 'delivered',
        createdAt: expect.any(String),
        package: expect.objectContaining({ id: item.id }),
      },
    ])
    for (const secret of [RECIPIENT_NAME, RECIPIENT_PHONE, DELIVERY_ADDRESS]) {
      expect(response.text).not.toContain(secret)
    }
  })

  test('other users learn nothing from the package or the lists', async () => {
    const { item } = await setUpAccepted()
    const other = await createVolunteer()

    expect(await listMine(other)).toEqual([])
    expect(await listOpen(other)).toEqual([])
    for (const user of [
      other,
      await createDonator(),
      await createRecipient(),
    ]) {
      expect(await packageSeenBy(user, item)).not.toHaveProperty('reservation')
    }
  })

  test("the volunteer's list has the newest first", async () => {
    const first = await setUpDelivered()
    const second = await setUpRequest()
    await accept(first.volunteer, second.id)

    const deliveries = await listMine(first.volunteer)
    expect(deliveries.map(({ id }: { id: string }) => id)).toEqual([
      second.id,
      first.id,
    ])
  })
})

describe('two requests at the same moment', () => {
  test('only one of several volunteers gets the request', async () => {
    const { id } = await setUpRequest()
    const volunteers = await Promise.all(
      Array.from({ length: 6 }, () => createVolunteer()),
    )
    const responses = await Promise.all(
      volunteers.map((volunteer) => accept(volunteer, id)),
    )

    const winner = responses.findIndex(({ status }) => status === 200)
    const refused = responses.filter((_response, index) => index !== winner)
    expect(refused).toHaveLength(5)
    for (const response of refused) expectRefusal(response, 409, UNAVAILABLE)
    expect((await stored(id)).volunteer?.toString()).toBe(volunteers[winner].id)
  })

  test('a volunteer who accepts several requests gets one', async () => {
    const requests = []
    for (let count = 0; count < 6; count++) requests.push(await setUpRequest())
    const volunteer = await createVolunteer()
    const responses = await Promise.all(
      requests.map(({ id }) => accept(volunteer, id)),
    )

    const refused = responses.filter(({ status }) => status !== 200)
    expect(refused).toHaveLength(5)
    for (const response of refused) expectRefusal(response, 409, HAS_ACTIVE)
    expect(await listMine(volunteer)).toHaveLength(1)
    expect(await listOpen(volunteer)).toHaveLength(5)
  })

  test('the database itself refuses a second active delivery', async () => {
    const waiting = await setUpAccepted()
    const inDelivery = await setUpInDelivery()

    for (const { volunteer } of [waiting, inDelivery]) {
      const { id } = await setUpRequest()
      await expect(
        Reservation.updateOne({ _id: id }, { volunteer: volunteer._id }),
      ).rejects.toMatchObject({ code: 11000 })
    }
  })

  test('accepting and cancelling leave the volunteer free', async () => {
    for (let round = 0; round < 10; round++) {
      const { recipient, item, id } = await setUpRequest()
      const volunteer = await createVolunteer()
      const [accepted, cancelled] = await Promise.all([
        accept(volunteer, id),
        cancelReservation(recipient, id),
      ])

      // Cancelling is allowed with a volunteer too, so it always succeeds. The volunteer
      // was either first, and is free again, or never got the delivery.
      expect(cancelled.status).toBe(200)
      expect(await statusOf(item)).toBe('announced')
      const { status, volunteer: kept } = await stored(id)
      expect(status).toBe('cancelled')
      expect(Boolean(kept)).toBe(accepted.status === 200)
      const next = await setUpRequest()
      expect((await accept(volunteer, next.id)).status).toBe(200)
    }
  })

  test('accepting and confirming agree on who has the package', async () => {
    for (let round = 0; round < 10; round++) {
      const request = await setUpRequest()
      const { donator, id, pickupCode } = request
      const [accepted, confirmed] = await Promise.all([
        accept(await createVolunteer(), id),
        confirm(donator, id, pickupCode),
      ])

      expect(confirmed.status).toBe(200)
      const isAccepted = accepted.status === 200
      if (!isAccepted) expectRefusal(accepted, 409, UNAVAILABLE)
      await expectStatus(request, isAccepted ? 'inDelivery' : 'pickedUp')
      expect(Boolean((await stored(id)).volunteer)).toBe(isAccepted)
    }
  })

  // Forces the moment after the server has read the reservation and before it changes it.
  test.each([
    ['accepts', 'inDelivery'],
    ['gives up', 'reserved'],
  ] as const)(
    'a volunteer who %s while the code is being checked is not overlooked',
    async (action, expected) => {
      const request =
        action === 'accepts' ? await setUpRequest() : await setUpAccepted()
      const { donator, id, pickupCode } = request
      const { volunteer } = await stored(id)
      const change = volunteer
        ? { $unset: { volunteer: 1 }, $set: { pickupCode: 'none' } }
        : { volunteer: (await createVolunteer())._id }

      const findOneAndUpdate = Reservation.findOneAndUpdate.bind(Reservation)
      const spy = vi.spyOn(Reservation, 'findOneAndUpdate')
      spy.mockImplementationOnce(((
        ...args: Parameters<typeof findOneAndUpdate>
      ) =>
        Reservation.updateOne({ _id: id }, change).then(() =>
          findOneAndUpdate(...args),
        )) as never)
      const response = await confirm(donator, id, pickupCode)
      spy.mockRestore()

      expect(response.status).toBe(expected === 'inDelivery' ? 200 : 400)
      await expectStatus(request, expected)
    },
  )

  test('giving up and confirming cannot both succeed', async () => {
    for (let round = 0; round < 10; round++) {
      const delivery = await setUpAccepted()
      const { donator, volunteer, id, pickupCode } = delivery
      const [givenUp, confirmed] = await Promise.all([
        giveUp(volunteer, id),
        confirm(donator, id, pickupCode),
      ])

      const isGivenUp = givenUp.status === 200
      expect(confirmed.status).toBe(isGivenUp ? 400 : 200)
      await expectStatus(delivery, isGivenUp ? 'reserved' : 'inDelivery')
      expect(Boolean((await stored(id)).volunteer)).toBe(!isGivenUp)
    }
  })

  test('cancelling the package and confirming cannot both succeed', async () => {
    for (let round = 0; round < 10; round++) {
      const delivery = await setUpAccepted()
      const { donator, item, id, pickupCode } = delivery
      const [cancelled, confirmed] = await Promise.all([
        cancelPackage(await createAdmin(), item),
        confirm(donator, id, pickupCode),
      ])

      const isCancelled = cancelled.status === 200
      expect(confirmed.status).toBe(isCancelled ? 409 : 200)
      await expectStatus(delivery, isCancelled ? 'cancelled' : 'inDelivery')
    }
  })
})

const VOLUNTEER_ROUTES = [
  ['get', '/api/deliveries/open'],
  ['get', '/api/deliveries/mine'],
  ['post', `/api/reservations/${UNKNOWN_ID}/accept-delivery`],
  ['post', `/api/reservations/${UNKNOWN_ID}/give-up-delivery`],
  ['post', `/api/reservations/${UNKNOWN_ID}/delivered`],
] as const

describe.each(VOLUNTEER_ROUTES)('%s %s', (method, path) => {
  test('answers 401 without a login', async () => {
    expectRefusal(await send(null, method, path), 401, 'You need to log in.')
  })

  test.each([
    ['a donator', createDonator],
    ['a recipient', createRecipient],
    ['the admin', createAdmin],
  ])('is refused for %s', async (_who, create) => {
    expectRefusal(
      await send(await create(), method, path),
      403,
      'Your role does not allow this action.',
    )
  })
})

test.each(['accept-delivery', 'give-up-delivery', 'delivered'])(
  '%s answers 404 for an unknown reservation',
  async (action) => {
    const volunteer = await createVolunteer()
    for (const id of [UNKNOWN_ID, 'not-an-id']) {
      const path = `/api/reservations/${id}/${action}`
      expectRefusal(
        await send(volunteer, 'post', path),
        404,
        'This reservation does not exist.',
      )
    }
  },
)

describe('a volunteer who is no longer verified', () => {
  // As the admin does it: suspended, or suspended and then sent back to pending
  async function takeVerification(
    volunteer: UserDocument,
    verification: 'suspended' | 'pending',
  ) {
    const admin = await createAdmin()
    const review = (action: string) =>
      send(admin, 'patch', `/api/admin/users/${volunteer.id}/verification`, {
        action,
      })
    expect((await review('suspend')).status).toBe(200)
    if (verification === 'pending') {
      expect((await review('reopen')).status).toBe(200)
    }
  }

  // What was written after the given notifications, for whom
  const toldSince = async (old: { _id: object }[]) =>
    (
      await Notification.find({ _id: { $nin: old.map(({ _id }) => _id) } })
        .sort({ _id: 1 })
        .lean()
    ).map(({ user, type, message }) => ({ user: String(user), type, message }))

  test.each(['verified', 'suspended', 'pending'] as const)(
    'a %s volunteer sees and finishes their package in delivery',
    async (verification) => {
      const delivery = await setUpInDelivery()
      const { volunteer, donator, id } = delivery
      if (verification !== 'verified') {
        await takeVerification(volunteer, verification)
      }
      expect(await listMine(volunteer)).toMatchObject([
        { id, status: 'inDelivery', package: { title: 'Bread and pastries' } },
      ])
      const old = await Notification.find().lean()

      const response = await setDelivered(volunteer, id)

      expect(response.status).toBe(200)
      expect(response.body.delivery).toMatchObject({ id, status: 'delivered' })
      await expectStatus(delivery, 'delivered')
      expect(await toldSince(old)).toEqual([
        {
          user: donator.id,
          type: 'packageDelivered',
          message: `Bread and pastries was delivered to ${RECIPIENT_NAME}.`,
        },
      ])
    },
  )

  test('sees only the package in delivery, not their history', async () => {
    const { volunteer } = await setUpDelivered()
    const delivery = await setUpRequest('ready')
    expect((await accept(volunteer, delivery.id)).status).toBe(200)
    expect(
      (await confirm(delivery.donator, delivery.id, delivery.pickupCode))
        .status,
    ).toBe(200)
    expect(await listMine(volunteer)).toHaveLength(2)
    await takeVerification(volunteer, 'suspended')

    expect(await listMine(volunteer)).toMatchObject([
      { id: delivery.id, status: 'inDelivery' },
    ])
  })

  test.each([undefined, 'pending', 'rejected', 'suspended'])(
    'with nothing in delivery, a volunteer who is %s gets an empty list',
    async (verification) => {
      // A finished delivery, and one that waits for its pickup
      const { volunteer } = await setUpDelivered()
      const waiting = await setUpRequest()
      expect((await accept(volunteer, waiting.id)).status).toBe(200)
      await User.updateOne(
        { _id: volunteer._id },
        verification ? { verification } : { $unset: { verification: 1 } },
      )

      const response = await send(volunteer, 'get', '/api/deliveries/mine')

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ deliveries: [] })
    },
  )

  test('can do nothing else', async () => {
    const delivered = await setUpDelivered()
    const { volunteer, id } = await setUpInDelivery()
    await Reservation.updateOne(
      { _id: delivered.id },
      { volunteer: volunteer._id },
    )
    const request = await setUpRequest()
    await takeVerification(volunteer, 'suspended')
    const VERIFICATION = 'Volunteer verification is required.'

    expectRefusal(
      await send(volunteer, 'get', '/api/deliveries/open'),
      403,
      VERIFICATION,
    )
    expectRefusal(await accept(volunteer, request.id), 403, VERIFICATION)
    expectRefusal(await giveUp(volunteer, id), 403, VERIFICATION)
    expectRefusal(
      await send(volunteer, 'post', `/api/donations/claims/${delivered.id}`),
      403,
      VERIFICATION,
    )
    expect((await stored(request.id)).volunteer).toBeUndefined()
    expect((await stored(id)).volunteer?.equals(volunteer._id)).toBe(true)
  })
})
