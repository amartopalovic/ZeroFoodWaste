import type { PackageStatus, ReservationStatus } from '@zfw/shared'
import cron from 'node-cron'
import request from 'supertest'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { Notification } from '../src/models/Notification.ts'
import { Package, type PackageDocument } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { sendNoVolunteerNotices } from '../src/services/deliveryService.ts'
import { expirePackages } from '../src/services/packageService.ts'
import {
  runTimedActions,
  startTimer,
} from '../src/services/timedActionService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PASSWORD = 'Password1'
const PIN = { latitude: 43.8563, longitude: 18.4131 }

// Everything that nobody may see after the expiry has its own text.
const BUSINESS_PHONE = '+387 33 111 222'
const RECIPIENT_PHONE = '+387 61 333 444'
const VOLUNTEER_PHONE = '+387 62 555 666'
const DELIVERY_ADDRESS = 'Titova 20, third floor'

const RECIPIENT_TEXT =
  'Your reservation of Bread bag expired because it was not collected in time.'
const DONATOR_TEXT = 'Bread bag expired. It was not collected in time.'
const VOLUNTEER_TEXT = 'The delivery of Bread bag was cancelled.'
const NOTICE_TEXT =
  'No volunteer has accepted the delivery of Bread bag yet. You can collect it yourself with your pickup code.'

const WAITING = ['reserved', 'preparing', 'ready'] as const

const minutes = (count: number) => count * 60 * 1000
const after = (date: Date, ms: number) => new Date(date.getTime() + ms)

let passwordHash: string
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD)
  await Reservation.init()
})

afterEach(() => {
  vi.restoreAllMocks()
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
    businessName: 'Pekara Centar',
    phone: BUSINESS_PHONE,
    pickupPin: toPoint(PIN),
  })
const createRecipient = () =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    name: 'Amar T.',
    phone: RECIPIENT_PHONE,
    deliveryPin: toPoint(PIN),
    deliveryAddress: DELIVERY_ADDRESS,
  })
const createVolunteer = () =>
  createUser({
    role: 'volunteer',
    verification: 'verified',
    name: 'Emir K.',
    phone: VOLUNTEER_PHONE,
  })

const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    donator: donator._id,
    title: 'Bread bag',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + minutes(60)),
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
    ...fields,
  })

async function send(
  user: UserDocument,
  method: 'get' | 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  return withoutHash(
    await request(app)
      [method](path)
      .set('Cookie', `${LOGIN_COOKIE}=${createToken(user.id)}`)
      .send(body),
  )
}

const reserve = (user: UserDocument, item: PackageDocument, method: string) =>
  send(user, 'post', `/api/packages/${item.id}/reservation`, { method })
const setStatus = (user: UserDocument, item: PackageDocument, status: string) =>
  send(user, 'patch', `/api/packages/${item.id}/status`, { status })
const edit = (user: UserDocument, item: PackageDocument, body: object) =>
  send(user, 'patch', `/api/packages/${item.id}`, body)
const cancelPackage = (user: UserDocument, item: PackageDocument) =>
  send(user, 'post', `/api/packages/${item.id}/cancel`)
const onReservation = (
  user: UserDocument,
  id: string,
  action: string,
  body?: object,
) => send(user, 'post', `/api/reservations/${id}/${action}`, body)
const deleteAccount = (user: UserDocument) =>
  send(user, 'delete', '/api/users/me', { password: PASSWORD })

const statusOf = async (item: PackageDocument) =>
  (await Package.findById(item._id).orFail()).status
const stored = (id: string) =>
  Reservation.findById(id).select('+pickupCode').orFail()

const messagesOf = async (user: UserDocument) =>
  (await Notification.find({ user: user._id }).sort({ _id: 1 })).map(
    ({ message }) => message,
  )

type SetUp = {
  method?: 'collect' | 'delivery'
  isAccepted?: boolean
  status?: (typeof WAITING)[number]
}

