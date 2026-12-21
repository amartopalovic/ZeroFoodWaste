import { PACKAGE_STATUSES, type PackageStatus } from '@zfw/shared'
import request from 'supertest'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import app from '../src/app.ts'
import { Notification } from '../src/models/Notification.ts'
import { Package, type PackageDocument } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PIN = { latitude: 43.8563, longitude: 18.4131 }
const HOUR = 60 * 60 * 1000
const PHONE = '+387 61 333 444'

const IN_DELIVERY =
  'This package is in delivery. Remove it after it is delivered.'
const UNKNOWN = { message: 'This package does not exist.' }
const CANCELLED_BY_ADMIN = 'Bread bag was cancelled by the admin.'
const DELIVERY_CANCELLED = 'The delivery of Bread bag was cancelled.'

let admin: UserDocument
beforeAll(async () => {
  await Reservation.init()
  await User.init()
})
beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'The Admin' })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

let userNumber = 0
const createUser = (fields: object = {}) =>
  User.create({
    name: 'Test User',
    email: `user${++userNumber}@example.com`,
    passwordHash: 'not-a-real-hash',
    role: 'volunteer',
    verification: 'verified',
    phone: PHONE,
    ...fields,
  })
const createDonator = () =>
  createUser({
    role: 'donator',
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
  })
const createRecipient = () =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    name: 'Amar T.',
    deliveryPin: toPoint(PIN),
    deliveryAddress: 'Titova 20',
  })
const createVolunteer = () => createUser({ name: 'Emir K.' })

const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    donator: donator._id,
    title: 'Bread bag',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + HOUR),
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
    ...fields,
  })

async function send(
  user: UserDocument | undefined,
  method: 'get' | 'post' | 'patch' | 'delete',
  path: string,
  body?: object,
) {
  const call = request(app)[method](`/api${path}`)
  if (user) call.set('Cookie', `${LOGIN_COOKIE}=${createToken(user.id)}`)
  return withoutHash(await call.send(body))
}

const list = (query: object = {}) =>
  send(
    admin,
    'get',
    `/admin/packages?${new URLSearchParams(query as Record<string, string>)}`,
  )
const remove = (item: { id: string }) =>
  send(admin, 'delete', `/admin/packages/${item.id}`)
const getStats = async () => (await send(admin, 'get', '/admin/stats')).body

const reserve = (user: UserDocument, item: PackageDocument, method: string) =>
  send(user, 'post', `/packages/${item.id}/reservation`, { method })
const onReservation = (
  user: UserDocument,
  id: string,
  action: string,
  body?: object,
) => send(user, 'post', `/reservations/${id}/${action}`, body)

const messagesOf = async (user: UserDocument) =>
  (await Notification.find({ user: user._id }).sort({ _id: 1 })).map(
    ({ message }) => message,
  )

// A package reserved for delivery. Only the notifications written after this are left.
async function setUpReserved({ isAccepted = true, status = 'reserved' } = {}) {
  const donator = await createDonator()
  const recipient = await createRecipient()
  const volunteer = await createVolunteer()
  const item = await createPackage(donator)
  const response = await reserve(recipient, item, 'delivery')
  expect(response.status).toBe(201)
  const { id, pickupCode } = response.body.reservation as {
    id: string
    pickupCode: string
  }
  if (isAccepted) await onReservation(volunteer, id, 'accept-delivery')
  if (status !== 'reserved') {
    await send(donator, 'patch', `/packages/${item.id}/status`, { status })
  }
  await Notification.deleteMany()
  return { donator, recipient, volunteer, item, id, pickupCode }
}

type World = Awaited<ReturnType<typeof setUpReserved>>

const collect = ({ donator, id, pickupCode }: World) =>
  onReservation(donator, id, 'confirm-pickup', { pickupCode })

const expectGone = async ({ _id, id }: PackageDocument) => {
  expect(await Package.findById(_id)).toBeNull()
  expect(await Reservation.countDocuments({ package: _id })).toBe(0)
  const page = await send(admin, 'get', `/packages/${id}`)
  expect(page.status).toBe(404)
  expect(page.body).toEqual(UNKNOWN)
}

