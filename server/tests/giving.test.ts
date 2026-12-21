import request from 'supertest'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { Donation } from '../src/models/Donation.ts'
import { MealTemplate } from '../src/models/MealTemplate.ts'
import { Notification } from '../src/models/Notification.ts'
import { Package } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { hashPassword } from '../src/services/authService.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { toPoint } from '../src/utils/point.ts'
import { createToken } from '../src/utils/token.ts'
import { withoutHash } from './helpers/answers.ts'
const SARAJEVO = { latitude: 43.8563, longitude: 18.4131 }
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
  priceType: 'symbolic' as const,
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
const createRecipient = (fields: object = {}) =>
  createUser({ role: 'recipient', recipientType: 'citizen', ...fields })
const createVolunteer = () => createUser({ role: 'volunteer' })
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

beforeAll(async () => {
  await Donation.init()
})

afterEach(() => {
  vi.restoreAllMocks()
})
const url = '/api/donations'
test('only one sponsorship wins, hides identity and keeps the package free', async () => {
  const owner = await createDonator()
  const donor = await createRecipient()
  const item = await Package.create({
    ...symbolicPackage(),
    donator: owner._id,
    businessName: 'Bakery',
    pickupPin: toPoint(SARAJEVO),
  })
  const body = { kind: 'meal', packageId: item.id, amount: 250 }
  expect((await send(null, 'post', url, body)).status).toBe(401)
  expect(
    (await send(donor, 'post', url, { ...body, amount: 100 })).status,
  ).toBe(409)
  const results = await Promise.all([
    send(donor, 'post', url, body),
    send(donor, 'post', url, body),
  ])
  expect(results.map((r) => r.status).sort()).toEqual([201, 409])
  expect(await Donation.countDocuments()).toBe(1)
  const list = await send(owner, 'get', '/api/packages')
  expect(list.body.packages[0]).toMatchObject({
    sponsored: true,
    price: 0,
    priceType: 'free',
  })
  expect(list.text).not.toContain(donor.id)
  expect(
    (
      await send(owner, 'patch', '/api/packages/' + item.id, {
        priceType: 'symbolic',
        price: 3,
      })
    ).status,
  ).toBe(409)
  expect((await send(owner, 'get', url)).body.receipts).toEqual([])
  await Package.updateOne({ _id: item._id }, { status: 'expired' })
  expect((await send(donor, 'get', url)).body.receipts[0].status).toBe(
    'Refunded',
  )
})
test('verified volunteers can only claim once per completed delivery', async () => {
  const donor = await createRecipient()
  const volunteer = await createVolunteer()
  const business = await createDonator()
  const item = await Package.create({
    ...symbolicPackage(),
    donator: business._id,
    businessName: 'Bakery',
    pickupPin: toPoint(SARAJEVO),
  })
  const delivery = await Reservation.create({
    recipient: donor._id,
    donator: business._id,
    package: item._id,
    day: '2026-12-20',
    method: 'delivery',
    volunteer: volunteer._id,
    pickupCode: '1234',
    status: 'delivered',
  })
  const claim = url + '/claims/' + delivery.id
  expect(
    (await send(donor, 'post', url, { kind: 'fund', amount: -100 })).status,
  ).toBe(400)
  for (let i = 0; i < 2; i++)
    expect(
      (await send(donor, 'post', url, { kind: 'fund', amount: 500 })).status,
    ).toBe(201)
  expect((await send(volunteer, 'post', claim)).status).toBe(403)
  await User.updateOne({ _id: volunteer._id }, { verification: 'verified' })
  expect((await send(volunteer, 'post', claim)).status).toBe(204)
  expect((await send(volunteer, 'post', claim)).status).toBe(409)
  expect((await send(volunteer, 'get', url)).body).toMatchObject({
    credits: 100,
    available: 900,
    eligible: [],
  })
})
test('templates are private, editable by title and independent of announcements', async () => {
  const owner = await createDonator(),
    other = await createDonator()
  const path = '/api/templates'
  const body = { ...symbolicPackage(), pickupUntil: '21:00', count: 4 }
  expect((await send(await createRecipient(), 'post', path, body)).status).toBe(
    403,
  )
  expect((await send(owner, 'post', path, { ...body, count: 22 })).status).toBe(
    400,
  )
  expect((await send(owner, 'post', path, body)).status).toBe(204)
  expect(
    (await send(owner, 'post', path, { ...body, description: 'New contents' }))
      .status,
  ).toBe(204)
  const list = (await send(owner, 'get', path)).body.templates
  expect(list).toHaveLength(1)
  expect(list[0]).toMatchObject({ ...body, description: 'New contents' })
  expect(await Package.countDocuments()).toBe(0)
  expect((await send(other, 'get', path)).body).toEqual({ templates: [] })
  const target = path + '/' + list[0].id
  expect((await send(other, 'delete', target)).status).toBe(404)
  expect((await send(owner, 'delete', target)).status).toBe(204)
})