// A reserved package. What was written until now is deleted, so that only the notifications
// of the timed actions are left.
async function setUpReserved({
  method = 'collect',
  isAccepted = false,
  status = 'reserved',
}: SetUp = {}) {
  const donator = await createDonator()
  const recipient = await createRecipient()
  const volunteer = await createVolunteer()
  const item = await createPackage(donator)
  const response = await reserve(recipient, item, method)
  expect(response.status).toBe(201)
  const { id, pickupCode } = response.body.reservation as {
    id: string
    pickupCode: string
  }
  if (isAccepted) {
    const accepted = await onReservation(volunteer, id, 'accept-delivery')
    expect(accepted.status).toBe(200)
  }
  if (status !== 'reserved') await setStatus(donator, item, status)
  await Notification.deleteMany()
  return { donator, recipient, volunteer, item, id, pickupCode }
}

type World = Awaited<ReturnType<typeof setUpReserved>>

async function expectStatus(
  { item, id }: Pick<World, 'item' | 'id'>,
  packageStatus: PackageStatus,
  reservationStatus: ReservationStatus = packageStatus as ReservationStatus,
) {
  expect(await statusOf(item)).toBe(packageStatus)
  expect((await stored(id)).status).toBe(reservationStatus)
}

// Expires the package of the world, at the first moment at which it is due.
const expire = ({ item }: Pick<World, 'item'>) =>
  expirePackages(after(item.pickupUntil, minutes(120)))

describe('a package that nobody reserved', () => {
  test('expires two hours after its deadline, and not a minute earlier', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator)

    await expirePackages(after(item.pickupUntil, minutes(119)))
    expect(await statusOf(item)).toBe('announced')

    await expirePackages(after(item.pickupUntil, minutes(120)))
    expect(await statusOf(item)).toBe('expired')
    expect(await Notification.countDocuments()).toBe(0)
  })

  test('can get a new deadline until then, and not after', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator, {
      pickupUntil: after(new Date(), -minutes(119)),
    })
    const pickupUntil = after(new Date(), minutes(60))
    await expirePackages(new Date())

    const response = await edit(donator, item, { pickupUntil })
    expect(response.status).toBe(200)
    expect(response.body.package.status).toBe('announced')

    // The old deadline does not count any more.
    await expirePackages(after(item.pickupUntil, minutes(120)))
    expect(await statusOf(item)).toBe('announced')

    await expirePackages(after(pickupUntil, minutes(120)))
    expect(await statusOf(item)).toBe('expired')
    expect((await edit(donator, item, { pickupUntil })).status).toBe(409)
  })

  test('is found also when the runs at that time were missed', async () => {
    const item = await createPackage(await createDonator())
    await expirePackages(after(item.pickupUntil, minutes(60 * 24 * 3)))

    expect(await statusOf(item)).toBe('expired')
  })

  test('that gets a new deadline during the run stays announced', async () => {
    const item = await createPackage(await createDonator())
    const now = after(item.pickupUntil, minutes(120))
    const findOneAndUpdate = Package.findOneAndUpdate.bind(Package)
    vi.spyOn(Package, 'findOneAndUpdate').mockImplementationOnce(((
      ...args: Parameters<typeof findOneAndUpdate>
    ) =>
      Package.updateOne({ _id: item._id }, { pickupUntil: now }).then(() =>
        findOneAndUpdate(...args),
      )) as never)
    await expirePackages(now)

    expect(await statusOf(item)).toBe('announced')
  })

  test.each(['pickedUp', 'inDelivery', 'delivered', 'cancelled'] as const)(
    'does not expire when it is %s',
    async (status) => {
      const item = await createPackage(await createDonator(), { status })
      await expire({ item })

      expect(await statusOf(item)).toBe(status)
    },
  )
})

