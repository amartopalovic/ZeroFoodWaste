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
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PASSWORD = 'Password1'
const PIN = { latitude: 43.8563, longitude: 18.4131 }
const BLOCKED = 'Your account is blocked. Contact the administrator.'
const IN_DELIVERY =
  'This user has a package in delivery. Block them after it is delivered.'

const CANCELLED_BY_ADMIN = 'Bread bag was cancelled by the admin.'
const DELIVERY_CANCELLED = 'The delivery of Bread bag was cancelled.'
const RESERVATION_CANCELLED =
  'The reservation of Bread bag was cancelled by the admin.'

const hours = (count: number) => count * 60 * 60 * 1000

let passwordHash: string
let admin: UserDocument
beforeAll(async () => {
  passwordHash = await hashPassword(PASSWORD)
  await Reservation.init()
  await User.init()
})
beforeEach(async () => {
  admin = await createUser({ role: 'admin', name: 'The Admin' })
})
afterEach(() => {
  vi.restoreAllMocks()
})

let userNumber = 0
const createUser = (fields: object = {}) =>
  User.create({
    name: 'Test User',
    email: `user${++userNumber}@example.com`,
    passwordHash,
    role: 'volunteer',
    ...fields,
  })
const createDonator = () =>
  createUser({
    role: 'donator',
    name: 'Dona T.',
    businessName: 'Pekara Centar',
    address: 'Ferhadija 1',
    phone: '+387 33 111 222',
    pickupPin: toPoint(PIN),
  })
const createRecipient = (fields: object = {}) =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    name: 'Amar T.',
    deliveryPin: toPoint(PIN),
    deliveryAddress: 'Titova 20',
    ...fields,
  })
const createVolunteer = () =>
  createUser({ name: 'Emir K.', verification: 'verified' })

const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    donator: donator._id,
    title: 'Bread bag',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + hours(1)),
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
    ...fields,
  })

async function send(
  user: UserDocument | undefined,
  method: 'get' | 'post' | 'patch',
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
    `/admin/users?${new URLSearchParams(query as Record<string, string>)}`,
  )
const edit = (user: { id: string }, body: object) =>
  send(admin, 'patch', `/admin/users/${user.id}`, body)
const block = (user: UserDocument) => edit(user, { blocked: true })
const unblock = (user: UserDocument) => edit(user, { blocked: false })

const onReservation = (
  user: UserDocument,
  id: string,
  action: string,
  body?: object,
) => send(user, 'post', `/reservations/${id}/${action}`, body)
const reserve = (user: UserDocument, item: PackageDocument, method: string) =>
  send(user, 'post', `/packages/${item.id}/reservation`, { method })
const logIn = async ({ email }: UserDocument) =>
  withoutHash(
    await request(app)
      .post('/api/auth/login')
      .send({ email, password: PASSWORD }),
  )

const load = (user: UserDocument) => User.findById(user._id).orFail()
const statusOf = async (item: PackageDocument) =>
  (await Package.findById(item._id).orFail()).status
const stored = (id: string) =>
  Reservation.findById(id).select('+pickupCode').orFail()
const messagesOf = async (user: UserDocument) =>
  (await Notification.find({ user: user._id }).sort({ _id: 1 })).map(
    ({ message }) => message,
  )

type SetUp = {
  isAccepted?: boolean
  status?: 'reserved' | 'preparing' | 'ready'
}

// A package reserved for delivery. Only the notifications written after this are left.
async function setUpReserved({
  isAccepted = true,
  status = 'reserved',
}: SetUp = {}) {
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
  if (isAccepted) {
    const accepted = await onReservation(volunteer, id, 'accept-delivery')
    expect(accepted.status).toBe(200)
  }
  if (status !== 'reserved') {
    await send(donator, 'patch', `/packages/${item.id}/status`, { status })
  }
  await Notification.deleteMany()
  return { donator, recipient, volunteer, item, id, pickupCode }
}

type World = Awaited<ReturnType<typeof setUpReserved>>

