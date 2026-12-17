import { createHash } from 'node:crypto'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import app from '../src/app.ts'
import { User } from '../src/models/User.ts'
import { sendEmail } from '../src/services/mailService.ts'
import { cookieFrom, withoutHash } from './helpers/answers.ts'

// The real functions still run. This only lets the tests look at the emails.
vi.mock('../src/services/mailService.ts', { spy: true })

const HOUR = 60 * 60 * 1000
const OLD_PASSWORD = 'Password1'
const NEW_PASSWORD = 'NewPassword2'
const account = { name: 'Amar T.', email: 'test@example.com' }

const ASKED = {
  message:
    'If an account with this email exists, we sent a link to reset the password.',
}
const CHANGED = {
  message: 'Your password is changed. Log in with the new one.',
}
const INVALID_LINK = {
  message: 'This link is no longer valid. Ask for a new one.',
}

async function post(path: string, body?: object, cookie = '') {
  return withoutHash(
    await request(app)
      .post(`/api/auth/${path}`)
      .set('Cookie', cookie)
      .send(body),
  )
}

const signUp = (fields: object = {}) =>
  post('signup', {
    ...account,
    password: OLD_PASSWORD,
    role: 'volunteer',
    ...fields,
  })
const ask = (email = account.email) => post('forgot-password', { email })
const reset = (token: unknown, password: unknown = NEW_PASSWORD) =>
  post('reset-password', { token, password })
const logIn = async (password: string, email = account.email) =>
  (await post('login', { email, password })).status

const emails = () => vi.mocked(sendEmail).mock.calls.map(([email]) => email)

// The token from the link in the newest email
const getToken = () =>
  /\/reset-password\/(\S+)/.exec(emails().at(-1)?.text ?? '')?.[1] ?? ''

const askForToken = async () => {
  await ask()
  return getToken()
}

const stored = (email = account.email) =>
  User.findOne({ email })
    .select('+passwordHash +resetTokenHash +resetTokenExpiresAt')
    .orFail()

beforeEach(async () => {
  vi.mocked(sendEmail).mockClear()
  await User.init()
  await signUp()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const setTime = (ms: number) =>
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(ms) })

describe('asking for a link', () => {
  test('sends one email with the link', async () => {
    const response = await ask()

    expect(response.status).toBe(200)
    expect(response.body).toEqual(ASKED)
    expect(emails()).toEqual([
      {
        to: account.email,
        subject: 'Reset your Zero Food Waste password',
        text: [
          'Hello Amar T.,',
          'Use this link to set a new password for your Zero Food Waste account:',
          `http://website.test/reset-password/${getToken()}`,
          'The link works for one hour. If you did not ask for it, you can ignore this email.',
        ].join('\n\n'),
      },
    ])
    expect(getToken()).toMatch(/^[\w-]{43}$/)
  })

  test('stores only the hash of the token, for one hour', async () => {
    const now = Date.now()
    setTime(now)
    const token = await askForToken()

    const user = await stored()
    expect(user.resetTokenHash).toBe(
      createHash('sha256').update(token).digest('hex'),
    )
    expect(user.resetTokenExpiresAt).toEqual(new Date(now + HOUR))
    expect(JSON.stringify(await User.find().lean())).not.toContain(token)
  })

  test('gives an unknown email the same answer, without an email', async () => {
    const known = await ask()
    vi.mocked(sendEmail).mockClear()
    const before = await User.find().select('+resetTokenHash').lean()
    const unknown = await ask('nobody@example.com')

    expect([unknown.status, unknown.text]).toEqual([known.status, known.text])
    expect(emails()).toEqual([])
    expect(await User.find().select('+resetTokenHash').lean()).toEqual(before)
  })

  test('finds the account in any letter case', async () => {
    await ask(' TEST@Example.com ')

    expect(emails()).toHaveLength(1)
  })

  test.each([[undefined], [''], ['no-email'], [{ $ne: null }]])(
    'refuses %j as an email',
    async (email) => {
      const response = await post('forgot-password', { email })

      expect(response.status).toBe(400)
      expect(response.body.errors).toEqual([
        { field: 'email', message: 'Enter a valid email address.' },
      ])
      expect(emails()).toEqual([])
    },
  )

  test('does not change the password or log the user in', async () => {
    const response = await ask()

    expect(cookieFrom(response)).toBe('')
    expect(await logIn(OLD_PASSWORD)).toBe(200)
  })

  test('logs a failed send and answers the same', async () => {
    const failure = new Error('No connection')
    vi.mocked(sendEmail).mockRejectedValueOnce(failure)
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await ask()

    expect(response.status).toBe(200)
    expect(response.body).toEqual(ASKED)
    await vi.waitFor(() =>
      expect(log).toHaveBeenCalledWith(expect.any(String), failure),
    )
    expect(JSON.stringify(log.mock.calls)).not.toContain(getToken())
  })

  test('does not wait for the email, which would reveal the account', async () => {
    vi.mocked(sendEmail).mockReturnValueOnce(new Promise(() => {}))

    expect((await ask()).body).toEqual(ASKED)
  })
})

describe('the limit for links', () => {
  test('refuses the sixth request, for known and unknown emails together', async () => {
    for (const email of [account.email, 'a@example.com', 'b@example.com']) {
      expect((await ask(email)).status).toBe(200)
    }
    expect((await post('forgot-password', {})).status).toBe(400)
    expect((await ask()).status).toBe(200)
    vi.mocked(sendEmail).mockClear()
    const response = await ask()

    expect(response.status).toBe(429)
    expect(response.body).toEqual({
      message: 'Too many requests for a link. Try again in 15 minutes.',
    })
    expect(emails()).toEqual([])
  })

  test('is not shared with the login', async () => {
    for (let count = 0; count < 6; count++) await ask()

    expect(await logIn(OLD_PASSWORD)).toBe(200)
  })
})