test('a recipient can collect for free and the sponsor receives a private receipt', async () => {
  const owner = await createDonator(),
    donor = await createRecipient(),
    recipient = await createRecipient()
  const item = await Package.create({
    ...symbolicPackage(),
    donator: owner._id,
    businessName: 'Bakery',
    pickupPin: toPoint(SARAJEVO),
  })
  expect(
    (
      await send(donor, 'post', url, {
        kind: 'meal',
        packageId: item.id,
        amount: 250,
      })
    ).status,
  ).toBe(201)
  const { reservation } = (
    await send(recipient, 'post', '/api/packages/' + item.id + '/reservation')
  ).body
  expect(reservation.package.price).toBe(0)
  expect(
    (
      await send(
        owner,
        'post',
        '/api/reservations/' + reservation.id + '/confirm-pickup',
        { pickupCode: reservation.pickupCode },
      )
    ).status,
  ).toBe(200)
  const history = await send(donor, 'get', url)
  expect(history.body.receipts[0].status).toBe('Collected')
  expect(history.text).not.toContain(recipient.id)
  expect(
    await Notification.countDocuments({
      user: donor._id,
      type: 'sponsoredPickup',
    }),
  ).toBe(1)
})

describe('sponsoring a package', () => {
  const COLLECTED = 'Your sponsored package was collected: Bread and pastries.'
  const UNAVAILABLE =
    'The package has changed or is no longer available. No payment was taken.'

  const createAdmin = () => createUser({ role: 'admin' })
  // A paid package of a new business, as it is announced
  async function createSymbolic(fields: object = {}) {
    const owner = await createDonator()
    const item = await Package.create({
      ...symbolicPackage(),
      donator: owner._id,
      businessName: 'Bakery',
      pickupPin: toPoint(SARAJEVO),
      ...fields,
    })
    return { owner, item }
  }
  const sponsorPackage = (user: UserDocument, item: { id: string }) =>
    send(user, 'post', url, { kind: 'meal', packageId: item.id, amount: 250 })
  const reserve = (
    user: UserDocument,
    item: { id: string },
    method = 'collect',
  ) => send(user, 'post', `/api/packages/${item.id}/reservation`, { method })
  const confirmPickup = (
    owner: UserDocument,
    reservation: { id: string; pickupCode: string },
  ) =>
    send(owner, 'post', `/api/reservations/${reservation.id}/confirm-pickup`, {
      pickupCode: reservation.pickupCode,
    })
  const receiptsOf = async (user: UserDocument) =>
    (await send(user, 'get', url)).body.receipts
  const noticesOf = (user: UserDocument) =>
    Notification.find({ user: user._id }).lean()
  const sponsorNoticeCount = () =>
    Notification.countDocuments({ type: 'sponsoredPickup' })

  // Sponsored by the sponsor, then reserved and collected by a recipient. What happens in
  // between is done before the recipient reserves.
  async function collectSponsored(
    sponsor: UserDocument,
    inBetween: () => Promise<unknown> = async () => {},
  ) {
    const { owner, item } = await createSymbolic()
    expect((await sponsorPackage(sponsor, item)).status).toBe(201)
    await inBetween()
    const { reservation } = (await reserve(await createRecipient(), item)).body
    expect((await confirmPickup(owner, reservation)).status).toBe(200)
    return item
  }

  test('the admin cannot sponsor a package', async () => {
    const { item } = await createSymbolic()
    const before = await Package.findById(item._id).lean()

    const response = await sponsorPackage(await createAdmin(), item)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'The admin cannot sponsor a package.',
    })
    expect(await Donation.countDocuments()).toBe(0)
    expect(await Package.findById(item._id).lean()).toEqual(before)
  })

  test.each([
    ['a donator', () => createDonator()],
    ['a recipient', () => createRecipient()],
    ['a volunteer', createVolunteer],
  ])(
    '%s who sponsored is told of the pickup unless the switch is off',
    async (_who, create) => {
      for (const [isOn, count] of [
        [undefined, 1],
        [true, 1],
        [false, 0],
      ] as const) {
        const sponsor = await create()
        if (isOn !== undefined) {
          const response = await send(sponsor, 'patch', '/api/users/me', {
            notificationPreferences: { sponsoredPackages: isOn },
          })
          expect(response.status).toBe(200)
        }
        const item = await collectSponsored(sponsor)

        const notices = await noticesOf(sponsor)
        expect(notices).toHaveLength(count)
        if (count) {
          expect(notices[0]).toMatchObject({
            type: 'sponsoredPickup',
            message: COLLECTED,
            package: item._id,
            read: false,
          })
        }
      }
    },
  )

  test.each([
    [
      'blocked',
      (sponsor: UserDocument) =>
        User.updateOne({ _id: sponsor._id }, { blocked: true }),
    ],
    [
      'deleted',
      (sponsor: UserDocument) => User.deleteOne({ _id: sponsor._id }),
    ],
  ])('a sponsor who is %s is told nothing', async (_what, change) => {
    const sponsor = await createRecipient()
    await collectSponsored(sponsor, () => change(sponsor))

    expect(await sponsorNoticeCount()).toBe(0)
  })

  // From a receipt made before the admin was refused
  test('a sponsor who is the admin is told nothing', async () => {
    const admin = await createAdmin()
    await collectSponsored(await createRecipient(), () =>
      Donation.updateMany({}, { donor: admin._id }),
    )

    expect(await sponsorNoticeCount()).toBe(0)
  })

  test('the pickup stays when the notification cannot be written', async () => {
    const sponsor = await createRecipient()
    vi.spyOn(Notification, 'insertMany').mockRejectedValue(new Error('No'))
    vi.spyOn(Notification, 'create').mockRejectedValue(new Error('No'))
    vi.spyOn(console, 'error').mockImplementation(() => {})

    const item = await collectSponsored(sponsor)

    expect((await Package.findById(item._id).orFail()).status).toBe('pickedUp')
    expect(await receiptsOf(sponsor)).toMatchObject([{ status: 'Collected' }])
  })

  test('the sponsor is told once when a volunteer collects the package', async () => {
    const sponsor = await createRecipient()
    const { owner, item } = await createSymbolic()
    expect((await sponsorPackage(sponsor, item)).status).toBe(201)
    const recipient = await createRecipient({
      deliveryAddress: 'Titova 20',
      deliveryPin: toPoint(SARAJEVO),
    })
    const { reservation } = (await reserve(recipient, item, 'delivery')).body
    const volunteer = await createUser({
      role: 'volunteer',
      verification: 'verified',
    })
    const deliveryPath = `/api/reservations/${reservation.id}`
    expect(
      (await send(volunteer, 'post', `${deliveryPath}/accept-delivery`)).status,
    ).toBe(200)
    expect(await noticesOf(sponsor)).toEqual([])

    expect((await confirmPickup(owner, reservation)).status).toBe(200)
    expect((await Package.findById(item._id).orFail()).status).toBe(
      'inDelivery',
    )
    expect(
      (await send(volunteer, 'post', `${deliveryPath}/delivered`)).status,
    ).toBe(200)

    expect(await noticesOf(sponsor)).toMatchObject([
      { type: 'sponsoredPickup', message: COLLECTED },
    ])
    expect(await receiptsOf(sponsor)).toMatchObject([{ status: 'Collected' }])
  })

  test.each(['business', 'admin'])(
    'a sponsored package cancelled by the %s shows the receipt as refunded',
    async (who) => {
      const sponsor = await createRecipient()
      const { owner, item } = await createSymbolic()
      expect((await sponsorPackage(sponsor, item)).status).toBe(201)
      expect(await receiptsOf(sponsor)).toMatchObject([{ status: 'Sponsored' }])

      const canceller = who === 'business' ? owner : await createAdmin()
      const response = await send(
        canceller,
        'post',
        `/api/packages/${item.id}/cancel`,
      )

      expect(response.status).toBe(200)
      expect(await receiptsOf(sponsor)).toMatchObject([
        { status: 'Refunded', amount: 250 },
      ])
    },
  )

  test('a collected sponsored package that the admin removes keeps the receipt collected', async () => {
    const sponsor = await createRecipient()
    const item = await collectSponsored(sponsor)

    const response = await send(
      await createAdmin(),
      'delete',
      `/api/admin/packages/${item.id}`,
    )

    expect(response.status).toBe(204)
    expect(await Package.exists({ _id: item._id })).toBeNull()
    expect(await receiptsOf(sponsor)).toMatchObject([{ status: 'Collected' }])
  })

  test('the admin sees every receipt and another user only their own', async () => {
    const first = await createRecipient()
    const second = await createDonator()
    const { item: firstMeal } = await createSymbolic({ title: 'First meal' })
    const { item: secondMeal } = await createSymbolic({ title: 'Second meal' })
    expect((await sponsorPackage(first, firstMeal)).status).toBe(201)
    expect((await sponsorPackage(second, secondMeal)).status).toBe(201)
    expect(
      (await send(second, 'post', url, { kind: 'fund', amount: 500 })).status,
    ).toBe(201)

    const titles = async (user: UserDocument) =>
      ((await receiptsOf(user)) as { title: string }[])
        .map(({ title }) => title)
        .sort()
    expect(await titles(await createAdmin())).toEqual([
      'First meal · Bakery',
      'Second meal · Bakery',
      'Volunteer fund',
    ])
    expect(await titles(first)).toEqual(['First meal · Bakery'])
    expect(await titles(second)).toEqual([
      'Second meal · Bakery',
      'Volunteer fund',
    ])
    expect(await titles(await createVolunteer())).toEqual([])
  })

  test.each([
    [
      'a free package',
      async () => (await createSymbolic({ priceType: 'free', price: 0 })).item,
    ],
    [
      'a reserved package',
      async () => {
        const { item } = await createSymbolic()
        expect((await reserve(await createRecipient(), item)).status).toBe(201)
        return item
      },
    ],
    [
      'a package past its deadline',
      async () => (await createSymbolic({ pickupUntil: inHours(-1) })).item,
    ],
  ])('%s cannot be sponsored', async (_what, create) => {
    const item = await create()
    const before = await Package.findById(item._id).lean()

    const response = await sponsorPackage(await createRecipient(), item)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ message: UNAVAILABLE })
    expect(await Donation.countDocuments()).toBe(0)
    expect(await Package.findById(item._id).lean()).toEqual(before)
  })
})