const collect = ({ donator, id, pickupCode }: World) =>
  onReservation(donator, id, 'confirm-pickup', { pickupCode })

describe('who may use the routes', () => {
  test.each(['donator', 'recipient', 'volunteer'])(
    'a %s is refused',
    async (role) => {
      const user = await createUser({ role })
      for (const response of [
        await send(user, 'get', '/admin/users'),
        await send(user, 'patch', `/admin/users/${user.id}`, { name: 'Other' }),
      ]) {
        expect(response.status).toBe(403)
        expect(response.body).toEqual({
          message: 'Your role does not allow this action.',
        })
      }
      expect((await load(user)).name).toBe('Test User')
    },
  )

  test('a visitor is refused', async () => {
    for (const response of [
      await send(undefined, 'get', '/admin/users'),
      await send(undefined, 'patch', `/admin/users/${admin.id}`, {}),
    ]) {
      expect(response.status).toBe(401)
    }
  })
})

describe('the list of users', () => {
  const namesIn = (response: { body: { users: { name: string }[] } }) =>
    response.body.users.map(({ name }) => name)

  test('has pages of 20, newest first', async () => {
    // With the admin, who is older, that makes 45.
    for (let number = 1; number <= 44; number++) {
      await createUser({ name: `User ${number}` })
    }
    const pages = [
      await list(),
      await list({ page: 2 }),
      await list({ page: 3 }),
    ]

    expect(pages.map(({ body }) => body.users.length)).toEqual([20, 20, 5])
    expect(pages.flatMap(namesIn)).toEqual([
      ...Array.from({ length: 44 }, (_, index) => `User ${44 - index}`),
      'The Admin',
    ])
    expect(pages.map(({ body }) => ({ ...body, users: 0 }))).toEqual(
      [1, 2, 3].map((page) => ({ users: 0, page, pageCount: 3, total: 45 })),
    )
  })

  test('is empty on a page after the last one', async () => {
    for (const page of [2, Number.MAX_SAFE_INTEGER]) {
      const response = await list({ page })
      expect(response.status).toBe(200)
      expect(response.body).toEqual({ users: [], page, pageCount: 1, total: 1 })
    }
  })

  test('has one page also when nobody matches', async () => {
    expect((await list({ search: 'nobody' })).body).toEqual({
      users: [],
      page: 1,
      pageCount: 1,
      total: 0,
    })
  })

  test('shows what the admin may see of each user, and nothing else', async () => {
    const donator = await createDonator()
    const recipient = await createRecipient({
      recipientType: 'organization',
      organizationName: 'Merhamet',
      blocked: true,
      resetTokenHash: 'hash',
      resetTokenExpiresAt: new Date(),
    })
    const { body } = await list()

    expect(body.users).toEqual([
      {
        id: recipient.id,
        name: 'Amar T.',
        email: recipient.email,
        role: 'recipient',
        recipientType: 'organization',
        organizationName: 'Merhamet',
        blocked: true,
        createdAt: recipient.createdAt.toISOString(),
      },
      {
        id: donator.id,
        name: 'Dona T.',
        email: donator.email,
        role: 'donator',
        phone: '+387 33 111 222',
        businessName: 'Pekara Centar',
        address: 'Ferhadija 1',
        closingTime: '21:00',
        blocked: false,
        createdAt: donator.createdAt.toISOString(),
      },
      {
        id: admin.id,
        name: 'The Admin',
        email: admin.email,
        role: 'admin',
        blocked: false,
        createdAt: admin.createdAt.toISOString(),
      },
    ])
  })

  test('is searched by a part of the name or of the email', async () => {
    await createUser({ name: 'Šejla Hodžić', email: 'sejla@example.com' })
    await createUser({ name: 'Other', email: 'info@hodzic-bakery.ba' })
    await createUser({ name: 'Third', email: 'third@example.com' })

    expect(namesIn(await list({ search: 'hod' }))).toEqual([
      'Other',
      'Šejla Hodžić',
    ])
    expect(namesIn(await list({ search: 'SEJLA@' }))).toEqual(['Šejla Hodžić'])
    expect(namesIn(await list({ search: ' šEJLA hODŽ ' }))).toEqual([
      'Šejla Hodžić',
    ])
    expect((await list({ search: '  ' })).body.total).toBe(4)
  })

  test('is filtered by role, also together with a search and pages', async () => {
    for (let number = 1; number <= 21; number++) {
      await createUser({ name: `Ana ${number}`, role: 'donator' })
    }
    await createUser({ name: 'Ana V.' })
    await createUser({ name: 'Ben', role: 'donator' })

    expect((await list({ role: 'donator' })).body.total).toBe(22)
    expect(namesIn(await list({ role: 'admin' }))).toEqual(['The Admin'])
    const both = await list({ role: 'donator', search: 'ana', page: 2 })
    expect(namesIn(both)).toEqual(['Ana 1'])
    expect(both.body).toMatchObject({ page: 2, pageCount: 2, total: 21 })
  })

  test.each([...'.*+?^$()[]{}|\\/-', '.*', '(a|b)', '[a-z]+', '\\d', '$ne'])(
    'searches for %s as it is',
    async (text) => {
      await createUser({ name: `Odd ${text} name`, email: 'odd@example.com' })
      // The dot, the hyphen and the like may stand in an email as well.
      const expected = (await User.find()).filter(
        ({ name, email }) => name.includes(text) || email.includes(text),
      )
      const response = await list({ search: text })

      expect(response.status).toBe(200)
      expect(namesIn(response)).toContain(`Odd ${text} name`)
      expect(response.body.total).toBe(expected.length)
    },
  )

  test.each(['\0', 'a\0b', '(', '\\', '\n', '😀', 'x'.repeat(200)])(
    'finds nobody for %j, without failing',
    async (search) => {
      const response = await list({ search: `${search}~`.slice(0, 200) })

      expect(response.status).toBe(200)
      expect(response.body.users).toEqual([])
    },
  )

  test.each([
    ['page=0', 'page', 'The page must be a whole number from 1.'],
    ['page=-1', 'page', 'The page must be a whole number from 1.'],
    ['page=1.5', 'page', 'The page must be a whole number from 1.'],
    ['page=two', 'page', 'The page must be a whole number from 1.'],
    ['role=boss', 'role', 'This role does not exist.'],
    ['role[$ne]=admin', 'role[$ne]', undefined],
    [
      `search=${'x'.repeat(201)}`,
      'search',
      'The search can have at most 200 characters.',
    ],
    [
      'search=a&search=b',
      'search',
      'The search can have at most 200 characters.',
    ],
  ])('refuses or ignores the query %s', async (query, field, message) => {
    const response = await send(admin, 'get', `/admin/users?${query}`)

    if (message) {
      expect(response.status).toBe(400)
      expect(response.body.errors).toEqual([{ field, message }])
    } else {
      expect(response.status).toBe(200)
      expect(response.body.total).toBe(1)
    }
  })
})

