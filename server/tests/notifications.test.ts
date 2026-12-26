import {
  NOTIFICATION_SWITCHES,
  type NotificationSwitch,
  type NotificationType,
} from '@zfw/shared'
import request from 'supertest'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { Notification } from '../src/models/Notification.ts'
import { Package } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PASSWORD = 'Password1'
const UNKNOWN_ID = '000000000000000000000000'
const NOT_FOUND = { message: 'This notification does not exist.' }
const PIN = { latitude: 43.8563, longitude: 18.4131 }

// Hashing is slow on purpose, so all users in this file share one hash.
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

// Two people of every role, so that a notification for the wrong person is noticed. The
// names are those of the examples in the plan.
async function createWorld() {
  const businessFields = { role: 'donator', pickupPin: toPoint(PIN) }
  const recipientFields = {
    role: 'recipient',
    recipientType: 'citizen',
    deliveryPin: toPoint(PIN),
  }
  const people = {
    admin: await createUser({ role: 'admin' }),
    donator: await createUser({
      ...businessFields,
      businessName: 'Pekara Centar',
    }),
    otherDonator: await createUser({
      ...businessFields,
      businessName: 'Other Business',
    }),
    recipient: await createUser({ ...recipientFields, name: 'Amar T.' }),
    otherRecipient: await createUser(recipientFields),
    volunteer: await createUser({
      role: 'volunteer',
      verification: 'verified',
      name: 'Emir K.',
    }),
    otherVolunteer: await createUser({
      role: 'volunteer',
      verification: 'verified',
    }),
  }
  const item = await Package.create({
    donator: people.donator._id,
    title: 'Bread bag',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + 2 * 60 * 60 * 1000),
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
  })
  return { ...people, item }
}

type World = Awaited<ReturnType<typeof createWorld>>
type Person = Exclude<keyof World, 'item'>
type Step = (world: World) => Promise<{ status: number }>

const reservationOf = ({ item }: World) =>
  Reservation.findOne({ package: item._id })
    .sort({ createdAt: -1, _id: -1 })
    .select('+pickupCode')
    .orFail()

const reserveFor =
  (method: 'collect' | 'delivery', who: Person = 'recipient'): Step =>
  (world) =>
    send(world[who], 'post', `/api/packages/${world.item.id}/reservation`, {
      method,
    })
const setStatus =
  (status: 'preparing' | 'ready'): Step =>
  (world) =>
    send(world.donator, 'patch', `/api/packages/${world.item.id}/status`, {
      status,
    })
const cancelPackageAs =
  (who: 'donator' | 'admin'): Step =>
  (world) =>
    send(world[who], 'post', `/api/packages/${world.item.id}/cancel`)
const deleteAccountOf =
  (who: Person): Step =>
  (world) =>
    send(world[who], 'delete', '/api/users/me', { password: PASSWORD })
const onReservation =
  (who: Person, action: string): Step =>
  async (world) =>
    send(
      world[who],
      'post',
      `/api/reservations/${(await reservationOf(world)).id}/${action}`,
    )

const collect = reserveFor('collect')
const askForDelivery = reserveFor('delivery')
const prepare = setStatus('preparing')
const makeReady = setStatus('ready')
const accept = onReservation('volunteer', 'accept-delivery')
const giveUp = onReservation('volunteer', 'give-up-delivery')
const setDelivered = onReservation('volunteer', 'delivered')
const cancelReservation = onReservation('recipient', 'cancel')
const confirm: Step = async (world) => {
  const { id, pickupCode } = await reservationOf(world)
  return send(world.donator, 'post', `/api/reservations/${id}/confirm-pickup`, {
    pickupCode,
  })
}

const allowed = async (step: Step, world: World) => {
  expect((await step(world)).status).toBeLessThan(300)
}

// What was written, as "who: text", with the package always being the one of the world
async function written(world: World) {
  const { item, ...people } = world
  const notifications = await Notification.find().sort({ _id: 1 })
  return notifications
    .map(({ user, message, type, read, package: packageId }) => {
      expect(packageId).toEqual(item._id)
      expect(read).toBe(false)
      const who = Object.entries(people).find(([, { _id }]) => _id.equals(user))
      return { for: who?.[0] as Person, type, message }
    })
    .sort((a, b) => a.for.localeCompare(b.for))
}