describe('who may use the routes', () => {
  const callAll = async (user?: UserDocument) => {
    const item = await createPackage(user ?? admin)
    const responses = [
      await send(user, 'get', '/admin/packages'),
      await send(user, 'delete', `/admin/packages/${item.id}`),
      await send(user, 'get', '/admin/stats'),
    ]
    expect(await Package.findById(item._id)).not.toBeNull()
    return responses.map(({ status }) => status)
  }

  test.each(['donator', 'recipient', 'volunteer'])(
    'a %s is refused',
    async (role) => {
      expect(await callAll(await createUser({ role }))).toEqual([403, 403, 403])
    },
  )

  test('a visitor is refused', async () => {
    expect(await callAll()).toEqual([401, 401, 401])
  })
})

describe('the list of packages', () => {
  const titlesIn = (response: { body: { packages: { title: string }[] } }) =>
    response.body.packages.map(({ title }) => title)

  test('has pages of 20, newest first, with every status', async () => {
    const donator = await createDonator()
    for (let number = 1; number <= 41; number++) {
      await createPackage(donator, {
        title: `Bag ${number}`,
        status: PACKAGE_STATUSES[number % PACKAGE_STATUSES.length],
      })
    }
    const pages = [
      await list(),
      await list({ page: 2 }),
      await list({ page: 3 }),
    ]

    expect(pages.map(({ body }) => body.packages.length)).toEqual([20, 20, 1])
    expect(pages.flatMap(titlesIn)).toEqual(
      Array.from({ length: 41 }, (_, index) => `Bag ${41 - index}`),
    )
    expect(pages.map(({ body }) => ({ ...body, packages: 0 }))).toEqual(
      [1, 2, 3].map((page) => ({ packages: 0, page, pageCount: 3, total: 41 })),
    )
  })

  test('is one empty page without packages, and empty after the last page', async () => {
    const empty = { packages: [], pageCount: 1, total: 0 }

    expect((await list()).body).toEqual({ ...empty, page: 1 })
    expect((await list({ page: 7 })).body).toEqual({ ...empty, page: 7 })
  })

  test('is searched by a part of the title or of the business name', async () => {
    const donator = await createDonator()
    await createPackage(donator, { title: 'Čokoladni kolač' })
    await createPackage(donator, {
      title: 'Soup',
      businessName: 'Kolači i torte',
    })
    await createPackage(donator, { title: 'Other', description: 'kolač' })

    expect(titlesIn(await list({ search: ' KOLAČ ' }))).toEqual([
      'Soup',
      'Čokoladni kolač',
    ])
    expect(titlesIn(await list({ search: 'čoko' }))).toEqual([
      'Čokoladni kolač',
    ])
    expect(titlesIn(await list({ search: 'torte' }))).toEqual(['Soup'])
    expect(titlesIn(await list({ search: 'nothing' }))).toEqual([])
  })

  test('is filtered by status, also together with a search and pages', async () => {
    const donator = await createDonator()
    for (let number = 1; number <= 21; number++) {
      await createPackage(donator, {
        title: `Bag ${number}`,
        status: 'expired',
      })
    }
    await createPackage(donator, { title: 'Bag open' })
    await createPackage(donator, { title: 'Soup', status: 'expired' })

    expect((await list({ status: 'expired' })).body.total).toBe(22)
    expect(titlesIn(await list({ status: 'announced' }))).toEqual(['Bag open'])
    const both = await list({ status: 'expired', search: 'bag', page: 2 })
    expect(titlesIn(both)).toEqual(['Bag 1'])
    expect(both.body).toMatchObject({ page: 2, pageCount: 2, total: 21 })
  })

  test.each([...'.*+?^$()[]{}|\\', '.*', '(a|b)', '[a-z]+', '\0'])(
    'searches for %j as it is',
    async (text) => {
      const donator = await createDonator()
      await createPackage(donator, { title: `Odd ${text} bag` })
      await createPackage(donator, { businessName: `Odd ${text} shop` })
      await createPackage(donator)
      const response = await list({ search: `odd ${text}` })

      expect(response.status).toBe(200)
      expect(response.body.total).toBe(2)
    },
  )

  test.each([
    ['page=0', 'page', 'The page must be a whole number from 1.'],
    ['status=lost', 'status', 'This status does not exist.'],
    [
      `search=${'x'.repeat(201)}`,
      'search',
      'The search can have at most 200 characters.',
    ],
  ])('refuses the query %s', async (query, field, message) => {
    const response = await send(admin, 'get', `/admin/packages?${query}`)

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([{ field, message }])
  })

  test('shows each package as the admin sees it elsewhere, with the names', async () => {
    const world = await setUpReserved({ isAccepted: false })
    const { volunteer, item, id } = world
    const pickupCode = 'code-for-the-search'
    await Reservation.updateOne({ _id: id }, { pickupCode })
    const names = async () => {
      const response = await list()
      const page = await send(admin, 'get', `/packages/${item.id}`)
      expect(response.body.packages).toEqual([page.body.package])
      expect(response.text).not.toContain(pickupCode)
      expect(response.text).not.toContain(PHONE)
      expect(response.text).not.toContain('Titova')
      return response.body.packages[0].reservation
    }

    expect(await names()).toEqual({
      id,
      method: 'delivery',
      recipientName: 'Amar T.',
    })
    await onReservation(volunteer, id, 'accept-delivery')
    expect(await names()).toEqual({
      id,
      method: 'delivery',
      recipientName: 'Amar T.',
      volunteerName: 'Emir K.',
    })
  })
})