describe('editing a user', () => {
  const texts = {
    name: 'New Name',
    phone: '+387 61 000 000',
    businessName: 'New Bakery',
    closingTime: '19:30',
    address: 'New Street 1',
    organizationName: 'New Charity',
  }
  const forbidden = {
    email: 'new@example.com',
    role: 'admin',
    password: 'NewPassword2',
    passwordHash: 'x',
    recipientType: 'citizen',
    pickupPin: { latitude: 1, longitude: 1 },
    deliveryPin: { latitude: 1, longitude: 1 },
    deliveryAddress: 'New Home 1',
    notificationPreferences: { deliveryRequests: false },
    createdAt: new Date(0),
    resetTokenHash: 'x',
  }
  const everyone = ['name', 'phone'] as const

  test.each([
    [
      'donator',
      createDonator,
      [...everyone, 'businessName', 'closingTime', 'address'],
    ],
    ['citizen', createRecipient, everyone],
    [
      'organization',
      () =>
        createRecipient({
          recipientType: 'organization',
          organizationName: 'Merhamet',
        }),
      [...everyone, 'organizationName'],
    ],
    ['volunteer', () => createUser({}), everyone],
    ['admin', () => createUser({ role: 'admin' }), everyone],
  ] as const)(
    'changes only the texts of a %s',
    async (_kind, create, allowed) => {
      const user = await create()
      const whole = () =>
        User.findById(user._id).select('+passwordHash +resetTokenHash').lean()
      const before = await whole()
      const response = await edit(user, { ...texts, ...forbidden })
      const changes = Object.fromEntries(
        allowed.map((field) => [field, texts[field]]),
      )

      expect(response.status).toBe(200)
      expect(await whole()).toEqual({
        ...before,
        ...changes,
        updatedAt: expect.any(Date),
      })
      const listed = await list({ search: user.email })
      expect(response.body).toEqual({ user: listed.body.users[0] })
      expect(response.body.user).toMatchObject(changes)
    },
  )

  test('uses the rules and messages of Settings, and then changes nothing', async () => {
    const donator = await createDonator()
    const before = (await load(donator)).toObject()
    const body = {
      name: 'A',
      phone: 'call me',
      businessName: ' ',
      closingTime: '25:00',
      address: 'x'.repeat(201),
    }
    const response = await edit(donator, { ...body, blocked: true })
    const settings = await send(donator, 'patch', '/users/me', body)

    expect(response.status).toBe(400)
    expect(response.body.errors).toHaveLength(5)
    expect(response.body).toEqual(settings.body)
    expect((await load(donator)).toObject()).toEqual(before)
  })

  test('removes a phone number or an address that is sent empty', async () => {
    const donator = await createDonator()
    await edit(donator, { phone: '', address: '' })

    const { phone, address, businessName } = await load(donator)
    expect([phone, address]).toEqual([undefined, undefined])
    expect(businessName).toBe('Pekara Centar')
  })

  test.each(['yes', null, 1])('refuses %j for blocked', async (blocked) => {
    const user = await createVolunteer()
    const response = await edit(user, { blocked })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      { field: 'blocked', message: 'Choose whether the user is blocked.' },
    ])
  })

  test.each(['unknown', '000000000000000000000000'])(
    'answers 404 for the id %s',
    async (id) => {
      for (const body of [{ name: 'New Name' }, { blocked: true }, {}]) {
        const response = await edit({ id }, body)
        expect(response.status).toBe(404)
        expect(response.body).toEqual({ message: 'This user does not exist.' })
      }
    },
  )
})