// Answers with only what the last step wrote.
async function run(world: World, before: Step[], action: Step) {
  for (const step of before) await allowed(step, world)
  await Notification.deleteMany()
  await allowed(action, world)
  return written(world)
}

type Event = {
  event: string
  who: Person
  group: NotificationSwitch
  type: NotificationType
  message: string
  before: Step[]
  action: Step
}

// The "Texts" table of the plan, row by row
const EVENTS: Event[] = [
  {
    event: 'reserved',
    who: 'donator',
    group: 'packageReservations',
    type: 'packageReserved',
    message: 'Amar T. reserved Bread bag.',
    before: [],
    action: collect,
  },
  {
    event: 'the recipient cancels',
    who: 'donator',
    group: 'packageReservations',
    type: 'reservationCancelled',
    message:
      'Amar T. cancelled their reservation of Bread bag. It is available again.',
    before: [collect],
    action: cancelReservation,
  },
  {
    event: 'a volunteer accepts',
    who: 'donator',
    group: 'packageDeliveries',
    type: 'deliveryAccepted',
    message: 'Emir K. will collect Bread bag for Amar T.',
    before: [askForDelivery],
    action: accept,
  },
  {
    event: 'delivered',
    who: 'donator',
    group: 'packageDeliveries',
    type: 'packageDelivered',
    message: 'Bread bag was delivered to Amar T.',
    before: [askForDelivery, accept, confirm],
    action: setDelivered,
  },
  {
    event: 'being prepared',
    who: 'recipient',
    group: 'reservationUpdates',
    type: 'packagePreparing',
    message: 'Pekara Centar is preparing Bread bag.',
    before: [collect],
    action: prepare,
  },
  {
    event: 'ready',
    who: 'recipient',
    group: 'reservationUpdates',
    type: 'packageReady',
    message: 'Bread bag is ready for pickup at Pekara Centar.',
    before: [collect, prepare],
    action: makeReady,
  },
  {
    event: 'cancelled by the business',
    who: 'recipient',
    group: 'reservationUpdates',
    type: 'packageCancelled',
    message: 'Pekara Centar cancelled Bread bag.',
    before: [collect],
    action: cancelPackageAs('donator'),
  },
  {
    event: 'cancelled by the admin',
    who: 'recipient',
    group: 'reservationUpdates',
    type: 'packageCancelled',
    message: 'Bread bag was cancelled by the admin.',
    before: [collect],
    action: cancelPackageAs('admin'),
  },
  {
    event: 'a volunteer accepts',
    who: 'recipient',
    group: 'deliveryUpdates',
    type: 'deliveryAccepted',
    message: 'Emir K. will deliver Bread bag.',
    before: [askForDelivery],
    action: accept,
  },
  {
    event: 'the volunteer gives up',
    who: 'recipient',
    group: 'deliveryUpdates',
    type: 'deliveryGivenUp',
    message:
      'Emir K. can no longer deliver Bread bag. You have a new pickup code.',
    before: [askForDelivery, accept],
    action: giveUp,
  },
  {
    event: 'on its way',
    who: 'recipient',
    group: 'deliveryUpdates',
    type: 'packageOnItsWay',
    message: 'Emir K. is on the way with Bread bag.',
    before: [askForDelivery, accept],
    action: confirm,
  },
  {
    event: 'a new request',
    who: 'volunteer',
    group: 'deliveryRequests',
    type: 'deliveryRequested',
    message: 'New delivery request: Bread bag from Pekara Centar.',
    before: [],
    action: askForDelivery,
  },
  {
    event: 'ready',
    who: 'volunteer',
    group: 'acceptedDeliveries',
    type: 'packageReady',
    message: 'Bread bag is ready for pickup at Pekara Centar.',
    before: [askForDelivery, accept],
    action: makeReady,
  },
  {
    event: 'cancelled',
    who: 'volunteer',
    group: 'acceptedDeliveries',
    type: 'deliveryCancelled',
    message: 'The delivery of Bread bag was cancelled.',
    before: [askForDelivery, accept],
    action: cancelPackageAs('donator'),
  },
]

