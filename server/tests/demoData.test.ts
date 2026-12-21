import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { getProfileSchema, packagePostSchema, signupSchema } from '@zfw/shared'
import request from 'supertest'
import { beforeAll, describe, expect, test } from 'vitest'
import app from '../src/app.ts'
import { config } from '../src/config/config.ts'
import { Notification } from '../src/models/Notification.ts'
import { Package } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import {
  createDemoData,
  removeDemoData,
} from '../src/services/demoDataService.ts'
import {
  DEMO_EMAIL_ENDING,
  DEMO_PASSWORD,
  demoAccounts,
} from '../src/utils/demoDetails.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPin, toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const PIN = { latitude: 43.8563, longitude: 18.4131 }
const HOUR = 60 * 60 * 1000
const names = Object.keys(demoAccounts)

beforeAll(async () => {
  await Promise.all([User.init(), Reservation.init()])
})

// Requests as the site sends them

const as = (user: UserDocument) => ({
  get: async (path: string) =>
    withoutHash(
      await request(app)
        .get(`/api${path}`)
        .set('Cookie', `${LOGIN_COOKIE}=${createToken(user.id)}`)
        .expect(200),
    ).body,
  post: (path: string, body: object = {}) =>
    request(app)
      .post(`/api${path}`)
      .set('Cookie', `${LOGIN_COOKIE}=${createToken(user.id)}`)
      .send(body),
})
const demoUser = (name: string) =>
  User.findOne({ email: name + DEMO_EMAIL_ENDING }).orFail()
const demoPackage = (title: string) => Package.findOne({ title }).orFail()
const messagesOf = async (name: string) =>
  (await Notification.find({ user: (await demoUser(name))._id }))
    .map(({ message }) => message)
    .sort()

// Users and packages that have nothing to do with the demo

let userNumber = 0
const createUser = (fields: object) =>
  User.create({
    name: 'Amar T.',
    email: `user${++userNumber}@example.com`,
    passwordHash: 'not-a-real-hash',
    ...fields,
  })
const createRecipient = (fields: object = {}) =>
  createUser({
    role: 'recipient',
    recipientType: 'citizen',
    deliveryPin: toPoint(PIN),
    ...fields,
  })
const createDonator = () =>
  createUser({
    role: 'donator',
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
  })
const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    donator: donator._id,
    title: 'Real bag',
    category: 'bakery',
    priceType: 'free',
    price: 0,
    pickupUntil: new Date(Date.now() + 3 * HOUR),
    businessName: 'Pekara Centar',
    pickupPin: toPoint(PIN),
    ...fields,
  })
const reserve = (user: UserDocument, packageId: string, method = 'collect') =>
  as(user).post(`/packages/${packageId}/reservation`, { method }).expect(201)

// Everything in the database, with the fields that are not loaded by default
async function readAll() {
  const [users, packages, reservations, notifications] = await Promise.all([
    User.find().select('+passwordHash').sort({ _id: 1 }).lean(),
    Package.find().sort({ _id: 1 }).lean(),
    Reservation.find().select('+pickupCode').sort({ _id: 1 }).lean(),
    Notification.find().sort({ _id: 1 }).lean(),
  ])
  return { users, packages, reservations, notifications }
}