describe('removing a package', () => {
  test.each(['cancelled', 'expired'] as const)(
    'deletes one that is %s, without telling anyone',
    async (status) => {
      const item = await createPackage(await createDonator(), { status })
      const other = await createPackage(await createDonator(), { status })
      const response = await remove(item)

      expect(response.status).toBe(204)
      expect(response.text).toBe('')
      await expectGone(item)
      expect((await list()).body.packages).toMatchObject([{ id: other.id }])
      expect(await Notification.countDocuments()).toBe(0)
    },
  )

  test('deletes a delivered one from everyone’s lists, and keeps the notifications', async () => {
    const world = await setUpReserved()
    const { donator, recipient, volunteer, item, id } = world
    // An older reservation of the same package, by someone who cancelled
    const { _id, ...older } = (await Reservation.findById(id)
      .select('+pickupCode')
      .orFail()
      .lean()) as Record<string, unknown>
    expect(_id).toBeDefined()
    await Reservation.create({
      ...older,
      recipient: (await createRecipient())._id,
      volunteer: undefined,
      status: 'cancelled',
    })
    await collect(world)
    await onReservation(volunteer, id, 'delivered')
    const told = await Notification.find().lean()
    expect(told.length).toBeGreaterThan(0)
    expect(await Reservation.countDocuments({ package: item._id })).toBe(2)

    expect((await remove(item)).status).toBe(204)
    await expectGone(item)
    const lists = [
      await send(donator, 'get', '/packages/mine'),
      await send(recipient, 'get', '/reservations/mine'),
      await send(volunteer, 'get', '/deliveries/mine'),
      await list(),
    ]
    expect(lists.map(({ status }) => status)).toEqual([200, 200, 200, 200])
    expect(lists[0]?.body.packages).toEqual([])
    expect(lists[1]?.body.reservations).toEqual([])
    expect(lists[2]?.body.deliveries).toEqual([])
    expect(lists[3]?.body.packages).toEqual([])
    expect(await Notification.find().lean()).toEqual(told)
  })

  test('leaves the other packages and reservations alone', async () => {
    const first = await setUpReserved()
    const second = await setUpReserved()
    await remove(first.item)

    expect(await Package.countDocuments()).toBe(1)
    expect((await Reservation.find()).map(({ id }) => id)).toEqual([second.id])
  })

  test('deletes one that is announced, without telling anyone', async () => {
    const item = await createPackage(await createDonator())

    expect((await remove(item)).status).toBe(204)
    await expectGone(item)
    expect(await Notification.countDocuments()).toBe(0)
  })

  test.each(['reserved', 'preparing', 'ready'])(
    'cancels one that is %s first, so both people are told and free again',
    async (status) => {
      const world = await setUpReserved({ status })
      const { donator, recipient, volunteer, item } = world
      expect((await remove(item)).status).toBe(204)

      await expectGone(item)
      expect(await messagesOf(recipient)).toEqual([CANCELLED_BY_ADMIN])
      expect(await messagesOf(volunteer)).toEqual([DELIVERY_CANCELLED])
      expect(await messagesOf(donator)).toEqual([])

      const next = await createPackage(donator)
      const reserved = await reserve(recipient, next, 'delivery')
      expect(reserved.status).toBe(201)
      const accepted = await onReservation(
        volunteer,
        reserved.body.reservation.id,
        'accept-delivery',
      )
      expect(accepted.status).toBe(200)
    },
  )

  test('is refused while it is in delivery, and nothing changes', async () => {
    const world = await setUpReserved()
    await collect(world)
    const everything = async () => [
      await Package.find().lean(),
      await Reservation.find().lean(),
      await Notification.find().lean(),
    ]
    const before = await everything()
    const response = await remove(world.item)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: IN_DELIVERY })
    expect(await everything()).toEqual(before)

    await onReservation(world.volunteer, world.id, 'delivered')
    expect((await remove(world.item)).status).toBe(204)
  })

  test.each(['unknown', '000000000000000000000000'])(
    'answers 404 for the id %s',
    async (id) => {
      const response = await remove({ id })

      expect(response.status).toBe(404)
      expect(response.body).toEqual(UNKNOWN)
    },
  )

  test('answers 404 the second time', async () => {
    const item = await createPackage(await createDonator())
    await remove(item)

    expect((await remove(item)).status).toBe(404)
  })

  test('can be tried again after a failure in between', async () => {
    const { item } = await setUpReserved()
    vi.spyOn(Package, 'deleteOne').mockImplementationOnce(() => {
      throw new Error('Connection lost')
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect((await remove(item)).status).toBe(500)
    expect((await remove(item)).status).toBe(204)
    await expectGone(item)
  })
})