describe('templates', () => {
  const path = '/api/templates'
  const template = () => ({
    ...symbolicPackage(),
    pickupUntil: '21:00',
    count: 4,
  })

  test('are listed with an id and their fields only', async () => {
    const owner = await createDonator()
    expect((await send(owner, 'post', path, template())).status).toBe(204)

    const response = await send(owner, 'get', path)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      templates: [
        {
          id: expect.any(String),
          title: 'Bread and pastries',
          description: 'From today',
          category: 'bakery',
          priceType: 'symbolic',
          price: 2.5,
          count: 4,
          pickupUntil: '21:00',
        },
      ],
    })
    const [{ id }] = response.body.templates
    expect(id).toBe(String((await MealTemplate.findOne().orFail())._id))
  })

  test('a free one is saved with price 0', async () => {
    const owner = await createDonator()
    const body = { ...template(), priceType: 'free', price: 3 }
    expect((await send(owner, 'post', path, body)).status).toBe(204)

    expect((await send(owner, 'get', path)).body.templates).toMatchObject([
      { priceType: 'free', price: 0 },
    ])
  })

  test.each([
    [
      'too many packages',
      { count: 22 },
      'count',
      'Enter a number of packages from 1 to 20.',
    ],
    ['no time', { pickupUntil: 'soon' }, 'pickupUntil', 'Enter a pickup time.'],
    [
      'no price type',
      { priceType: undefined },
      'priceType',
      'Choose free or symbolic.',
    ],
  ])('with %s are refused', async (_what, change, field, message) => {
    const owner = await createDonator()

    const response = await send(owner, 'post', path, {
      ...template(),
      ...change,
    })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field, message }],
    })
    expect(await MealTemplate.countDocuments()).toBe(0)
  })

  test('an id that is not an id is not found', async () => {
    const owner = await createDonator()
    expect((await send(owner, 'post', path, template())).status).toBe(204)

    const response = await send(owner, 'delete', `${path}/not-an-id`)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: 'Template not found.' })
    expect(await MealTemplate.countDocuments()).toBe(1)
  })

  test('go with the account that is deleted', async () => {
    const password = 'Password1'
    const owner = await createDonator({
      passwordHash: await hashPassword(password),
    })
    const other = await createDonator()
    for (const user of [owner, other]) {
      expect((await send(user, 'post', path, template())).status).toBe(204)
    }

    const response = await send(owner, 'delete', '/api/users/me', { password })

    expect(response.status).toBe(204)
    expect(await MealTemplate.countDocuments({ owner: owner._id })).toBe(0)
    expect(await MealTemplate.countDocuments({ owner: other._id })).toBe(1)
  })
})