describe('a reserved package', () => {
  test.each(WAITING)(
    'that is %s expires at two hours, with its reservation',
    async (status) => {
      const world = await setUpReserved({ status })

      await expirePackages(after(world.item.pickupUntil, minutes(119)))
      await expectStatus(world, status)

      const now = after(world.item.pickupUntil, minutes(120))
      await expirePackages(now)
      await expectStatus(world, 'expired')
      expect((await stored(world.id)).statusHistory.at(-1)).toMatchObject({
        status: 'expired',
        at: now,
      })
    },
  )

  test('that is in delivery never expires', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    const { donator, id, pickupCode } = world
    await onReservation(donator, id, 'confirm-pickup', { pickupCode })
    await expirePackages(after(world.item.pickupUntil, minutes(60 * 24)))

    await expectStatus(world, 'inDelivery')
  })

  // Between the deadline and the expiry, after a run
  const setUpLate = async (options?: SetUp) => {
    const world = await setUpReserved(options)
    const pickupUntil = after(new Date(), -minutes(119))
    await Package.updateOne({ _id: world.item._id }, { pickupUntil })
    await expirePackages(new Date())
    return world
  }

  test('can still be prepared and collected before that', async () => {
    const world = await setUpLate()
    const { donator, item, id, pickupCode } = world

    expect((await setStatus(donator, item, 'preparing')).status).toBe(200)
    expect((await setStatus(donator, item, 'ready')).status).toBe(200)
    const response = await onReservation(donator, id, 'confirm-pickup', {
      pickupCode,
    })
    expect(response.status).toBe(200)
    await expectStatus(world, 'pickedUp')
  })

  test('can still be accepted by a volunteer before that', async () => {
    const { volunteer, id } = await setUpLate({ method: 'delivery' })

    expect((await onReservation(volunteer, id, 'accept-delivery')).status).toBe(
      200,
    )
  })

  test('can still be cancelled before that', async () => {
    const first = await setUpLate()
    const second = await setUpLate()

    expect((await cancelPackage(first.donator, first.item)).status).toBe(200)
    expect(
      (await onReservation(second.recipient, second.id, 'cancel')).status,
    ).toBe(200)
  })
})

describe('after the expiry', () => {
  test('the recipient can reserve again, also from the same business that day', async () => {
    const world = await setUpReserved()
    await expire(world)
    const other = await createPackage(world.donator)

    expect((await reserve(world.recipient, other, 'collect')).status).toBe(201)
  })

  test('the volunteer can accept another delivery', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    await expire(world)
    const other = await setUpReserved({ method: 'delivery' })

    const response = await onReservation(
      world.volunteer,
      other.id,
      'accept-delivery',
    )
    expect(response.status).toBe(200)
  })

  test('nothing can be done with the package any more', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    const { donator, recipient, volunteer, item, id, pickupCode } = world
    await expire(world)
    const other = await createVolunteer()

    const refused = await Promise.all([
      setStatus(donator, item, 'ready'),
      onReservation(donator, id, 'confirm-pickup', { pickupCode }),
      cancelPackage(donator, item),
      onReservation(recipient, id, 'cancel'),
      onReservation(other, id, 'accept-delivery'),
      onReservation(volunteer, id, 'give-up-delivery'),
      onReservation(volunteer, id, 'delivered'),
      reserve(await createRecipient(), item, 'collect'),
    ])
    expect(refused.map(({ status }) => status)).toEqual(Array(8).fill(409))
    await expectStatus(world, 'expired')
  })

  test('no answer shows a pickup code, a phone number or the recipient', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    const { donator, recipient, volunteer, item, id } = world
    const pickupCode = 'code-for-the-search'
    await Reservation.updateOne({ _id: id }, { pickupCode })
    const admin = await createUser({ role: 'admin' })
    const everyone = [donator, recipient, volunteer, admin]
    const answers = async () => [
      ...(await Promise.all(
        everyone.map((user) => send(user, 'get', `/api/packages/${item.id}`)),
      )),
      await send(donator, 'get', '/api/packages/mine'),
      await send(recipient, 'get', '/api/reservations/mine'),
      await send(volunteer, 'get', '/api/deliveries/mine'),
      await send(volunteer, 'get', '/api/deliveries/open'),
    ]
    const textOf = async () =>
      (await answers()).map(({ text }) => text).join('\n')
    const secrets = [
      pickupCode,
      BUSINESS_PHONE,
      RECIPIENT_PHONE,
      VOLUNTEER_PHONE,
      DELIVERY_ADDRESS,
      recipient.name,
    ]

    // Before, so that the search is known to find them
    const before = await textOf()
    for (const secret of secrets) expect(before).toContain(secret)

    await expire(world)
    const text = await textOf()
    for (const secret of secrets) expect(text).not.toContain(secret)
    expect(text).not.toContain('deliveryPin')
  })

  test('it is on no package, and finished in the own lists', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    const { donator, recipient, volunteer, item, id } = world
    await expire(world)

    for (const user of [donator, recipient, volunteer]) {
      const { body } = await send(user, 'get', `/api/packages/${item.id}`)
      expect(body.package.status).toBe('expired')
      expect(body.package).not.toHaveProperty('reservation')
    }
    const reservations = await send(recipient, 'get', '/api/reservations/mine')
    expect(reservations.body.reservations).toMatchObject([
      { id, status: 'expired', package: { status: 'expired' } },
    ])
    const deliveries = await send(volunteer, 'get', '/api/deliveries/mine')
    expect(deliveries.body.deliveries).toMatchObject([
      { id, status: 'expired', package: { status: 'expired' } },
    ])
    const open = await send(volunteer, 'get', '/api/deliveries/open')
    expect(open.body.deliveries).toEqual([])
  })
})