describe('creating the demo data', () => {
  test('creates ten accounts that can log in', async () => {
    const result = await createDemoData()

    expect(result).toMatchObject({
      createdAccounts: 10,
      keptAccounts: 0,
      packages: 12,
      replacedPackages: 0,
    })
    expect(await User.countDocuments()).toBe(10)
    expect(await User.countDocuments({ role: 'donator' })).toBe(6)
    expect(await User.countDocuments({ role: 'recipient' })).toBe(3)
    expect(await User.countDocuments({ role: 'volunteer' })).toBe(1)
    for (const email of result.emails) {
      expect(email).toMatch(/@demo\.zerofoodwaste\.test$/)
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'DemoPass2026' })
      expect(withoutHash(response).status).toBe(200)
    }
  })

  test('verifies the demo volunteer and nobody else', async () => {
    const real = await createUser({ role: 'volunteer' })
    await createDemoData()

    expect((await demoUser('volunteer1')).verification).toBe('verified')
    expect((await User.findById(real._id).orFail()).verification).toBe(
      undefined,
    )
  })

  test.each(names)('gives %s details that the site accepts', async (name) => {
    const { signup, profile } = demoAccounts[name as keyof typeof demoAccounts]

    expect(signupSchema.parse({ ...signup, password: DEMO_PASSWORD })).toEqual({
      ...signup,
      password: DEMO_PASSWORD,
    })
    expect(getProfileSchema(signup).parse(profile)).toEqual(profile)
  })

  test('gives the businesses and recipients their places', async () => {
    await createDemoData()

    const business = await demoUser('business1')
    expect(business).toMatchObject({
      name: 'Demo Donator 1',
      businessName: 'Demo Pekara Baščaršija',
      address: 'Baščaršija, Sarajevo',
      closingTime: '20:00',
    })
    for (const user of await User.find({ role: 'donator' })) {
      const { latitude, longitude } = toPin(user.pickupPin) ?? PIN
      expect(latitude).toBeGreaterThan(43.82)
      expect(latitude).toBeLessThan(43.88)
      expect(longitude).toBeGreaterThan(18.3)
      expect(longitude).toBeLessThan(18.44)
    }
    expect((await demoUser('recipient1')).organizationName).toBe(
      'Demo Udruženje Solidarnost',
    )
    expect((await demoUser('recipient2')).deliveryAddress).toBe(
      'Čengić Vila, Sarajevo',
    )
    expect(toPin((await demoUser('recipient3')).deliveryPin)).toBeDefined()
  })

  test('offers eight packages of six businesses, two to six hours ahead', async () => {
    const start = Date.now()
    await createDemoData()

    const { packages } = await as(await demoUser('recipient3')).get('/packages')
    expect(
      packages
        .map((item: { businessName: string; title: string; price: number }) =>
          [item.businessName, item.title, item.price].join(', '),
        )
        .sort(),
    ).toEqual([
      'Demo Bistro Marijin Dvor, Lunch surprise, 3',
      'Demo Market Grbavica, Fruit and vegetable box, 2',
      'Demo Pekara Baščaršija, Bread and pastry bag, 0',
      'Demo Pekara Baščaršija, Bread and pastry bag, 0',
      'Demo Pekara Dobrinja, Burek box, 0',
      'Demo Pekara Dobrinja, Morning pastry bag, 1',
      'Demo Restoran Ilidža, Dinner for two, 0',
      'Demo Slastičarna Koševo, Cake box, 2.5',
    ])
    for (const item of await Package.find()) {
      const { title, category, priceType, price, pickupUntil } = item
      const details = { title, category, priceType, price }
      // The form on the site would accept it as well.
      expect(
        packagePostSchema.parse({
          ...details,
          pickupUntil: pickupUntil.toISOString(),
          count: 1,
        }),
      ).toMatchObject(details)
      expect(pickupUntil.getTime()).toBeGreaterThan(Date.now() + 2 * HOUR)
      expect(pickupUntil.getTime()).toBeLessThan(start + 6 * HOUR)
    }
  })

  test('gives the recipients and the volunteer their reservations', async () => {
    await createDemoData()
    const listOf = async (name: string, path: string, key: string) =>
      (await as(await demoUser(name)).get(path))[key].map(
        (item: { status: string; method: string; package: object }) => ({
          status: item.status,
          method: item.method,
          title: (item.package as { title: string }).title,
        }),
      )
    const mine = '/reservations/mine'

    expect(await listOf('recipient1', mine, 'reservations')).toEqual([
      { title: 'Soup and bread', status: 'reserved', method: 'collect' },
      { title: 'Bread bag', status: 'pickedUp', method: 'collect' },
    ])
    expect(await listOf('recipient2', mine, 'reservations')).toEqual([
      { title: 'Sweet surprise', status: 'reserved', method: 'delivery' },
      { title: 'Grocery bag', status: 'delivered', method: 'delivery' },
    ])
    expect(await listOf('recipient3', mine, 'reservations')).toEqual([])

    const volunteer = as(await demoUser('volunteer1'))
    const own = await volunteer.get('/deliveries/mine')
    expect(own.deliveries).toMatchObject([
      { status: 'delivered', package: { title: 'Grocery bag' } },
    ])
    const open = await volunteer.get('/deliveries/open')
    expect(open.deliveries).toMatchObject([
      { package: { title: 'Sweet surprise' } },
    ])

    const { reservations } = await as(await demoUser('recipient1')).get(mine)
    expect(reservations[0].pickupCode).toMatch(/^[0-9]{4}$/)
    for (const title of [
      'Soup and bread',
      'Bread bag',
      'Sweet surprise',
      'Grocery bag',
    ]) {
      const item = await demoPackage(title)
      const reservation = await Reservation.findOne({ package: item._id })
      expect(reservation?.status).toBe(item.status)
    }
  })

  test('writes the notifications of real use', async () => {
    await createDemoData()

    expect(await messagesOf('business1')).toEqual([
      'Demo Recipient 1 reserved Bread bag.',
    ])
    expect(await messagesOf('business3')).toEqual([
      'Demo Recipient 2 reserved Grocery bag.',
      'Demo Volunteer 1 will collect Grocery bag for Demo Recipient 2.',
      'Grocery bag was delivered to Demo Recipient 2.',
    ])
    expect(await messagesOf('recipient2')).toEqual([
      'Demo Volunteer 1 is on the way with Grocery bag.',
      'Demo Volunteer 1 will deliver Grocery bag.',
    ])
    expect(await messagesOf('volunteer1')).toEqual([
      'New delivery request: Grocery bag from Demo Market Grbavica.',
      'New delivery request: Sweet surprise from Demo Slastičarna Koševo.',
    ])
  })
})