describe('contributions', () => {
  const receipt = (fields: object) => ({
    id: expect.any(String),
    date: expect.any(String),
    ...fields,
  })

  test('a sponsorship answers with its receipt', async () => {
    const donor = await createRecipient()
    const item = await Package.create({
      ...symbolicPackage(),
      donator: (await createDonator())._id,
      businessName: 'Bakery',
      pickupPin: toPoint(SARAJEVO),
    })

    const response = await send(donor, 'post', url, {
      kind: 'meal',
      packageId: item.id,
      amount: 250,
    })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      receipt: receipt({
        title: 'Bread and pastries · Bakery',
        amount: 250,
        status: 'Sponsored',
      }),
    })
    expect((await send(donor, 'get', url)).body.receipts).toEqual([
      response.body.receipt,
    ])
  })

  test('a gift to the fund answers with its receipt', async () => {
    const donor = await createRecipient()

    const response = await send(donor, 'post', url, {
      kind: 'fund',
      amount: 500,
    })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({
      receipt: receipt({
        title: 'Volunteer fund',
        amount: 500,
        status: 'Contributed',
      }),
    })
    expect((await send(donor, 'get', url)).body.receipts).toEqual([
      response.body.receipt,
    ])
  })

  test.each([
    [
      'a fund amount that is not whole KM',
      { kind: 'fund', amount: 150 },
      'amount',
      'Enter a whole amount from 1 to 1,000 KM.',
    ],
    [
      'a fund amount above 1,000 KM',
      { kind: 'fund', amount: 100100 },
      'amount',
      'Enter a whole amount from 1 to 1,000 KM.',
    ],
    [
      'a package that is not an id',
      { kind: 'meal', packageId: 'bread', amount: 250 },
      'packageId',
      'Choose a package to sponsor.',
    ],
    [
      'a meal amount above 10 KM',
      { kind: 'meal', amount: 1001 },
      'amount',
      'The amount must be the price of the package, at most 10 KM.',
    ],
    [
      'an unknown kind',
      { kind: 'gift', amount: 500 },
      'kind',
      'Choose a package to sponsor or the volunteer fund.',
    ],
  ])('%s is refused', async (_what, body, field, message) => {
    const item = await Package.create({
      ...symbolicPackage(),
      donator: (await createDonator())._id,
      businessName: 'Bakery',
      pickupPin: toPoint(SARAJEVO),
    })
    const before = await Package.findById(item._id).lean()

    const response = await send(await createRecipient(), 'post', url, {
      packageId: item.id,
      ...body,
    })

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [{ field, message }],
    })
    expect(await Donation.countDocuments()).toBe(0)
    expect(await Package.findById(item._id).lean()).toEqual(before)
  })
})