describe('blocking a donator', () => {
  test.each(['reserved', 'preparing', 'ready'] as const)(
    'cancels a %s package and tells the recipient and the volunteer',
    async (status) => {
      const world = await setUpReserved({ status })
      const { donator, recipient, volunteer, item, id } = world
      const response = await block(donator)

      expect(response.status).toBe(200)
      expect(response.body.user.blocked).toBe(true)
      expect(await statusOf(item)).toBe('cancelled')
      expect(await stored(id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      })
      expect(await messagesOf(recipient)).toEqual([CANCELLED_BY_ADMIN])
      expect(await messagesOf(volunteer)).toEqual([DELIVERY_CANCELLED])
      expect(await messagesOf(donator)).toEqual([])
    },
  )

  test('cancels every open package, and only theirs', async () => {
    const donator = await createDonator()
    const items = [
      await createPackage(donator),
      await createPackage(donator),
      await createPackage(donator, { status: 'expired' }),
      await createPackage(donator, { status: 'pickedUp' }),
      await createPackage(await createDonator()),
    ]
    await block(donator)

    expect(await Promise.all(items.map(statusOf))).toEqual([
      'cancelled',
      'cancelled',
      'expired',
      'pickedUp',
      'announced',
    ])
    expect(await Notification.countDocuments()).toBe(0)
  })

  test('leaves a package in delivery, which can still be delivered', async () => {
    const world = await setUpReserved()
    await collect(world)
    expect((await block(world.donator)).status).toBe(200)
    expect(await statusOf(world.item)).toBe('inDelivery')

    const delivered = await onReservation(
      world.volunteer,
      world.id,
      'delivered',
    )
    expect(delivered.status).toBe(200)
    expect(await statusOf(world.item)).toBe('delivered')
  })
})