describe('creating the demo data again', () => {
  test('keeps the accounts and makes no second copy', async () => {
    await createDemoData()
    const before = await readAll()
    const result = await createDemoData()
    const after = await readAll()

    expect(result).toMatchObject({
      createdAccounts: 0,
      keptAccounts: 10,
      packages: 12,
      replacedPackages: 12,
    })
    const ids = (list: { _id: object }[]) => list.map(({ _id }) => String(_id))
    expect(ids(after.users)).toEqual(ids(before.users))
    for (const key of ['packages', 'reservations', 'notifications'] as const) {
      expect(after[key]).toHaveLength(before[key].length)
      const old = ids(before[key])
      expect(ids(after[key]).filter((id) => old.includes(id))).toEqual([])
    }
  })

  test('sets back what was changed during a demo', async () => {
    await createDemoData()
    const read = () =>
      User.find()
        .select('-updatedAt -__v')
        .sort({ _id: 1 })
        .lean<{ _id: object }[]>()
    const before = await read()

    const business = await demoUser('business1')
    business.set({
      name: 'Changed',
      businessName: 'Changed',
      address: undefined,
      phone: '061 123 456',
      pickupPin: toPoint(PIN),
      passwordHash: 'changed',
      blocked: true,
      notificationPreferences: { packageReservations: false },
    })
    await business.save()
    const recipient = await demoUser('recipient1')
    recipient.set({ deliveryPin: toPoint(PIN), deliveryAddress: 'Titova 20' })
    await recipient.save()
    await createDemoData()

    expect(await read()).toEqual(before)
    expect(await messagesOf('business1')).toHaveLength(1)
    await request(app)
      .post('/api/auth/login')
      .send({ email: business.email, password: DEMO_PASSWORD })
      .expect(200)
  })

  test('verifies the demo volunteer again', async () => {
    await createDemoData()
    for (const verification of ['suspended', 'pending', undefined]) {
      const volunteer = await demoUser('volunteer1')
      volunteer.set({ verification })
      await volunteer.save()
      await createDemoData()

      expect((await demoUser('volunteer1')).verification).toBe('verified')
    }
  })

  test('ends what demo accounts have open elsewhere, and works in any state', async () => {
    await createDemoData()
    const donator = await createDonator()
    const realItem = await createPackage(donator)
    await reserve(await demoUser('recipient3'), realItem.id)
    // A real recipient's package is on its way with the demo volunteer.
    const real = await createRecipient()
    const cakeBox = await demoPackage('Cake box')
    const { body } = await reserve(real, cakeBox.id, 'delivery')
    const { id, pickupCode } = body.reservation
    await as(await demoUser('volunteer1'))
      .post(`/reservations/${id}/accept-delivery`)
      .expect(200)
    await as(await demoUser('business4'))
      .post(`/reservations/${id}/confirm-pickup`, { pickupCode })
      .expect(200)

    expect(await createDemoData()).toMatchObject({ packages: 12 })

    expect((await Package.findById(realItem._id))?.status).toBe('announced')
    expect(await Reservation.exists({ recipient: real._id })).toBeNull()
    expect(await Package.countDocuments()).toBe(13)
  })
})

