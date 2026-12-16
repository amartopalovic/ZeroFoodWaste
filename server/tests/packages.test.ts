import { PACKAGE_STATUSES, type PackageStatus } from '@zfw/shared'
import request from 'supertest'
import { describe, expect, test } from 'vitest'
import app from '../src/app.ts'
import { Package } from '../src/models/Package.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'

const SARAJEVO = { latitude: 43.8563, longitude: 18.4131 }
const MOSTAR = { latitude: 43.3438, longitude: 17.8078 }
const UNKNOWN_ID = '000000000000000000000000'

const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000)

// What a donator sends to post one free package.
const freePackage = () => ({
  title: 'Bread and pastries',
  description: 'From today',
  category: 'bakery' as const,
  priceType: 'free' as const,
  pickupUntil: inHours(2).toISOString(),
  count: 1,
})
const symbolicPackage = () => ({
  ...freePackage(),
  priceType: 'symbolic',
  price: 2.5,
})

let emailNumber = 0
const createUser = (fields: object) =>
  User.create({
    name: 'Test User',
    email: `user${++emailNumber}@example.com`,
    passwordHash: 'not-a-real-hash',
    ...fields,
  })

const createDonator = (fields: object = {}) =>
  createUser({
    role: 'donator',
    businessName: 'Test Bakery',
    address: 'Ferhadija 1',
    pickupPin: toPoint(SARAJEVO),
    ...fields,
  })
const createRecipient = () =>
  createUser({ role: 'recipient', recipientType: 'citizen' })
const createVolunteer = () => createUser({ role: 'volunteer' })
const createAdmin = () => createUser({ role: 'admin' })