describe('who is told about the expiry', () => {
  const setSwitch = (user: UserDocument, name: string) =>
    send(user, 'patch', '/api/users/me', {
      notificationPreferences: { [name]: false },
    })

  test('the recipient, the donator and the volunteer, once each', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    await expire(world)
    await expire(world)

    expect(await messagesOf(world.recipient)).toEqual([RECIPIENT_TEXT])
    expect(await messagesOf(world.donator)).toEqual([DONATOR_TEXT])
    expect(await messagesOf(world.volunteer)).toEqual([VOLUNTEER_TEXT])
    const all = await Notification.find()
    expect(all).toHaveLength(3)
    expect(all.map(({ type }) => type).sort()).toEqual([
      'deliveryCancelled',
      'packageExpired',
      'packageExpired',
    ])
    for (const { package: packageId } of all) {
      expect(packageId).toEqual(world.item._id)
    }
  })

  test('no volunteer when none has accepted', async () => {
    const world = await setUpReserved({ method: 'delivery' })
    await expire(world)

    expect(await Notification.countDocuments()).toBe(2)
    expect(await messagesOf(world.volunteer)).toEqual([])
  })

  test.each([
    ['recipient', 'reservationUpdates', 'deliveryUpdates'],
    ['donator', 'packageReservations', 'packageDeliveries'],
    ['volunteer', 'acceptedDeliveries', 'deliveryRequests'],
  ] as const)('the %s only when "%s" is on', async (who, group, otherGroup) => {
    const off = await setUpReserved({ method: 'delivery', isAccepted: true })
    await setSwitch(off[who], group)
    await expire(off)
    expect(await messagesOf(off[who])).toEqual([])
    expect(await Notification.countDocuments()).toBe(2)

    const on = await setUpReserved({ method: 'delivery', isAccepted: true })
    await setSwitch(on[who], otherGroup)
    await expire(on)
    expect(await messagesOf(on[who])).toHaveLength(1)
  })

  test('the package expires also when the notifications cannot be written', async () => {
    const world = await setUpReserved()
    vi.spyOn(Notification, 'insertMany').mockRejectedValue(new Error('No'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expire(world)

    await expectStatus(world, 'expired')
  })
})

describe('the notice after 10 minutes without a volunteer', () => {
  // So many minutes after the reservation was made
  const runAt = async ({ id }: Pick<World, 'id'>, count: number) =>
    sendNoVolunteerNotices(after((await stored(id)).createdAt, minutes(count)))

  test.each(WAITING)(
    'is written at 10 minutes and not at 9, while it is %s',
    async (status) => {
      const world = await setUpReserved({ method: 'delivery', status })

      await runAt(world, 9)
      expect(await Notification.countDocuments()).toBe(0)

      await runAt(world, 10)
      const notifications = await Notification.find()
      expect(notifications).toMatchObject([
        { type: 'collectYourself', message: NOTICE_TEXT, read: false },
      ])
      expect(notifications[0]?.user).toEqual(world.recipient._id)
      expect(notifications[0]?.package).toEqual(world.item._id)
      await expectStatus(world, status)
    },
  )

  test('is written once, also later and after a volunteer gave up', async () => {
    const world = await setUpReserved({ method: 'delivery' })
    const { recipient, volunteer, id } = world
    await runAt(world, 10)
    await runAt(world, 11)
    expect(await messagesOf(recipient)).toEqual([NOTICE_TEXT])

    const accepted = await onReservation(volunteer, id, 'accept-delivery')
    expect(accepted.status).toBe(200)
    await onReservation(volunteer, id, 'give-up-delivery')
    await Notification.deleteMany()
    await runAt(world, 30)
    expect(await Notification.countDocuments()).toBe(0)
  })

  test('waits while a volunteer has it, and comes when they give up', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    await runAt(world, 10)
    expect(await messagesOf(world.recipient)).toEqual([])

    await onReservation(world.volunteer, world.id, 'give-up-delivery')
    await Notification.deleteMany()
    await runAt(world, 20)
    expect(await messagesOf(world.recipient)).toEqual([NOTICE_TEXT])
  })

  test('is not written for a reservation to collect', async () => {
    await runAt(await setUpReserved(), 30)

    expect(await Notification.countDocuments()).toBe(0)
  })

  test.each(['cancelled', 'expired', 'pickedUp'])(
    'is not written for a delivery that is %s',
    async (status) => {
      const world = await setUpReserved({ method: 'delivery' })
      await Reservation.updateOne({ _id: world.id }, { status })
      await runAt(world, 30)

      expect(await Notification.countDocuments()).toBe(0)
    },
  )

  test('is not written with the switch off, also not when it is on again later', async () => {
    const world = await setUpReserved({ method: 'delivery' })
    const setSwitch = (deliveryUpdates: boolean) =>
      send(world.recipient, 'patch', '/api/users/me', {
        notificationPreferences: { deliveryUpdates },
      })
    await setSwitch(false)
    await runAt(world, 10)
    await setSwitch(true)
    await runAt(world, 11)

    expect(await Notification.countDocuments()).toBe(0)
  })

  test('goes to everyone who waits', async () => {
    const worlds = [
      await setUpReserved({ method: 'delivery' }),
      await setUpReserved({ method: 'delivery' }),
      await setUpReserved({ method: 'delivery' }),
    ]
    await sendNoVolunteerNotices(after(new Date(), minutes(10)))

    for (const { recipient } of worlds) {
      expect(await messagesOf(recipient)).toEqual([NOTICE_TEXT])
    }
  })

  test('is written once by runs at the same moment', async () => {
    const world = await setUpReserved({ method: 'delivery' })
    await Promise.all([10, 10, 10, 11].map((count) => runAt(world, count)))

    expect(await messagesOf(world.recipient)).toEqual([NOTICE_TEXT])
  })
})