describe.each(EVENTS)(
  'for the $who: $event',
  ({ who, group, type, message, before, action }) => {
    const setSwitch = (world: World, name: string, isOn: boolean) =>
      send(world[who], 'patch', '/api/users/me', {
        notificationPreferences: { [name]: isOn },
      })
    const forThem = (notifications: Awaited<ReturnType<typeof written>>) =>
      notifications.filter((notification) => notification.for === who)

    test('writes one notification with the approved text', async () => {
      const notifications = await run(await createWorld(), before, action)

      expect(forThem(notifications)).toEqual([{ for: who, type, message }])
    })

    test('writes none when its switch is off', async () => {
      const world = await createWorld()
      expect((await setSwitch(world, group, false)).status).toBe(200)
      const notifications = await run(world, before, action)

      expect(forThem(notifications)).toEqual([])
    })

    test('writes it when only the other switch is off', async () => {
      const world = await createWorld()
      const other = NOTIFICATION_SWITCHES[world[who].role].find(
        (name) => name !== group,
      )
      expect((await setSwitch(world, String(other), false)).status).toBe(200)
      const notifications = await run(world, before, action)

      expect(forThem(notifications)).toEqual([{ for: who, type, message }])
    })

    test('does not fail when the notification cannot be written', async () => {
      const world = await createWorld()
      for (const step of before) await allowed(step, world)
      await Notification.deleteMany()
      const failure = new Error('The database refuses notifications')
      vi.spyOn(Notification, 'insertMany').mockRejectedValue(failure)
      const log = vi.spyOn(console, 'error').mockImplementation(() => {})

      await allowed(action, world)

      expect(await Notification.countDocuments()).toBe(0)
      expect(log).toHaveBeenCalledWith(
        'A notification could not be written:',
        failure,
      )
    })
  },
)

describe('who is told', () => {
  // Everyone who is told, and so also that nobody else is: not the one who did it, not the
  // admin and no stranger.
  test.each<[string, Step[], Step, Person[]]>([
    ['reserving to collect', [], collect, ['donator']],
    [
      'reserving with delivery',
      [],
      askForDelivery,
      ['donator', 'otherVolunteer', 'volunteer'],
    ],
    ['preparing', [askForDelivery, accept], prepare, ['recipient']],
    ['ready without a volunteer', [askForDelivery], makeReady, ['recipient']],
    [
      'ready with a volunteer',
      [askForDelivery, accept],
      makeReady,
      ['recipient', 'volunteer'],
    ],
    ['accepting', [askForDelivery], accept, ['donator', 'recipient']],
    [
      'accepting a package that is ready',
      [askForDelivery, makeReady],
      accept,
      ['donator', 'recipient'],
    ],
    ['giving up', [askForDelivery, accept], giveUp, ['recipient']],
    [
      'confirming with a volunteer',
      [askForDelivery, accept],
      confirm,
      ['recipient'],
    ],
    ['confirming without a volunteer', [askForDelivery], confirm, []],
    ['delivered', [askForDelivery, accept, confirm], setDelivered, ['donator']],
    [
      'the recipient cancels an accepted delivery',
      [askForDelivery, accept],
      cancelReservation,
      ['donator', 'volunteer'],
    ],
    [
      'the recipient cancels an open request',
      [askForDelivery],
      cancelReservation,
      ['donator'],
    ],
    [
      'the business cancels an accepted delivery',
      [askForDelivery, accept],
      cancelPackageAs('donator'),
      ['recipient', 'volunteer'],
    ],
    [
      'the admin cancels an accepted delivery',
      [askForDelivery, accept],
      cancelPackageAs('admin'),
      ['recipient', 'volunteer'],
    ],
    [
      'the business cancels after the volunteer gave up',
      [askForDelivery, accept, giveUp],
      cancelPackageAs('donator'),
      ['recipient'],
    ],
    [
      'cancelling a package without a reservation',
      [],
      cancelPackageAs('admin'),
      [],
    ],
  ])('%s', async (_case, before, action, people) => {
    const notifications = await run(await createWorld(), before, action)

    expect(notifications.map((notification) => notification.for)).toEqual(
      people,
    )
  })

  test('a refused action tells nobody', async () => {
    const world = await createWorld()
    await allowed(askForDelivery, world)
    await allowed(accept, world)
    await Notification.deleteMany()

    const refused = [
      await reserveFor('collect', 'otherRecipient')(world),
      await onReservation('otherVolunteer', 'accept-delivery')(world),
      await onReservation('otherVolunteer', 'give-up-delivery')(world),
      await setDelivered(world),
    ]

    expect(refused.map(({ status }) => status)).toEqual([409, 409, 403, 409])
    expect(await written(world)).toEqual([])
  })

  test('an action also succeeds when a name for the text is missing', async () => {
    const world = await createWorld()
    for (const step of [askForDelivery, accept, confirm]) {
      await allowed(step, world)
    }
    await Notification.deleteMany()
    await User.deleteOne({ _id: world.recipient._id })
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    await allowed(setDelivered, world)

    expect(await written(world)).toEqual([])
    expect(log).toHaveBeenCalledOnce()
  })

  test('one notification that fails does not stop the others', async () => {
    const world = await createWorld()
    await allowed(askForDelivery, world)
    await Notification.deleteMany()
    vi.spyOn(Notification, 'insertMany').mockRejectedValueOnce(new Error('No'))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await allowed(accept, world)

    expect(await written(world)).toHaveLength(1)
  })
})