// Puts a package straight into the database, also one that could not be posted.
const createPackage = (donator: UserDocument, fields: object = {}) =>
  Package.create({
    ...freePackage(),
    price: 0,
    donator: donator._id,
    businessName: donator.businessName ?? undefined,
    address: donator.address ?? undefined,
    pickupPin: toPoint(SARAJEVO),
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

const postPackage = (user: UserDocument, body: object) =>
  send(user, 'post', '/api/packages', body)

const statusOf = async (id: string) => (await Package.findById(id))?.status

const idsIn = (response: { body: { packages: { id: string }[] } }) =>
  response.body.packages.map((item) => item.id)

describe('POST /api/packages', () => {
  test.each([
    ['a free package, with price 0', freePackage, 0],
    ['a symbolic package', symbolicPackage, 2.5],
  ])('posts %s', async (_what, body, price) => {
    const donator = await createDonator()
    const { count, ...fields } = body()
    const response = await postPackage(donator, { ...fields, count })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      packages: [
        {
          ...fields,
          id: expect.any(String),
          donatorId: donator.id,
          price,
          pickupUntil: expect.any(String),
          status: 'announced',
          businessName: 'Test Bakery',
          address: 'Ferhadija 1',
          pickupPin: SARAJEVO,
          createdAt: expect.any(String),
        },
      ],
    })
  })

  test('posts 5 identical packages at once', async () => {
    const donator = await createDonator()
    const response = await postPackage(donator, {
      ...symbolicPackage(),
      count: 5,
    })

    expect(response.status).toBe(201)
    expect(new Set(idsIn(response)).size).toBe(5)
    expect(
      await Package.countDocuments({
        donator: donator._id,
        title: 'Bread and pastries',
        price: 2.5,
        status: 'announced',
      }),
    ).toBe(5)
  })

  test.each([
    ['the shortest title', { title: 'Pie' }],
    ['the longest title', { title: 'a'.repeat(80) }],
    ['no description', { description: undefined }],
    ['an empty description', { description: '' }],
    ['the longest description', { description: 'a'.repeat(300) }],
    ['a price of 0.01 KM', { priceType: 'symbolic', price: 0.01 }],
    ['a price of 10 KM', { priceType: 'symbolic', price: 10 }],
    ['a price with two decimals', { priceType: 'symbolic', price: 1.15 }],
    ['20 packages', { count: 20 }],
  ])('accepts %s', async (_what, change) => {
    const donator = await createDonator()
    const response = await postPackage(donator, { ...freePackage(), ...change })

    expect(response.status).toBe(201)
  })

  test('a free package has price 0, whatever price was sent', async () => {
    const donator = await createDonator()
    const response = await postPackage(donator, { ...freePackage(), price: 7 })

    expect(response.body.packages[0].price).toBe(0)
  })

  test('ignores what only the server may set', async () => {
    const donator = await createDonator()
    const other = await createDonator()
    const response = await postPackage(donator, {
      ...freePackage(),
      status: 'delivered',
      donator: other.id,
      businessName: 'Another Bakery',
      pickupPin: MOSTAR,
    })

    expect(response.body.packages[0]).toMatchObject({
      status: 'announced',
      donatorId: donator.id,
      businessName: 'Test Bakery',
      pickupPin: SARAJEVO,
    })
  })

  const symbolic = { priceType: 'symbolic' }
  const tooFewCharacters = 'The title must have at least 3 characters.'
  const twoDecimals = 'The price can have at most two decimals.'
  const moreThanZero = 'The price must be more than 0 KM.'
  const count = 'Enter a number of packages from 1 to 20.'

  test.each([
    ['a missing title', { title: undefined }, 'title', 'Enter a title.'],
    ['a title of 2 characters', { title: ' ab ' }, 'title', tooFewCharacters],
    [
      'a title of 81 characters',
      { title: 'a'.repeat(81) },
      'title',
      'The title can have at most 80 characters.',
    ],
    [
      'a description of 301 characters',
      { description: 'a'.repeat(301) },
      'description',
      'The description can have at most 300 characters.',
    ],
    [
      'a missing category',
      { category: undefined },
      'category',
      'Choose a category.',
    ],
    [
      'an unknown category',
      { category: 'drinks' },
      'category',
      'Choose a category.',
    ],
    [
      'a missing price type',
      { priceType: undefined },
      'priceType',
      'Choose free or symbolic.',
    ],
    [
      'an unknown price type',
      { priceType: 'full' },
      'priceType',
      'Choose free or symbolic.',
    ],
    ['a symbolic package without a price', symbolic, 'price', 'Enter a price.'],
    ['a symbolic price of 0', { ...symbolic, price: 0 }, 'price', moreThanZero],
    ['a negative price', { ...symbolic, price: -1 }, 'price', moreThanZero],
    [
      'a price above 10 KM',
      { ...symbolic, price: 10.01 },
      'price',
      'The price can be at most 10 KM.',
    ],
    [
      'a price with three decimals',
      { ...symbolic, price: 2.505 },
      'price',
      twoDecimals,
    ],
    [
      'a missing deadline',
      { pickupUntil: undefined },
      'pickupUntil',
      'Enter a pickup deadline.',
    ],
    [
      'a deadline that is not a date',
      { pickupUntil: '21:00' },
      'pickupUntil',
      'Enter a pickup deadline.',
    ],
    [
      'a deadline in the past',
      { pickupUntil: inHours(-0.1).toISOString() },
      'pickupUntil',
      'The pickup deadline must be in the future.',
    ],
    [
      'a deadline more than 24 hours ahead',
      { pickupUntil: inHours(24.1).toISOString() },
      'pickupUntil',
      'The pickup deadline can be at most 24 hours ahead.',
    ],
    ['a missing count', { count: undefined }, 'count', count],
    ['a count of 0', { count: 0 }, 'count', count],
    ['a count of 21', { count: 21 }, 'count', count],
    ['a count of 1.5', { count: 1.5 }, 'count', count],
  ])('refuses %s', async (_what, change, field, message) => {
    const donator = await createDonator()
    const response = await postPackage(donator, { ...freePackage(), ...change })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field, message }],
    })
    expect(await Package.countDocuments()).toBe(0)
  })

  test('refuses a donator without a pickup pin', async () => {
    const donator = await createDonator({ pickupPin: undefined })
    const response = await postPackage(donator, freePackage())

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'Set your pickup location in Settings before posting a package.',
    })
    expect(await Package.countDocuments()).toBe(0)
  })

  test.each([
    ['a recipient', createRecipient],
    ['a volunteer', createVolunteer],
    ['the admin', createAdmin],
  ])('refuses %s', async (_who, create) => {
    const response = await postPackage(await create(), freePackage())

    expect(response.status).toBe(403)
    expect(await Package.countDocuments()).toBe(0)
  })

  test('the package keeps the business details when the donator changes theirs', async () => {
    const donator = await createDonator()
    const id = (await postPackage(donator, freePackage())).body.packages[0].id
    const change = await send(donator, 'patch', '/api/users/me', {
      businessName: 'Renamed Bakery',
      address: 'Titova 2',
      pickupPin: MOSTAR,
    })
    expect(change.status).toBe(200)

    const response = await send(donator, 'get', `/api/packages/${id}`)
    expect(response.body.package).toMatchObject({
      businessName: 'Test Bakery',
      address: 'Ferhadija 1',
      pickupPin: SARAJEVO,
    })
  })
})