describe('blocking a recipient', () => {
  test.each(['reserved', 'preparing', 'ready'] as const)(
    'cancels a %s reservation, and the package is available again',
    async (status) => {
      const world = await setUpReserved({ status })
      const { donator, recipient, volunteer, item, id } = world
      expect((await block(recipient)).status).toBe(200)

      expect(await stored(id)).toMatchObject({
        status: 'cancelled',
        cancelledBy: 'admin',
      })
      expect(await messagesOf(donator)).toEqual([
        `${RESERVATION_CANCELLED} It is available again.`,
      ])
      expect(await messagesOf(volunteer)).toEqual([DELIVERY_CANCELLED])
      expect(await messagesOf(recipient)).toEqual([])
      const other = await reserve(await createRecipient(), item, 'collect')
      expect(other.status).toBe(201)
    },
  )

  test('does not say "available again" after the deadline', async () => {
    const { donator, recipient, item } = await setUpReserved()
    await Package.updateOne(
      { _id: item._id },
      { pickupUntil: new Date(Date.now() - hours(1)) },
    )
    await block(recipient)

    expect(await statusOf(item)).toBe('expired')
    expect(await messagesOf(donator)).toEqual([RESERVATION_CANCELLED])
  })

  test('tells the donator nothing with the switch off', async () => {
    const { donator, recipient } = await setUpReserved()
    await send(donator, 'patch', '/users/me', {
      notificationPreferences: { packageReservations: false },
    })
    await block(recipient)

    expect(await messagesOf(donator)).toEqual([])
  })
})

describe('blocking a volunteer', () => {
  test('gives up their waiting delivery, with a new pickup code', async () => {
    const { donator, recipient, volunteer, id, pickupCode } =
      await setUpReserved()
    expect((await block(volunteer)).status).toBe(200)

    const reservation = await stored(id)
    expect(reservation.status).toBe('reserved')
    expect(reservation.volunteer).toBeUndefined()
    expect(reservation.pickupCode).not.toBe(pickupCode)
    expect(await messagesOf(recipient)).toEqual([
      'Emir K. can no longer deliver Bread bag. You have a new pickup code.',
    ])
    expect(await messagesOf(donator)).toEqual([])
    const accepted = await onReservation(
      await createVolunteer(),
      id,
      'accept-delivery',
    )
    expect(accepted.status).toBe(200)
  })
})

describe('who cannot be blocked', () => {
  test('the admin', async () => {
    const response = await edit(admin, { blocked: true, name: 'New Name' })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: 'The admin cannot be blocked.' })
    expect(await load(admin)).toMatchObject({
      blocked: false,
      name: 'The Admin',
    })
  })

  test.each(['recipient', 'volunteer'] as const)(
    'a %s with a package in delivery, until it is delivered',
    async (who) => {
      const world = await setUpReserved()
      await collect(world)
      // Not the name: a verified volunteer's name is locked (18).
      const response = await edit(world[who], {
        blocked: true,
        phone: '+387 61 999 888',
      })

      expect(response.status).toBe(409)
      expect(response.body).toEqual({ message: IN_DELIVERY })
      const stored = await load(world[who])
      expect(stored.blocked).toBe(false)
      expect(stored.phone).toBeUndefined()

      await onReservation(world.volunteer, world.id, 'delivered')
      expect((await block(world[who])).status).toBe(200)
    },
  )
})