describe('a new delivery request', () => {
  const requests = () =>
    Notification.countDocuments({ type: 'deliveryRequested' })

  test('tells every volunteer whose switch is on, once', async () => {
    const world = await createWorld()
    const off = await createUser({
      role: 'volunteer',
      verification: 'verified',
      notificationPreferences: { deliveryRequests: false },
    })
    await allowed(askForDelivery, world)

    expect(await requests()).toBe(2)
    expect(await Notification.countDocuments({ user: off._id })).toBe(0)
  })

  test('tells nobody again when it reopens', async () => {
    const world = await createWorld()
    for (const step of [askForDelivery, accept, giveUp]) {
      await allowed(step, world)
    }
    expect(await requests()).toBe(2)

    await allowed(accept, world)
    await allowed(deleteAccountOf('volunteer'), world)
    // Only the other volunteer's is left: the notifications of a deleted account go with it.
    expect(await requests()).toBe(1)
  })
})

describe('deleting an account', () => {
  test.each<[string, Step[], Step, Step]>([
    [
      'a business counts as cancelling its package',
      [askForDelivery, accept],
      deleteAccountOf('donator'),
      cancelPackageAs('donator'),
    ],
    [
      'a recipient counts as cancelling their reservation',
      [askForDelivery, accept],
      deleteAccountOf('recipient'),
      cancelReservation,
    ],
    [
      'a volunteer counts as giving up',
      [askForDelivery, accept],
      deleteAccountOf('volunteer'),
      giveUp,
    ],
  ])('%s', async (_case, before, deleting, ordinary) => {
    const afterDeleting = await run(await createWorld(), before, deleting)
    await Promise.all([
      User.deleteMany(),
      Package.deleteMany(),
      Reservation.deleteMany(),
    ])
    const afterOrdinary = await run(await createWorld(), before, ordinary)

    expect(afterDeleting).toEqual(afterOrdinary)
    expect(afterDeleting.length).toBeGreaterThan(0)
  })

  test('a recipient whose package was ready also tells the business', async () => {
    const world = await createWorld()
    const notifications = await run(
      world,
      [collect, makeReady],
      deleteAccountOf('recipient'),
    )

    expect(notifications).toEqual([
      {
        for: 'donator',
        type: 'reservationCancelled',
        message:
          'Amar T. cancelled their reservation of Bread bag. It is available again.',
      },
    ])
  })

  test('a business with several reserved packages tells every recipient', async () => {
    const world = await createWorld()
    const { _id, createdAt, updatedAt, ...fields } = world.item.toObject()
    expect([_id, createdAt, updatedAt]).not.toContain(undefined)
    const second = await Package.create({ ...fields, title: 'Cake box' })
    await allowed(collect, world)
    await allowed(reserveFor('collect', 'otherRecipient'), {
      ...world,
      item: second,
    })
    await Notification.deleteMany()
    await allowed(deleteAccountOf('donator'), world)

    const notifications = await Notification.find().sort({ message: 1 })
    expect(
      notifications.map(({ user, message, package: packageId }) => [
        user.toString(),
        message,
        packageId.toString(),
      ]),
    ).toEqual([
      [world.recipient.id, 'Pekara Centar cancelled Bread bag.', world.item.id],
      [world.otherRecipient.id, 'Pekara Centar cancelled Cake box.', second.id],
    ])
  })

  test('a business that is gone is not told about its delivery', async () => {
    const notifications = await run(
      await createWorld(),
      [askForDelivery, accept, confirm, deleteAccountOf('donator')],
      setDelivered,
    )

    expect(notifications).toEqual([])
  })
})