describe('GET /api/packages', () => {
  test('lists packages of every donator, soonest deadline first', async () => {
    const [first, second] = [await createDonator(), await createDonator()]
    const late = await createPackage(first, { pickupUntil: inHours(5) })
    const soon = await createPackage(second, { pickupUntil: inHours(1) })
    const middle = await createPackage(first, { pickupUntil: inHours(3) })
    const response = await send(await createRecipient(), 'get', '/api/packages')

    expect(response.status).toBe(200)
    expect(idsIn(response)).toEqual([soon.id, middle.id, late.id])
  })

  test('hides packages past their deadline', async () => {
    const donator = await createDonator()
    await createPackage(donator, { pickupUntil: inHours(-0.01) })
    const response = await send(donator, 'get', '/api/packages')

    expect(response.body).toEqual({ packages: [] })
  })

  test('hides packages in every status except announced', async () => {
    const donator = await createDonator()
    for (const status of PACKAGE_STATUSES) {
      await createPackage(donator, { status })
    }
    const response = await send(donator, 'get', '/api/packages')

    expect(
      response.body.packages.map((item: { status: string }) => item.status),
    ).toEqual(['announced'])
  })

  test.each([
    ['a donator', createDonator],
    ['a recipient', createRecipient],
    ['a volunteer', createVolunteer],
    ['the admin', createAdmin],
  ])('is open to %s', async (_who, create) => {
    await createPackage(await createDonator())
    const response = await send(await create(), 'get', '/api/packages')

    expect(response.status).toBe(200)
    expect(response.body.packages).toHaveLength(1)
  })
})

describe('GET /api/packages/mine', () => {
  test("lists only the donator's own packages, in every status, newest first", async () => {
    const donator = await createDonator()
    await createPackage(await createDonator())
    const ids: string[] = []
    for (const status of PACKAGE_STATUSES) {
      ids.push((await createPackage(donator, { status })).id)
    }
    const past = await createPackage(donator, { pickupUntil: inHours(-5) })
    const response = await send(donator, 'get', '/api/packages/mine')

    expect(response.status).toBe(200)
    expect(idsIn(response)).toEqual([past.id, ...ids.reverse()])
  })

  test('refuses everyone who is not a donator', async () => {
    for (const create of [createRecipient, createVolunteer, createAdmin]) {
      const response = await send(await create(), 'get', '/api/packages/mine')
      expect(response.status).toBe(403)
    }
  })
})

describe('GET /api/packages/:id', () => {
  test('answers one package, in any status', async () => {
    const item = await createPackage(await createDonator(), {
      status: 'cancelled',
    })
    const response = await send(
      await createRecipient(),
      'get',
      `/api/packages/${item.id}`,
    )

    expect(response.status).toBe(200)
    expect(response.body.package).toMatchObject({
      id: item.id,
      status: 'cancelled',
      pickupPin: SARAJEVO,
    })
  })

  test.each([
    ['an unknown id', UNKNOWN_ID],
    ['a badly formed id', 'not-an-id'],
    ['an id of 12 characters', 'abcdefghijkl'],
  ])('answers 404 for %s', async (_what, id) => {
    const response = await send(
      await createRecipient(),
      'get',
      `/api/packages/${id}`,
    )

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: 'This package does not exist.' })
  })
})