describe('a removal at the same moment', () => {
  test('as a pickup: only one of the two succeeds', async () => {
    for (let round = 0; round < 10; round++) {
      const world = await setUpReserved({ isAccepted: round % 2 === 0 })
      const [collected, removed] = await Promise.all([
        collect(world),
        remove(world.item),
      ])

      if (removed.status === 204) {
        // One that the recipient collects themselves may also be removed right after it.
        if (collected.status === 200) expect(round % 2).toBe(1)
        await expectGone(world.item)
      } else {
        expect([collected.status, removed.status]).toEqual([200, 409])
        const item = await Package.findById(world.item._id).orFail()
        const reservation = await Reservation.findById(world.id).orFail()
        expect(item.status).toBe(reservation.status)
      }
    }
  })

  // Forces the moment after the package was cancelled and before its reservation.
  test('as a pickup in the middle: refused like a cancellation', async () => {
    const world = await setUpReserved()
    const findOneAndUpdate = Reservation.findOneAndUpdate.bind(Reservation)
    vi.spyOn(Reservation, 'findOneAndUpdate').mockImplementationOnce((async (
      ...args: Parameters<typeof findOneAndUpdate>
    ) => {
      await Reservation.updateOne({ _id: world.id }, { status: 'inDelivery' })
      return findOneAndUpdate(...args)
    }) as never)
    const response = await remove(world.item)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This package can no longer be cancelled.',
    })
    const item = await Package.findById(world.item._id).orFail()
    expect(item.status).toBe('inDelivery')
    expect(await Reservation.countDocuments()).toBe(1)
  })

  test('as a reservation leaves no reservation without its package', async () => {
    for (let round = 0; round < 10; round++) {
      const recipient = await createRecipient()
      const item = await createPackage(await createDonator())
      const [reserved, removed] = await Promise.all([
        reserve(recipient, item, 'collect'),
        remove(item),
      ])

      expect(removed.status).toBe(204)
      expect([201, 404, 409]).toContain(reserved.status)
      await expectGone(item)
      const mine = await send(recipient, 'get', '/reservations/mine')
      expect(mine.body).toEqual({ reservations: [] })
    }
  })

  // Forces the moment after the recipient got the package and before the reservation exists.
  test('as a reservation in the middle: the reservation is refused', async () => {
    const recipient = await createRecipient()
    const item = await createPackage(await createDonator())
    const create = Reservation.create.bind(Reservation)
    vi.spyOn(Reservation, 'create').mockImplementationOnce((async (
      fields: object,
    ) => {
      expect((await remove(item)).status).toBe(204)
      return create(fields as never)
    }) as never)
    const response = await reserve(recipient, item, 'collect')

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This package is no longer available.',
    })
    await expectGone(item)
  })
})