describe('the text', () => {
  test('does not promise an expired package after a late cancellation', async () => {
    const world = await createWorld()
    await allowed(collect, world)
    await Package.updateOne(
      { _id: world.item._id },
      { pickupUntil: new Date(Date.now() - 1000) },
    )
    const notifications = await run(world, [], cancelReservation)

    expect(notifications[0]?.message).toBe(
      'Amar T. cancelled their reservation of Bread bag.',
    )
  })

  test('keeps the names it was written with', async () => {
    const world = await createWorld()
    await allowed(collect, world)
    await send(world.recipient, 'patch', '/api/users/me', { name: 'New Name' })
    await Package.updateOne({ _id: world.item._id }, { title: 'New title' })

    const { body } = await send(world.donator, 'get', '/api/notifications')
    expect(body.notifications[0].message).toBe('Amar T. reserved Bread bag.')
  })

  test('uses the business name on the package', async () => {
    const world = await createWorld()
    await send(world.donator, 'patch', '/api/users/me', {
      businessName: 'New Business',
    })
    const [notification] = await run(world, [collect], prepare)

    expect(notification?.message).toBe('Pekara Centar is preparing Bread bag.')
  })
})

// Notifications that were written one second after another, oldest first
async function createNotifications(user: UserDocument, count: number) {
  const start = Date.now() - count * 1000
  return Notification.insertMany(
    Array.from({ length: count }, (_, index) => ({
      user: user._id,
      type: 'packageReserved' as const,
      message: `Notification ${index + 1}`,
      package: UNKNOWN_ID,
      createdAt: new Date(start + index * 1000),
    })),
  )
}

const createVolunteer = () =>
  createUser({ role: 'volunteer', verification: 'verified' })
const unreadCountOf = (user: UserDocument) =>
  Notification.countDocuments({ user: user._id, read: false })

describe('GET /api/notifications', () => {
  test.each(['donator', 'recipient', 'volunteer', 'admin'] as const)(
    'answers an empty list for a new %s',
    async (role) => {
      const response = await send(
        await createUser({ role, recipientType: 'citizen' }),
        'get',
        '/api/notifications',
      )

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ notifications: [], unreadCount: 0 })
    },
  )

  test('answers only the own ones, newest first, with every field', async () => {
    const user = await createVolunteer()
    await createNotifications(await createVolunteer(), 2)
    const [older, newer] = await createNotifications(user, 2)
    await Notification.updateOne({ _id: older?._id }, { read: true })

    const { body } = await send(user, 'get', '/api/notifications')
    expect(body).toEqual({
      notifications: [
        {
          id: newer?.id,
          type: 'packageReserved',
          message: 'Notification 2',
          packageId: UNKNOWN_ID,
          read: false,
          createdAt: newer?.createdAt.toISOString(),
        },
        expect.objectContaining({ id: older?.id, read: true }),
      ],
      unreadCount: 1,
    })
  })

  test('answers the newest 50 and counts all unread ones', async () => {
    const user = await createVolunteer()
    const all = await createNotifications(user, 55)
    await Notification.updateOne({ _id: all[54]?._id }, { read: true })

    const { body } = await send(user, 'get', '/api/notifications')
    expect(
      body.notifications.map(({ message }: { message: string }) => message),
    ).toEqual(Array.from({ length: 50 }, (_, i) => `Notification ${55 - i}`))
    expect(body.unreadCount).toBe(54)
  })
})

describe('marking as read', () => {
  test('marks one, also when it already was', async () => {
    const user = await createVolunteer()
    const [first] = await createNotifications(user, 2)
    const path = `/api/notifications/${first?.id}/read`

    for (let round = 0; round < 2; round++) {
      const response = await send(user, 'patch', path)
      expect(response.status).toBe(200)
      expect(response.body.notification).toMatchObject({
        id: first?.id,
        read: true,
      })
      expect(await unreadCountOf(user)).toBe(1)
    }
  })

  test("answers 404 for someone else's notification and leaves it unread", async () => {
    const other = await createVolunteer()
    const [notification] = await createNotifications(other, 1)
    const path = `/api/notifications/${notification?.id}/read`

    for (const user of [
      await createVolunteer(),
      await createUser({ role: 'admin' }),
    ]) {
      const response = await send(user, 'patch', path)
      expect(response.status).toBe(404)
      expect(response.body).toEqual(NOT_FOUND)
    }
    expect(await unreadCountOf(other)).toBe(1)
  })

  test.each([UNKNOWN_ID, 'not-an-id'])('answers 404 for %s', async (id) => {
    const response = await send(
      await createVolunteer(),
      'patch',
      `/api/notifications/${id}/read`,
    )

    expect(response.status).toBe(404)
    expect(response.body).toEqual(NOT_FOUND)
  })

  test("marks all of the user's, and nobody else's", async () => {
    const user = await createVolunteer()
    const other = await createVolunteer()
    // More than the list shows
    await createNotifications(user, 55)
    await createNotifications(other, 2)
    const response = await send(user, 'patch', '/api/notifications/read-all')

    expect(response.status).toBe(204)
    expect(await unreadCountOf(user)).toBe(0)
    expect(await unreadCountOf(other)).toBe(2)
  })
})