describe('PATCH /api/packages/:id', () => {
  test('lets the owner change every field', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator)
    const changes = {
      title: 'Soup of the day',
      description: 'Still warm',
      category: 'meals',
      priceType: 'symbolic',
      price: 3,
      pickupUntil: inHours(4).toISOString(),
    }
    const response = await send(
      donator,
      'patch',
      `/api/packages/${item.id}`,
      changes,
    )

    expect(response.status).toBe(200)
    expect(response.body.package).toMatchObject({ id: item.id, ...changes })
    const stored = await send(donator, 'get', `/api/packages/${item.id}`)
    expect(stored.body).toEqual(response.body)
  })

  test('changes only the fields that were sent', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator, {
      priceType: 'symbolic',
      price: 4,
    })
    const path = `/api/packages/${item.id}`
    const before = (await send(donator, 'get', path)).body.package
    const response = await send(donator, 'patch', path, { title: 'New title' })

    expect(response.body.package).toEqual({ ...before, title: 'New title' })
  })

  test('removes the description when it is sent empty', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator)
    const response = await send(donator, 'patch', `/api/packages/${item.id}`, {
      description: '',
    })

    expect(response.status).toBe(200)
    expect(response.body.package).not.toHaveProperty('description')
  })

  test('sets the price to 0 when the package becomes free', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator, {
      priceType: 'symbolic',
      price: 4,
    })
    const response = await send(donator, 'patch', `/api/packages/${item.id}`, {
      priceType: 'free',
    })

    expect(response.body.package).toMatchObject({ priceType: 'free', price: 0 })
  })

  test('ignores what only the server may set', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator)
    const path = `/api/packages/${item.id}`
    const before = (await send(donator, 'get', path)).body
    const response = await send(donator, 'patch', path, {
      status: 'delivered',
      donator: UNKNOWN_ID,
      businessName: 'Another Bakery',
      pickupPin: MOSTAR,
      count: 5,
    })

    expect(response.status).toBe(200)
    expect(response.body).toEqual(before)
  })

  test.each([
    ['a title that is too short', { title: 'ab' }, 'title'],
    ['a price above 10 KM', { priceType: 'symbolic', price: 11 }, 'price'],
    ['a symbolic package without a price', { priceType: 'symbolic' }, 'price'],
    ['a price without its type', { price: 3 }, 'price'],
    [
      'a deadline in the past',
      { pickupUntil: inHours(-1).toISOString() },
      'pickupUntil',
    ],
  ])('refuses %s', async (_what, changes, field) => {
    const donator = await createDonator()
    const item = await createPackage(donator)
    const response = await send(
      donator,
      'patch',
      `/api/packages/${item.id}`,
      changes,
    )

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([
      { field, message: expect.any(String) },
    ])
  })

  test.each([
    ['another donator', createDonator],
    ['a recipient', createRecipient],
    ['a volunteer', createVolunteer],
  ])('refuses %s', async (_who, create) => {
    const item = await createPackage(await createDonator())
    const response = await send(
      await create(),
      'patch',
      `/api/packages/${item.id}`,
      { title: 'Not mine' },
    )

    expect(response.status).toBe(403)
    expect((await Package.findById(item.id))?.title).toBe(item.title)
  })

  test('refuses the owner once the package is not announced', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator, { status: 'reserved' })
    const response = await send(donator, 'patch', `/api/packages/${item.id}`, {
      title: 'Too late',
    })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'A package can be edited only while it is announced.',
    })
    expect((await Package.findById(item.id))?.title).toBe(item.title)
  })

  test('lets the admin edit any package, in any status', async () => {
    const admin = await createAdmin()
    for (const status of ['announced', 'reserved', 'delivered']) {
      const item = await createPackage(await createDonator(), { status })
      const response = await send(admin, 'patch', `/api/packages/${item.id}`, {
        title: 'Corrected title',
      })

      expect(response.status).toBe(200)
      expect(response.body.package).toMatchObject({
        title: 'Corrected title',
        status,
      })
    }
  })

  test('answers 404 for an unknown id', async () => {
    const path = `/api/packages/${UNKNOWN_ID}`
    const response = await send(await createAdmin(), 'patch', path, {})

    expect(response.status).toBe(404)
  })
})