describe('removing the demo data', () => {
  test('removes all of it and leaves everything else as it was', async () => {
    const admin = await createUser({ role: 'admin', name: 'The Admin' })
    const donator = await createDonator()
    const recipient = await createRecipient()
    const similar = await createRecipient({
      email: 'someone@demo.zerofoodwaste.test.example.com',
    })
    const realItem = await createPackage(donator)
    await reserve(recipient, realItem.id)
    const before = await readAll()

    await createDemoData()
    const other = await createRecipient({ name: 'Emir K.' })
    await reserve(other, (await demoPackage('Lunch surprise')).id)
    const demoIds = (
      await User.find({ email: { $regex: /@demo\.zerofoodwaste\.test$/ } })
    ).map(({ _id }) => _id)

    expect(await removeDemoData()).toEqual({ accounts: 10, packages: 12 })

    const after = await readAll()
    expect(after.packages).toEqual(before.packages)
    expect(after.reservations).toEqual(before.reservations)
    expect(after.users.map(({ _id }) => _id)).toEqual(
      [admin, donator, recipient, similar, other].map(({ _id }) => _id),
    )
    expect(after.users.slice(0, 4)).toEqual(before.users)
    expect(await Notification.exists({ user: { $in: demoIds } })).toBeNull()
    expect(
      after.notifications.filter(({ user }) => user.equals(donator._id)),
    ).toEqual(before.notifications)

    // The one who waited for a demo package was told, and can reserve again.
    expect(await Notification.find({ user: other._id })).toMatchObject([
      { message: 'Demo Bistro Marijin Dvor cancelled Lunch surprise.' },
    ])
    await reserve(other, (await createPackage(donator)).id)
  })

  test('ends what demo accounts have open on other packages', async () => {
    await createDemoData()
    const donator = await createDonator()
    const [first, second] = [
      await createPackage(donator),
      await createPackage(donator, { title: 'Second bag' }),
    ]
    await reserve(await demoUser('recipient3'), first.id)
    const real = await createRecipient()
    const { body } = await reserve(real, second.id, 'delivery')
    const { id, pickupCode } = body.reservation
    await as(await demoUser('volunteer1'))
      .post(`/reservations/${id}/accept-delivery`)
      .expect(200)

    expect(await removeDemoData()).toEqual({ accounts: 10, packages: 12 })

    expect((await Package.findById(first._id))?.status).toBe('announced')
    const open = await Reservation.findById(id).select('+pickupCode')
    expect(open).toMatchObject({ status: 'reserved' })
    expect(open?.volunteer).toBeUndefined()
    expect(open?.pickupCode).not.toBe(pickupCode)
    expect(
      await Notification.exists({
        user: donator._id,
        message:
          'Demo Recipient 3 cancelled their reservation of Real bag. It is available again.',
      }),
    ).not.toBeNull()
  })

  test.each([
    ['removing', removeDemoData],
    ['creating again', createDemoData],
  ])(
    '%s changes nothing while a demo account has a real package in delivery',
    async (_name, command) => {
      await createDemoData()
      const donator = await createDonator()
      const item = await createPackage(donator)
      const { body } = await reserve(
        await createRecipient(),
        item.id,
        'delivery',
      )
      const { id, pickupCode } = body.reservation
      const volunteer = as(await demoUser('volunteer1'))
      await volunteer.post(`/reservations/${id}/accept-delivery`).expect(200)
      await as(donator)
        .post(`/reservations/${id}/confirm-pickup`, { pickupCode })
        .expect(200)
      const before = await readAll()

      await expect(command()).rejects.toThrow(
        'Nothing was changed: a package of a business outside the demo is in delivery.\n- package: Real bag\n- demo account: volunteer1@demo.zerofoodwaste.test',
      )
      expect(await readAll()).toEqual(before)

      await volunteer.post(`/reservations/${id}/delivered`).expect(200)
      await command()
      expect((await Package.findById(item._id))?.status).toBe('delivered')
    },
  )

  test('changes nothing when there is no demo data', async () => {
    const donator = await createDonator()
    await createPackage(donator)
    const before = await readAll()

    expect(await removeDemoData()).toEqual({ accounts: 0, packages: 0 })
    expect(await readAll()).toEqual(before)
  })
})