describe('deleting', () => {
  const countOf = (user: UserDocument) =>
    Notification.countDocuments({ user: user._id })

  test.each(['donator', 'recipient', 'volunteer', 'admin'] as const)(
    'a %s can delete one and then all of them',
    async (role) => {
      const user = await createUser({ role, recipientType: 'citizen' })
      const [first] = await createNotifications(user, 3)

      const one = await send(user, 'delete', `/api/notifications/${first?.id}`)
      expect(one.status).toBe(204)
      expect(await countOf(user)).toBe(2)

      const all = await send(user, 'delete', '/api/notifications')
      expect(all.status).toBe(204)
      expect(await countOf(user)).toBe(0)
    },
  )

  test('removes only that one, and the unread number follows', async () => {
    const user = await createVolunteer()
    const [read, unread, last] = await createNotifications(user, 3)
    await Notification.updateOne({ _id: read?._id }, { read: true })
    const getList = async () => {
      const { body } = await send(user, 'get', '/api/notifications')
      return {
        ids: body.notifications.map(({ id }: { id: string }) => id),
        unreadCount: body.unreadCount,
      }
    }

    await send(user, 'delete', `/api/notifications/${unread?.id}`)
    expect(await getList()).toEqual({
      ids: [last?.id, read?.id],
      unreadCount: 1,
    })

    await send(user, 'delete', `/api/notifications/${read?.id}`)
    expect(await getList()).toEqual({ ids: [last?.id], unreadCount: 1 })
  })

  test("answers 404 for someone else's notification and keeps it", async () => {
    const other = await createVolunteer()
    const [notification] = await createNotifications(other, 1)

    for (const user of [
      await createVolunteer(),
      await createUser({ role: 'admin' }),
    ]) {
      const response = await send(
        user,
        'delete',
        `/api/notifications/${notification?.id}`,
      )
      expect(response.status).toBe(404)
      expect(response.body).toEqual(NOT_FOUND)
    }
    expect(await countOf(other)).toBe(1)
  })

  test.each([UNKNOWN_ID, 'not-an-id'])('answers 404 for %s', async (id) => {
    const user = await createVolunteer()
    await createNotifications(user, 1)
    const response = await send(user, 'delete', `/api/notifications/${id}`)

    expect(response.status).toBe(404)
    expect(response.body).toEqual(NOT_FOUND)
    expect(await countOf(user)).toBe(1)
  })

  test('brings the next older one into a full list', async () => {
    const user = await createVolunteer()
    const all = await createNotifications(user, 51)
    await send(user, 'delete', `/api/notifications/${all[50]?.id}`)

    const { body } = await send(user, 'get', '/api/notifications')
    expect(body.notifications).toHaveLength(50)
    expect(body.notifications[49].message).toBe('Notification 1')
  })

  test("deletes all of the user's, and nobody else's", async () => {
    const user = await createVolunteer()
    const other = await createVolunteer()
    // More than the list shows, and one that was read
    const all = await createNotifications(user, 55)
    await Notification.updateOne({ _id: all[0]?._id }, { read: true })
    await createNotifications(other, 2)
    const response = await send(user, 'delete', '/api/notifications')

    expect(response.status).toBe(204)
    expect(await countOf(user)).toBe(0)
    expect(await countOf(other)).toBe(2)
  })

  test('deleting all with none answers 204', async () => {
    const response = await send(
      await createVolunteer(),
      'delete',
      '/api/notifications',
    )

    expect(response.status).toBe(204)
  })

  test("leaves the other person's notification of the same event", async () => {
    const world = await createWorld()
    await allowed(askForDelivery, world)
    await Notification.deleteMany()
    await allowed(accept, world)
    const { body } = await send(world.donator, 'get', '/api/notifications')
    const path = `/api/notifications/${body.notifications[0].id}`

    expect((await send(world.donator, 'delete', path)).status).toBe(204)
    const left = await written(world)
    expect(left.map((notification) => notification.for)).toEqual(['recipient'])
  })
})