describe('the statistics', () => {
  const WEEK = 168 * HOUR

  // Writes the times directly, because Mongoose sets them itself.
  const setTimes = (
    model: typeof User | typeof Package,
    { _id }: { _id: unknown },
    times: { createdAt?: Date; updatedAt?: Date },
  ) => model.collection.updateOne({ _id } as never, { $set: times })

  test('are all zero at the start, and do not count the admin', async () => {
    const zero = { total: 0, last7Days: 0 }

    expect(await getStats()).toEqual({
      users: { donator: zero, recipient: zero, volunteer: zero },
      packages: {
        posted: zero,
        collected: zero,
        delivered: zero,
        expired: zero,
        cancelled: zero,
      },
    })
  })

  test('count the users of each role by the time of signup', async () => {
    const now = Date.now()
    vi.useFakeTimers({ toFake: ['Date'], now })
    const counts = { donator: [3, 1], recipient: [2, 2], volunteer: [4, 0] }
    for (const [role, [total = 0, recent = 0]] of Object.entries(counts)) {
      for (let index = 0; index < total; index++) {
        const user = await createUser({ role, blocked: index === 0 })
        // One is exactly on the border, and the others just outside it or long ago.
        const age = index < recent ? WEEK : WEEK + 1 + index * WEEK
        await setTimes(User, user, { createdAt: new Date(now - age) })
      }
    }

    expect((await getStats()).users).toEqual({
      donator: { total: 3, last7Days: 1 },
      recipient: { total: 2, last7Days: 2 },
      volunteer: { total: 4, last7Days: 0 },
    })
  })

  test('count the packages: posted by the time of posting, the others by the last change', async () => {
    const now = Date.now()
    vi.useFakeTimers({ toFake: ['Date'], now })
    const donator = await createDonator()
    const recently = new Date(now - WEEK)
    const before = new Date(now - WEEK - 1)
    const create = async (
      status: PackageStatus,
      createdAt: Date,
      updatedAt: Date,
    ) =>
      setTimes(Package, await createPackage(donator, { status }), {
        createdAt,
        updatedAt,
      })
    for (const status of PACKAGE_STATUSES) {
      await create(status, before, before)
      await create(status, before, recently)
      await create(status, recently, recently)
    }
    await create('delivered', before, recently)
    await create('expired', before, before)

    expect((await getStats()).packages).toEqual({
      posted: { total: 29, last7Days: 9 },
      collected: { total: 3, last7Days: 2 },
      delivered: { total: 4, last7Days: 3 },
      expired: { total: 4, last7Days: 2 },
      cancelled: { total: 3, last7Days: 2 },
    })
  })

  test('follow a real package until it is removed', async () => {
    const world = await setUpReserved()
    const counts = async () => {
      const { posted, collected, delivered, cancelled } = (await getStats())
        .packages
      return [posted, collected, delivered, cancelled].map(
        ({ last7Days }) => last7Days,
      )
    }
    expect(await counts()).toEqual([1, 0, 0, 0])
    await collect(world)
    expect(await counts()).toEqual([1, 0, 0, 0])
    await onReservation(world.volunteer, world.id, 'delivered')
    expect(await counts()).toEqual([1, 0, 1, 0])
    await remove(world.item)
    expect(await counts()).toEqual([0, 0, 0, 0])
  })
})
