import { beforeAll, describe, expect, test } from 'vitest'
import { User } from '../src/models/User.ts'

const userData = {
  name: 'Test User',
  email: 'test@example.com',
  passwordHash: 'not-a-real-hash',
  role: 'volunteer',
} as const

describe('the User model', () => {
  // The unique email is enforced by a database index, so the index must exist first.
  beforeAll(async () => {
    await User.init()
  })

  test('stores the email in lower case', async () => {
    const user = await User.create({ ...userData, email: 'Test@Example.COM' })

    expect(user.email).toBe('test@example.com')
  })

  test('refuses the same email in different letter case', async () => {
    await User.create(userData)

    // 11000 is the code MongoDB uses for a duplicate value.
    await expect(
      User.create({ ...userData, email: 'TEST@example.com' }),
    ).rejects.toMatchObject({ code: 11000 })
    expect(await User.countDocuments()).toBe(1)
  })

  test('is not blocked by default and records its creation and update times', async () => {
    const user = await User.create(userData)

    expect(user.blocked).toBe(false)
    expect(user.createdAt).toBeInstanceOf(Date)
    expect(user.updatedAt).toBeInstanceOf(Date)
  })

  test('does not load the password hash by default', async () => {
    await User.create(userData)

    const user = await User.findOne({ email: userData.email })
    expect(user?.name).toBe(userData.name)
    expect(user?.passwordHash).toBeUndefined()
  })

  test('has no password hash in its JSON form, even when it was loaded', async () => {
    const created = await User.create(userData)
    const loaded = await User.findOne().select('+passwordHash')

    expect(loaded?.passwordHash).toBe(userData.passwordHash)
    for (const user of [created, loaded]) {
      const json = JSON.stringify(user)
      expect(json).toContain(userData.email)
      expect(json).not.toContain('passwordHash')
      expect(json).not.toContain(userData.passwordHash)
    }
  })
})