describe('a block at the same moment as a pickup', () => {
  test.each(['donator', 'recipient', 'volunteer'] as const)(
    'of the %s leaves everything matching',
    async (who) => {
      for (let round = 0; round < 10; round++) {
        const world = await setUpReserved()
        const [collected, blocked] = await Promise.all([
          collect(world),
          block(world[who]),
        ])
        const { status } = await stored(world.id)

        // The package always agrees with its reservation, and nobody is blocked while they
        // have a package in delivery.
        expect(status === 'inDelivery').toBe(collected.status === 200)
        expect(await statusOf(world.item)).toBe(
          status === 'cancelled' && who === 'recipient' ? 'announced' : status,
        )
        expect((await load(world[who])).blocked).toBe(blocked.status === 200)
        if (who !== 'donator' && status === 'inDelivery') {
          expect(blocked.body).toEqual({ message: IN_DELIVERY })
        }
      }
    },
  )

  // Forces the moment after the open packages were changed and before their reservations.
  test('keeps a package that was collected in the middle', async () => {
    const world = await setUpReserved()
    const findOneAndUpdate = Reservation.findOneAndUpdate.bind(Reservation)
    vi.spyOn(Reservation, 'findOneAndUpdate').mockImplementationOnce((async (
      ...args: Parameters<typeof findOneAndUpdate>
    ) => {
      expect(await statusOf(world.item)).toBe('cancelled')
      await Reservation.updateOne({ _id: world.id }, { status: 'inDelivery' })
      return findOneAndUpdate(...args)
    }) as never)
    expect((await block(world.donator)).status).toBe(200)

    expect(await statusOf(world.item)).toBe('inDelivery')
    expect(await Notification.countDocuments()).toBe(0)
  })

  test('unblocks a volunteer who collected in the middle', async () => {
    const world = await setUpReserved()
    const updateOne = Reservation.updateOne.bind(Reservation)
    vi.spyOn(Reservation, 'updateOne').mockImplementationOnce((async (
      ...args: Parameters<typeof updateOne>
    ) => {
      expect((await load(world.volunteer)).blocked).toBe(true)
      await updateOne({ _id: world.id }, { status: 'inDelivery' })
      return updateOne(...args)
    }) as never)
    const response = await block(world.volunteer)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: IN_DELIVERY })
    expect((await load(world.volunteer)).blocked).toBe(false)
    expect((await stored(world.id)).volunteer).toEqual(world.volunteer._id)
  })
})

describe('a block that fails halfway', () => {
  test('leaves the user unblocked, and works the second time', async () => {
    const { donator, recipient, item, id } = await setUpReserved()
    vi.spyOn(Reservation, 'findOneAndUpdate').mockRejectedValueOnce(
      new Error('Connection lost'),
    )
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await block(donator)).status).toBe(500)
    expect((await load(donator)).blocked).toBe(false)

    expect((await block(donator)).status).toBe(200)
    expect(await statusOf(item)).toBe('cancelled')
    expect((await stored(id)).status).toBe('cancelled')
    expect(await messagesOf(recipient)).toEqual([CANCELLED_BY_ADMIN])
  })
})

describe('a user who is blocked', () => {
  test('is refused at login and on every request', async () => {
    const user = await createDonator()
    expect((await send(user, 'get', '/auth/me')).status).toBe(200)
    await block(user)

    for (const response of [
      await logIn(user),
      await send(user, 'get', '/auth/me'),
      await send(user, 'get', '/packages/mine'),
    ]) {
      expect(response.status).toBe(403)
      expect(response.body).toEqual({ message: BLOCKED })
    }
  })

  test('can be blocked again without any effect', async () => {
    const { donator, item } = await setUpReserved()
    // As if something were still open
    await User.updateOne({ _id: donator._id }, { blocked: true })
    const response = await block(donator)

    expect(response.status).toBe(200)
    expect(response.body.user.blocked).toBe(true)
    expect(await statusOf(item)).toBe('reserved')
    expect(await Notification.countDocuments()).toBe(0)
  })

  test('can still be edited', async () => {
    const user = await createUser({})
    await block(user)
    const response = await edit(user, { name: 'New Name' })

    expect(response.body.user).toMatchObject({
      name: 'New Name',
      blocked: true,
    })
  })

  test('gets no notification', async () => {
    // The donator is blocked while the volunteer is on the way.
    const world = await setUpReserved()
    await collect(world)
    await Notification.deleteMany()
    await block(world.donator)
    await onReservation(world.volunteer, world.id, 'delivered')

    expect(await Notification.countDocuments()).toBe(0)
  })

  test('is not told about new delivery requests as a volunteer', async () => {
    const blocked = await createVolunteer()
    const other = await createVolunteer()
    await block(blocked)
    const item = await createPackage(await createDonator())
    await reserve(await createRecipient(), item, 'delivery')

    expect(await messagesOf(blocked)).toEqual([])
    expect(await messagesOf(other)).toEqual([
      'New delivery request: Bread bag from Pekara Centar.',
    ])
  })
})