describe('an expiry at the same moment', () => {
  test('as other runs happens once', async () => {
    for (let round = 0; round < 5; round++) {
      const world = await setUpReserved({
        method: 'delivery',
        isAccepted: true,
      })
      await Promise.all([expire(world), expire(world), expire(world)])

      await expectStatus(world, 'expired')
      expect(
        (await stored(world.id)).statusHistory.map(({ status }) => status),
      ).toEqual(['reserved', 'expired'])
      expect(await Notification.countDocuments()).toBe(3)
    }
  })

  test.each([
    ['a pickup', false, 'pickedUp'],
    ['a pickup by a volunteer', true, 'inDelivery'],
  ] as const)(
    'as %s: only one of the two succeeds',
    async (_case, isAccepted, collected) => {
      for (let round = 0; round < 10; round++) {
        const world = await setUpReserved({ method: 'delivery', isAccepted })
        const { donator, id, pickupCode } = world
        const [confirmed] = await Promise.all([
          onReservation(donator, id, 'confirm-pickup', { pickupCode }),
          expire(world),
        ])

        const isCollected = confirmed.status === 200
        if (!isCollected) expect(confirmed.status).toBe(409)
        await expectStatus(world, isCollected ? collected : 'expired')
        const told = await Notification.countDocuments({
          type: 'packageExpired',
        })
        expect(told).toBe(isCollected ? 0 : 2)
        await Notification.deleteMany()
      }
    },
  )

  // Forces the moment after the run has changed the package and before it changes the
  // reservation.
  test('as a pickup in the middle of the run: the pickup counts', async () => {
    const world = await setUpReserved()
    const { donator, id, pickupCode } = world
    const findOneAndUpdate = Reservation.findOneAndUpdate.bind(Reservation)
    let confirmed: { status: number } | undefined
    vi.spyOn(Reservation, 'findOneAndUpdate').mockImplementationOnce((async (
      ...args: Parameters<typeof findOneAndUpdate>
    ) => {
      expect(await statusOf(world.item)).toBe('expired')
      confirmed = await onReservation(donator, id, 'confirm-pickup', {
        pickupCode,
      })
      return findOneAndUpdate(...args)
    }) as never)
    await expire(world)

    expect(confirmed?.status).toBe(200)
    await expectStatus(world, 'pickedUp')
    expect(await Notification.countDocuments()).toBe(0)
  })

  test.each(['donator', 'recipient'] as const)(
    'as a cancellation by the %s: only one of the two succeeds',
    async (who) => {
      for (let round = 0; round < 10; round++) {
        const world = await setUpReserved()
        const [cancelled] = await Promise.all([
          who === 'donator'
            ? cancelPackage(world.donator, world.item)
            : onReservation(world.recipient, world.id, 'cancel'),
          expire(world),
        ])

        const isCancelled = cancelled.status === 200
        if (!isCancelled) expect(cancelled.status).toBe(409)
        const { status, statusHistory } = await stored(world.id)
        expect(status).toBe(isCancelled ? 'cancelled' : 'expired')
        expect(statusHistory).toHaveLength(2)
        if (who === 'donator') expect(await statusOf(world.item)).toBe(status)
        const told = await Notification.countDocuments({
          type: 'packageExpired',
        })
        expect(told).toBe(isCancelled ? 0 : 2)
        await Notification.deleteMany()
      }
    },
  )

  test('as a volunteer accepting tells them, or refuses them', async () => {
    for (let round = 0; round < 10; round++) {
      const world = await setUpReserved({ method: 'delivery' })
      const { volunteer, id } = world
      const [accepted] = await Promise.all([
        onReservation(volunteer, id, 'accept-delivery'),
        expire(world),
      ])

      await expectStatus(world, 'expired')
      expect(await messagesOf(volunteer)).toEqual(
        accepted.status === 200 ? [VOLUNTEER_TEXT] : [],
      )
    }
  })
})