test.each([
  ['get', '/api/notifications'],
  ['patch', `/api/notifications/${UNKNOWN_ID}/read`],
  ['patch', '/api/notifications/read-all'],
  ['delete', `/api/notifications/${UNKNOWN_ID}`],
  ['delete', '/api/notifications'],
] as const)('%s %s answers 401 without a login', async (method, path) => {
  expect((await send(null, method, path)).status).toBe(401)
})

describe('the switches', () => {
  const ROLES = ['donator', 'recipient', 'volunteer'] as const
  const create = (role: string) =>
    createUser({ role, recipientType: 'citizen', businessName: 'Test Bakery' })
  const save = (user: UserDocument, notificationPreferences: unknown) =>
    send(user, 'patch', '/api/users/me', { notificationPreferences })
  const getMe = async (user: UserDocument) =>
    (await send(user, 'get', '/api/auth/me')).body.user

  // Every switch of the role, all on
  const allOn = (role: (typeof ROLES)[number]) =>
    Object.fromEntries(NOTIFICATION_SWITCHES[role].map((name) => [name, true]))

  test.each(ROLES)('all are on for a %s who never set them', async (role) => {
    const user = await create(role)
    const stored = await User.findById(user._id).lean()

    expect(stored).not.toHaveProperty('notificationPreferences')
    expect((await getMe(user)).notificationPreferences).toEqual(allOn(role))
  })

  test.each(ROLES)('a %s can set each on its own', async (role) => {
    const user = await create(role)
    const [first, second, third] = NOTIFICATION_SWITCHES[role]

    const steps = [
      [{ [first]: false }, { [first]: false, [second]: true, [third]: true }],
      [{ [second]: false }, { [first]: false, [second]: false, [third]: true }],
      [{ [third]: false }, { [first]: false, [second]: false, [third]: false }],
      [{ [first]: true }, { [first]: true, [second]: false, [third]: false }],
    ]
    for (const [change, expected] of steps) {
      const response = await save(user, change)
      expect(response.status).toBe(200)
      expect(response.body.user.notificationPreferences).toEqual(expected)
      expect((await getMe(user)).notificationPreferences).toEqual(expected)
    }
  })

  test.each([...ROLES, 'admin'] as const)(
    'a %s cannot set the switches of another role',
    async (role) => {
      const user = await create(role)
      // The sponsor's switch is shared by every role except the admin.
      const own: readonly string[] = NOTIFICATION_SWITCHES[role]
      const others = new Set(
        Object.values(NOTIFICATION_SWITCHES)
          .flat()
          .filter((name) => !own.includes(name)),
      )

      for (const name of others) {
        const response = await save(user, { [name]: false })
        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual([
          {
            field: 'notificationPreferences',
            message: 'Your role does not have these notifications.',
          },
        ])
      }
      const stored = await User.findById(user._id).lean()
      expect(stored).not.toHaveProperty('notificationPreferences')
    },
  )

  test('a refused switch also refuses the rest of the request', async () => {
    const user = await create('volunteer')
    const response = await send(user, 'patch', '/api/users/me', {
      name: 'New Name',
      notificationPreferences: {
        deliveryRequests: false,
        deliveryUpdates: true,
      },
    })

    expect(response.status).toBe(400)
    expect(await getMe(user)).toMatchObject({
      name: 'Test User',
      notificationPreferences: { deliveryRequests: true },
    })
  })

  test.each([
    ['a text', { deliveryRequests: 'false' }],
    ['nothing', { deliveryRequests: null }],
    ['no switches', null],
    ['a list', []],
  ])('refuses %s', async (_case, preferences) => {
    const response = await save(await create('volunteer'), preferences)

    expect(response.status).toBe(400)
    expect(response.body.errors[0].message).toBe(
      'Choose on or off for each notification.',
    )
  })

  test('the admin has none', async () => {
    const admin = await createUser({ role: 'admin' })

    expect(await getMe(admin)).not.toHaveProperty('notificationPreferences')
  })
})
