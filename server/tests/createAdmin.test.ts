import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { describe, expect, test } from 'vitest'
import { config } from '../src/config/config.ts'
import { User } from '../src/models/User.ts'
import { checkAdminDetails, createAdmin } from '../src/services/adminService.ts'

const details = {
  name: 'Test Admin',
  email: 'admin@example.com',
  password: 'Password1',
}

describe('creating the admin', () => {
  test('creates a user with the role admin and a hashed password', async () => {
    const { created } = await createAdmin(details)

    expect(created).toBe(true)
    const user = await User.findOne().select('+passwordHash').lean()
    expect(user).toMatchObject({
      name: details.name,
      email: details.email,
      role: 'admin',
      blocked: false,
    })
    expect(JSON.stringify(user)).not.toContain(details.password)
    expect(
      await bcrypt.compare(details.password, user?.passwordHash ?? ''),
    ).toBe(true)
  })

  test('creates no duplicate and changes nothing on a second run', async () => {
    await createAdmin(details)
    const before = await User.find().select('+passwordHash').lean()
    const { created } = await createAdmin({
      ...details,
      name: 'Another Name',
      password: 'Password2',
    })

    expect(created).toBe(false)
    expect(await User.find().select('+passwordHash').lean()).toEqual(before)
  })

  test('does not turn an existing user into an admin', async () => {
    await User.create({
      name: 'Test User',
      email: details.email,
      passwordHash: 'not-a-real-hash',
      role: 'volunteer',
    })
    const { user, created } = await createAdmin(details)

    expect(created).toBe(false)
    expect(user.role).toBe('volunteer')
    expect(await User.countDocuments({ role: 'admin' })).toBe(0)
  })
})

describe('checking the admin details', () => {
  test('accepts valid details, with the email in lower case', () => {
    expect(
      checkAdminDetails({ ...details, email: 'Admin@Example.com' }),
    ).toEqual(details)
  })

  test.each([
    ['a missing name', { name: undefined }, 'ADMIN_NAME: is missing'],
    ['a missing email', { email: undefined }, 'ADMIN_EMAIL: is missing'],
    [
      'a missing password',
      { password: undefined },
      'ADMIN_PASSWORD: is missing',
    ],
    ['an empty password', { password: '' }, 'ADMIN_PASSWORD: is missing'],
    ['a name that is too short', { name: 'A' }, 'ADMIN_NAME: Your name must'],
    ['an invalid email', { email: 'admin' }, 'ADMIN_EMAIL: Enter a valid'],
    [
      'a weak password',
      { password: 'weakpassword' },
      'ADMIN_PASSWORD: The password must contain at least one number.',
    ],
  ])('refuses %s', (_description, change, message) => {
    expect(() => checkAdminDetails({ ...details, ...change })).toThrow(message)
  })
})

describe('the create-admin script', () => {
  // Runs the real script as its own program. Variables that are set here win over
  // server/.env, so it always uses the in-memory database.
  function runScript(password: string) {
    const env = {
      ...process.env,
      MONGODB_URI: config.mongodbUri,
      ADMIN_NAME: details.name,
      ADMIN_EMAIL: details.email,
      ADMIN_PASSWORD: password,
    }
    return new Promise<{ exitCode: unknown; output: string }>((resolve) => {
      execFile(
        process.execPath,
        ['--import', 'tsx', 'src/createAdmin.ts'],
        {
          cwd: fileURLToPath(new URL('..', import.meta.url)),
          env,
          timeout: 20_000,
        },
        (error, stdout, stderr) => {
          // The code is null when the script did not finish by itself.
          resolve({ exitCode: error ? error.code : 0, output: stdout + stderr })
        },
      )
    })
  }

  test('creates the admin, then changes nothing, and finishes by itself', async () => {
    expect(await runScript(details.password)).toEqual({
      exitCode: 0,
      output: 'Admin created: admin@example.com\n',
    })
    expect(await runScript(details.password)).toEqual({
      exitCode: 0,
      output:
        'Nothing was changed: admin@example.com already has an account with the role admin.\n',
    })
    expect(await User.countDocuments()).toBe(1)
  }, 45_000)

  test('stops without showing the password when it is weak', async () => {
    const { exitCode, output } = await runScript('weakpassword')

    expect(exitCode).toBe(1)
    expect(output).toContain('ADMIN_PASSWORD: ')
    expect(output).not.toContain('weakpassword')
    expect(await User.countDocuments()).toBe(0)
  }, 25_000)
})