describe('a run that stops halfway', () => {
  test('is finished by the next one', async () => {
    const world = await setUpReserved()
    vi.spyOn(Reservation, 'findOneAndUpdate').mockRejectedValueOnce(
      new Error('Connection lost'),
    )
    await expect(expire(world)).rejects.toThrow('Connection lost')
    await expectStatus(world, 'expired', 'reserved')

    await expire(world)
    await expectStatus(world, 'expired')
    expect(await messagesOf(world.recipient)).toEqual([RECIPIENT_TEXT])
  })
})

describe('the timer', () => {
  test('runs both actions, the expiry first', async () => {
    const due = await setUpReserved({ method: 'delivery' })
    const open = await setUpReserved({ method: 'delivery' })
    const now = after(due.item.pickupUntil, minutes(120))
    await Package.updateOne({ _id: open.item._id }, { pickupUntil: now })
    await runTimedActions(now)

    expect(await messagesOf(due.recipient)).toEqual([RECIPIENT_TEXT])
    expect(await messagesOf(open.recipient)).toEqual([NOTICE_TEXT])
  })

  test('logs an action that fails and carries on with the other', async () => {
    const { recipient } = await setUpReserved({ method: 'delivery' })
    const failure = new Error('Connection lost')
    vi.spyOn(Package, 'find').mockImplementationOnce(() => {
      throw failure
    })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await runTimedActions(after(new Date(), minutes(10)))

    expect(log).toHaveBeenCalledWith('A timed action failed:', failure)
    expect(await messagesOf(recipient)).toEqual([NOTICE_TEXT])
  })

  test('is not running in the tests, and can be started and stopped', async () => {
    expect(cron.getTasks().size).toBe(0)
    const stop = startTimer()
    const [task] = cron.getTasks().values()
    const next = task?.getNextRuns(2) ?? []

    expect(cron.getTasks().size).toBe(1)
    expect(Number(next[1]) - Number(next[0])).toBe(minutes(1))

    await stop()
    expect(cron.getTasks().size).toBe(0)
  })

  test('does not overtake a slow run, and waits for it when it is stopped', async () => {
    const stop = startTimer()
    const [task] = cron.getTasks().values()
    let finish = () => {}
    const slow = new Promise<never[]>((resolve) => {
      finish = () => resolve([])
    })
    const find = vi
      .spyOn(Package, 'find')
      .mockImplementationOnce((() => ({ select: () => slow })) as never)

    const firstRun = task?.execute()
    await vi.waitFor(() => expect(find).toHaveBeenCalledOnce())
    await task?.execute()
    expect(find).toHaveBeenCalledOnce()

    let isStopped = false
    const stopped = stop().then(() => {
      isStopped = true
    })
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(isStopped).toBe(false)

    finish()
    await Promise.all([firstRun, stopped])
    expect(isStopped).toBe(true)
  })
})

describe('deleting an account', () => {
  test("deletes the user's notifications and nobody else's", async () => {
    const { donator, recipient } = await setUpReserved()
    const write = (user: UserDocument) =>
      Notification.create({
        user: user._id,
        type: 'packageReserved',
        message: 'Test',
        package: '000000000000000000000000',
      })
    for (const user of [donator, recipient, recipient]) await write(user)

    expect((await deleteAccount(recipient)).status).toBe(204)
    expect(await messagesOf(recipient)).toEqual([])
    // Their own, and the one about the cancelled reservation
    expect(await messagesOf(donator)).toHaveLength(2)
  })

  test('keeps them when it is refused', async () => {
    const world = await setUpReserved({ method: 'delivery', isAccepted: true })
    const { donator, recipient, id, pickupCode } = world
    const wrongPassword = await send(recipient, 'delete', '/api/users/me', {
      password: 'Password2',
    })
    await onReservation(donator, id, 'confirm-pickup', { pickupCode })
    const inDelivery = await deleteAccount(recipient)

    expect([wrongPassword.status, inDelivery.status]).toEqual([400, 409])
    expect(await messagesOf(recipient)).toEqual([
      'Emir K. is on the way with Bread bag.',
    ])
  })
})