describe('unblocking', () => {
  test.each(['donator', 'recipient', 'volunteer'] as const)(
    'lets a %s log in again, and nothing comes back',
    async (who) => {
      const world = await setUpReserved()
      await block(world[who])
      const packageStatus = await statusOf(world.item)
      const reservation = (await stored(world.id)).toObject()
      await Notification.deleteMany()
      const response = await unblock(world[who])

      expect(response.status).toBe(200)
      expect(response.body.user.blocked).toBe(false)
      expect((await logIn(world[who])).status).toBe(200)
      expect(await statusOf(world.item)).toBe(packageStatus)
      expect((await stored(world.id)).toObject()).toEqual(reservation)
      expect(await Notification.countDocuments()).toBe(0)
    },
  )

  test('lets the volunteer hear about new requests again', async () => {
    const volunteer = await createVolunteer()
    await block(volunteer)
    await unblock(volunteer)
    const item = await createPackage(await createDonator())
    await reserve(await createRecipient(), item, 'delivery')

    expect(await messagesOf(volunteer)).toHaveLength(1)
  })
})

describe('volunteer verification', () => {
  const apply = (user: UserDocument) =>
    send(user, 'post', '/users/me/verification')
  const review = (
    user: UserDocument,
    action: string,
    actor = admin,
    checkedName = user.name,
  ) =>
    send(actor, 'patch', '/admin/users/' + user.id + '/verification', {
      action,
      checkedName,
    })
  test('a volunteer cannot grant access through profile edits or receive request alerts', async () => {
    const user = await createUser({})
    const profile = await send(user, 'patch', '/users/me', {
      verification: 'verified',
    })
    expect(profile.body.user.verification).toBe('unverified')
    const item = await createPackage(await createDonator())
    await reserve(await createRecipient(), item, 'delivery')
    expect(await messagesOf(user)).toEqual([])
  })

  test('only an admin can approve a pending volunteer after checking the current name', async () => {
    const user = await createUser({})
    expect((await apply(await createRecipient())).status).toBe(403)
    expect((await review(user, 'approve')).status).toBe(409)
    expect((await apply(user)).body.user.verification).toBe('pending')
    expect((await apply(user)).status).toBe(409)
    expect((await review(user, 'approve', user)).status).toBe(403)
    expect(
      (await review(user, 'approve', admin, 'Different Name')).status,
    ).toBe(409)
    expect((await review(user, 'reject')).body.user.verification).toBe(
      'rejected',
    )
    expect((await apply(user)).status).toBe(200)
    expect((await review(user, 'approve')).body.user.verification).toBe(
      'verified',
    )
    expect((await edit(user, { name: 'Someone Else' })).status).toBe(409)
    expect((await send(user, 'get', '/deliveries/open')).status).toBe(200)
  })
  // A package already in delivery can still be finished (deliveries.test.ts).
  test.each([undefined, 'pending', 'rejected', 'suspended'])(
    'denies delivery data and actions for %s',
    async (verification) => {
      const user = await createUser({ verification })
      expect((await send(user, 'get', '/deliveries/open')).status).toBe(403)
      expect((await send(user, 'get', '/deliveries/mine')).body).toEqual({
        deliveries: [],
      })
      for (const action of ['accept-delivery', 'give-up-delivery'])
        expect(
          (await send(user, 'post', '/reservations/any/' + action)).status,
        ).toBe(403)
    },
  )
  test('suspension rotates the code and requires an admin to reopen review', async () => {
    const { volunteer, id, pickupCode } = await setUpReserved()
    expect((await review(volunteer, 'suspend')).body.user.verification).toBe(
      'suspended',
    )
    expect((await apply(volunteer)).status).toBe(409)
    expect((await send(volunteer, 'get', '/deliveries/mine')).body).toEqual({
      deliveries: [],
    })
    const reservation = await stored(id)
    expect(reservation.volunteer).toBeUndefined()
    expect(reservation.pickupCode).not.toBe(pickupCode)
    expect((await review(volunteer, 'reopen')).body.user.verification).toBe(
      'pending',
    )
  })

  test('a volunteer suspended at the moment they accept does not keep the delivery', async () => {
    const { volunteer, id } = await setUpReserved({ isAccepted: false })
    // The suspension lands after the route checked the volunteer, before the claim.
    const claim = Reservation.updateOne.bind(Reservation)
    vi.spyOn(Reservation, 'updateOne').mockImplementationOnce((async (
      ...args: Parameters<typeof claim>
    ) => {
      await User.updateOne(
        { _id: volunteer._id },
        { verification: 'suspended' },
      )
      return claim(...args)
    }) as never)

    const response = await onReservation(volunteer, id, 'accept-delivery')

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'Volunteer verification is required.',
    })
    expect((await stored(id)).volunteer).toBeUndefined()
    const other = await createVolunteer()
    expect(
      (await send(other, 'get', '/deliveries/open')).body.deliveries,
    ).toMatchObject([{ id }])
  })

  test.each([
    [
      'an unknown action',
      { action: 'dance' },
      'action',
      'Choose approve, reject, suspend or reopen.',
    ],
    [
      'an approval without the checked name',
      { action: 'approve' },
      'checkedName',
      'Enter the name you checked on the photo ID.',
    ],
    [
      'an approval with an empty name',
      { action: 'approve', checkedName: '' },
      'checkedName',
      'Enter the name you checked on the photo ID.',
    ],
  ])('a review with %s is refused', async (_what, body, field, message) => {
    const user = await createUser({ verification: 'pending' })

    const response = await send(
      admin,
      'patch',
      `/admin/users/${user.id}/verification`,
      body,
    )

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field, message }],
    })
    expect((await load(user)).verification).toBe('pending')
  })

  test('a blocked volunteer cannot be approved', async () => {
    const user = await createUser({ verification: 'pending', blocked: true })

    expect((await review(user, 'approve')).status).toBe(409)
    expect((await load(user)).verification).toBe('pending')
  })

  describe('the name lock', () => {
    const NEW_NAME = 'Someone Else'
    const PHONE = '+387 61 999 888'

    test.each(['pending', 'verified'])(
      'the admin cannot change the name of a %s volunteer, only the rest',
      async (verification) => {
        const user = await createUser({ verification })

        const response = await edit(user, { name: NEW_NAME, blocked: true })
        expect(response.status).toBe(409)
        expect(response.body).toEqual({
          message:
            "Reject or suspend this volunteer's verification before changing the name.",
        })
        expect(await load(user)).toMatchObject({
          name: user.name,
          blocked: false,
        })

        const other = await edit(user, { name: user.name, phone: PHONE })
        expect(other.status).toBe(200)
        expect(other.body.user).toMatchObject({ name: user.name, phone: PHONE })
      },
    )

    test.each([undefined, 'rejected', 'suspended'])(
      'the admin can change the name of a %s volunteer',
      async (verification) => {
        const user = await createUser({ verification })
        const response = await edit(user, { name: NEW_NAME })

        expect(response.status).toBe(200)
        expect((await load(user)).name).toBe(NEW_NAME)
      },
    )

    test('a pending volunteer cannot change their own name', async () => {
      const user = await createUser({ verification: 'pending' })
      const response = await send(user, 'patch', '/users/me', {
        name: NEW_NAME,
      })

      expect(response.status).toBe(409)
      expect(response.body).toEqual({
        message:
          'Contact an administrator to reopen your identity review before changing your name.',
      })
      expect((await load(user)).name).toBe(user.name)
    })
  })
})