describe('POST /api/packages/:id/cancel', () => {
  const cancel = (user: UserDocument, id: string) =>
    send(user, 'post', `/api/packages/${id}/cancel`)

  test('lets the owner cancel, and the package leaves the list', async () => {
    const donator = await createDonator()
    const item = await createPackage(donator)
    const response = await cancel(donator, item.id)

    expect(response.status).toBe(200)
    expect(response.body.package).toMatchObject({
      id: item.id,
      status: 'cancelled',
    })
    const list = await send(donator, 'get', '/api/packages')
    expect(list.body).toEqual({ packages: [] })
  })

  test('lets the admin cancel any package', async () => {
    const item = await createPackage(await createDonator())

    expect((await cancel(await createAdmin(), item.id)).status).toBe(200)
    expect(await statusOf(item.id)).toBe('cancelled')
  })

  test.each<PackageStatus>(['reserved', 'preparing', 'ready', 'inDelivery'])(
    'is possible while the package is %s',
    async (status) => {
      const donator = await createDonator()
      const item = await createPackage(donator, { status })

      expect((await cancel(donator, item.id)).status).toBe(200)
      expect(await statusOf(item.id)).toBe('cancelled')
    },
  )

  test.each<PackageStatus>(['cancelled', 'expired', 'pickedUp', 'delivered'])(
    'is refused when the package is already %s',
    async (status) => {
      const donator = await createDonator()
      const item = await createPackage(donator, { status })
      const response = await cancel(donator, item.id)

      expect(response.status).toBe(409)
      expect(response.body).toEqual({
        message: 'This package can no longer be cancelled.',
      })
      expect(await statusOf(item.id)).toBe(status)
    },
  )

  test.each([
    ['another donator', createDonator],
    ['a recipient', createRecipient],
    ['a volunteer', createVolunteer],
  ])('refuses %s', async (_who, create) => {
    const item = await createPackage(await createDonator())

    expect((await cancel(await create(), item.id)).status).toBe(403)
    expect(await statusOf(item.id)).toBe('announced')
  })

  test('answers 404 for an unknown id', async () => {
    expect((await cancel(await createAdmin(), UNKNOWN_ID)).status).toBe(404)
  })
})

describe("deleting a donator's account", () => {
  test('cancels their open packages and nothing else', async () => {
    const password = 'Password1'
    const donator = await createDonator({
      passwordHash: await hashPassword(password),
    })
    const announced = await createPackage(donator)
    const reserved = await createPackage(donator, { status: 'reserved' })
    const delivered = await createPackage(donator, { status: 'delivered' })
    const ofAnother = await createPackage(await createDonator())

    const wrong = await send(donator, 'delete', '/api/users/me', {
      password: 'Password2',
    })
    expect(wrong.status).toBe(400)
    expect(await statusOf(announced.id)).toBe('announced')

    const response = await send(donator, 'delete', '/api/users/me', {
      password,
    })
    expect(response.status).toBe(204)
    expect(await statusOf(announced.id)).toBe('cancelled')
    expect(await statusOf(reserved.id)).toBe('cancelled')
    expect(await statusOf(delivered.id)).toBe('delivered')
    expect(await statusOf(ofAnother.id)).toBe('announced')

    // The packages stay readable, with the copied business details.
    const path = `/api/packages/${announced.id}`
    const details = await send(await createRecipient(), 'get', path)
    expect(details.body.package.businessName).toBe('Test Bakery')
  })
})

describe('the Package model', () => {
  test('has an index for map searches and one for the list', async () => {
    await Package.init()
    const indexes = await Package.collection.indexes()

    expect(indexes.map((index) => index.key)).toEqual(
      expect.arrayContaining([
        { pickupPin: '2dsphere' },
        { status: 1, pickupUntil: 1 },
      ]),
    )
  })
})

describe('without a login', () => {
  test.each([
    ['get', '/api/packages'],
    ['post', '/api/packages'],
    ['get', '/api/packages/mine'],
    ['get', `/api/packages/${UNKNOWN_ID}`],
    ['patch', `/api/packages/${UNKNOWN_ID}`],
    ['post', `/api/packages/${UNKNOWN_ID}/cancel`],
  ] as const)('%s %s answers 401', async (method, path) => {
    const response = await send(null, method, path)

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ message: 'You need to log in.' })
  })
})