describe('the commands', () => {
  // Run as their own programs. Variables that are set here win over server/.env, so they
  // always use the in-memory database.
  function runScript(file: string, uri = config.mongodbUri) {
    return new Promise<{ exitCode: unknown; output: string }>((resolve) => {
      execFile(
        process.execPath,
        ['--import', 'tsx', `src/${file}`],
        {
          cwd: fileURLToPath(new URL('..', import.meta.url)),
          env: { ...process.env, MONGODB_URI: uri },
          timeout: 25_000,
        },
        (error, stdout, stderr) => {
          // The code is null when the script did not finish by itself.
          resolve({ exitCode: error ? error.code : 0, output: stdout + stderr })
        },
      )
    })
  }

  const loginLines = [
    'Log in with the password DemoPass2026 and one of these emails:',
    ...names.map((name) => `- ${name}@demo.zerofoodwaste.test`),
    '',
  ].join('\n')

  test('say what they have done, and finish by themselves', async () => {
    const database = 'Database: zerofoodwaste-test\n'
    expect(await runScript('removeDemoData.ts')).toEqual({
      exitCode: 0,
      output: `${database}There is no demo data. Nothing was changed.\n`,
    })
    expect(await runScript('demoData.ts')).toEqual({
      exitCode: 0,
      output: `${database}Demo accounts: 10 created, 0 kept\nDemo packages: 12 created, 0 old ones removed\n${loginLines}`,
    })
    expect(await runScript('demoData.ts')).toEqual({
      exitCode: 0,
      output: `${database}Demo accounts: 0 created, 10 kept\nDemo packages: 12 created, 12 old ones removed\n${loginLines}`,
    })
    expect(await runScript('removeDemoData.ts')).toEqual({
      exitCode: 0,
      output: `${database}Removed: 10 demo accounts with their notifications, and 12 demo packages with their reservations\n`,
    })
    expect(await User.countDocuments()).toBe(0)
  }, 90_000)

  test.each(['demoData.ts', 'removeDemoData.ts'])(
    '%s explains a failed connection without the address',
    async (file) => {
      // Nothing listens on port 1.
      const { exitCode, output } = await runScript(
        file,
        'mongodb://someone:secret@127.0.0.1:1/real-name',
      )

      expect(exitCode).toBe(1)
      expect(output).toContain('Nothing was changed: no database connection')
      for (const part of ['someone', 'secret', '127.0.0.1', 'mongodb://']) {
        expect(output).not.toContain(part)
      }
    },
    30_000,
  )
})