describe('setting the new password', () => {
  test('works with the link, and only the new password logs in after it', async () => {
    const response = await reset(await askForToken())

    expect(response.status).toBe(200)
    expect(response.body).toEqual(CHANGED)
    expect(cookieFrom(response)).toBe('')
    expect(await logIn(NEW_PASSWORD)).toBe(200)
    expect(await logIn(OLD_PASSWORD)).toBe(401)

    const user = (await stored()).toObject()
    expect(user).not.toHaveProperty('resetTokenHash')
    expect(user).not.toHaveProperty('resetTokenExpiresAt')
  })

  test('changes only the account of the link', async () => {
    await signUp({ email: 'other@example.com' })
    await ask('other@example.com')
    await reset(await askForToken())

    expect(await logIn(OLD_PASSWORD, 'other@example.com')).toBe(200)
    expect((await stored('other@example.com')).resetTokenHash).toBeDefined()
  })

  test.each([
    ['Short1', 'The password must have at least 8 characters.'],
    ['Password', 'The password must contain at least one number.'],
    ['password1', 'The password must contain at least one capital letter.'],
    [
      `P1${'a'.repeat(71)}`,
      'The password can have at most 72 characters. Letters such as č count as two.',
    ],
    [undefined, 'Enter a password.'],
  ])('refuses %j, and the link still works', async (password, message) => {
    const token = await askForToken()
    const response = await post('reset-password', { token, password })

    expect(response.status).toBe(400)
    expect(response.body.errors).toEqual([{ field: 'password', message }])
    expect(await logIn(OLD_PASSWORD)).toBe(200)
    expect((await reset(token)).status).toBe(200)
  })

  test('works once', async () => {
    const token = await askForToken()
    await reset(token)
    const response = await reset(token, 'ThirdPassword3')

    expect(response.status).toBe(400)
    expect(response.body).toEqual(INVALID_LINK)
    expect(await logIn(NEW_PASSWORD)).toBe(200)
  })

  test('works once, also for two requests at the same moment', async () => {
    const token = await askForToken()
    const passwords = ['FirstPassword1', 'SecondPassword2']
    const responses = await Promise.all(
      passwords.map((password) => reset(token, password)),
    )

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 400])
    for (const [index, { status }] of responses.entries()) {
      expect(await logIn(passwords[index] ?? '')).toBe(
        status === 200 ? 200 : 401,
      )
    }
  })

  test('works until one hour has passed, and not after', async () => {
    const now = Date.now()
    setTime(now)
    const token = await askForToken()

    setTime(now + HOUR)
    const late = await reset(token)
    expect(late.status).toBe(400)
    expect(late.body).toEqual(INVALID_LINK)
    expect(await logIn(OLD_PASSWORD)).toBe(200)

    setTime(now + HOUR - 1000)
    expect((await reset(token)).status).toBe(200)
  })

  test('works only with the newest link', async () => {
    const first = await askForToken()
    const second = await askForToken()
    const response = await reset(first)

    expect(response.status).toBe(400)
    expect(response.body).toEqual(INVALID_LINK)
    expect((await reset(second)).status).toBe(200)
  })

  test('refuses an unknown token, also the stored hash itself', async () => {
    await ask()
    for (const token of ['', 'unknown', (await stored()).resetTokenHash]) {
      const response = await reset(token)
      expect(response.status).toBe(400)
      expect(response.body).toEqual(INVALID_LINK)
    }
    expect(await logIn(OLD_PASSWORD)).toBe(200)
  })

  test.each([[undefined], [null], [{ $ne: null }]])(
    'refuses %j as a token',
    async (token) => {
      await ask()
      const response = await reset(token)

      expect(response.status).toBe(400)
      expect(response.body.errors[0].field).toBe('token')
      expect(await logIn(OLD_PASSWORD)).toBe(200)
    },
  )

  test('leaves a device that is logged in logged in', async () => {
    const cookie = cookieFrom(
      await post('login', { email: account.email, password: OLD_PASSWORD }),
    )
    await reset(await askForToken())

    const me = await request(app).get('/api/auth/me').set('Cookie', cookie)
    expect(me.status).toBe(200)
  })

  test('does not unblock a blocked account', async () => {
    await User.updateOne({ email: account.email }, { blocked: true })
    await reset(await askForToken())

    expect(await logIn(NEW_PASSWORD)).toBe(403)
  })
})

describe('the hash and the expiry of the link', () => {
  test('are not loaded by default, and never in the JSON form', async () => {
    await ask()
    const byDefault = await User.findOne().orFail()
    expect(byDefault.resetTokenHash).toBeUndefined()
    expect(byDefault.resetTokenExpiresAt).toBeUndefined()

    const loaded = await stored()
    expect(loaded.resetTokenHash).toBeDefined()
    expect(JSON.stringify(loaded)).not.toContain('resetToken')
  })

  test('are in no answer about the user', async () => {
    await ask()
    const login = await post('login', {
      email: account.email,
      password: OLD_PASSWORD,
    })
    const cookie = cookieFrom(login)
    // withoutHash checks each of these answers.
    withoutHash(await request(app).get('/api/auth/me').set('Cookie', cookie))
    const changed = await request(app)
      .patch('/api/users/me')
      .set('Cookie', cookie)
      .send({ name: 'New Name' })
    expect(withoutHash(changed).status).toBe(200)
  })
})
