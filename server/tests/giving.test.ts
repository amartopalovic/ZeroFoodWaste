import { Notification } from '../src/models/Notification.ts'
import request from 'supertest'
import { expect, test, beforeAll } from 'vitest'
import app from '../src/app.ts'
import { Donation } from '../src/models/Donation.ts'
import { Package } from '../src/models/Package.ts'
import { Reservation } from '../src/models/Reservation.ts'
import { User, type UserDocument } from '../src/models/User.ts'
import { LOGIN_COOKIE } from '../src/utils/loginCookie.ts'
import { createToken } from '../src/utils/token.ts'
import { toPoint } from '../src/utils/point.ts'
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
const createRecipient = () =>
  createUser({ role: 'recipient', recipientType: 'citizen' })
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
  const list = (await send(owner, 'get', path)).body
  expect(list).toHaveLength(1)
  expect(list[0]).toMatchObject({ ...body, description: 'New contents' })
  expect(await Package.countDocuments()).toBe(0)
  expect((await send(other, 'get', path)).body).toEqual([])
  const target = path + '/' + list[0]._id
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