describe('claims from the fund', () => {
  async function createDelivery(volunteer: UserDocument) {
    const business = await createDonator()
    const item = await Package.create({
      ...symbolicPackage(),
      donator: business._id,
      businessName: 'Bakery',
      pickupPin: toPoint(SARAJEVO),
    })
    return Reservation.create({
      recipient: (await createRecipient())._id,
      donator: business._id,
      package: item._id,
      day: '2026-12-20',
      method: 'delivery',
      volunteer: volunteer._id,
      pickupCode: '1234',
      status: 'delivered',
    })
  }
  const createVerified = () =>
    createUser({ role: 'volunteer', verification: 'verified' })
  const claim = (volunteer: UserDocument, id: string) =>
    send(volunteer, 'post', `${url}/claims/${id}`)

  test('are refused when the fund is empty', async () => {
    const volunteer = await createVerified()
    const delivery = await createDelivery(volunteer)

    const response = await claim(volunteer, delivery.id)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This delivery has already been credited or the fund is empty.',
    })
    expect((await send(volunteer, 'get', url)).body).toMatchObject({
      available: 0,
      credits: 0,
      eligible: [delivery.id],
    })
  })

  test("are refused for someone else's delivery", async () => {
    const donor = await createRecipient()
    expect(
      (await send(donor, 'post', url, { kind: 'fund', amount: 500 })).status,
    ).toBe(201)
    const delivery = await createDelivery(await createVerified())

    const response = await claim(await createVerified(), delivery.id)

    expect(response.status).toBe(403)
    expect(response.body).toEqual({
      message: 'Choose one of your completed deliveries.',
    })
    expect(await Donation.findOne().orFail()).toMatchObject({ balance: 500 })
  })
})
