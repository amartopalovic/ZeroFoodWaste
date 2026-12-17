import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

// Nothing here reaches the network: this stands in for the whole library.
const { library, sendMail } = vi.hoisted(() => {
  const sendMail = vi.fn()
  return {
    sendMail,
    library: {
      createTransport: vi.fn(() => ({ sendMail })),
      createTestAccount: vi.fn(),
      getTestMessageUrl: vi.fn(),
    },
  }
})
vi.mock('nodemailer', () => ({ default: library }))

const MAIL = {
  SMTP_HOST: 'smtp.example.com',
  SMTP_PORT: '587',
  SMTP_USER: 'mail-user',
  SMTP_PASSWORD: 'mail-password',
  MAIL_FROM: 'noreply@example.com',
}
const email = { to: 'test@example.com', subject: 'Subject', text: 'Text' }

// Reads the settings again, as a server that starts with these variables does.
async function load(variables: Record<string, string>) {
  for (const [name, value] of Object.entries(variables)) vi.stubEnv(name, value)
  vi.resetModules()
  const { config } = await import('../src/config/config.ts')
  const { sendEmail } = await import('../src/services/mailService.ts')
  return { config, sendEmail }
}

let log: ReturnType<typeof vi.spyOn>
beforeEach(() => {
  vi.clearAllMocks()
  log = vi.spyOn(console, 'log').mockImplementation(() => {})
  sendMail.mockResolvedValue({ response: '250 OK' })
  library.createTestAccount.mockResolvedValue({
    user: 'inbox@test.example',
    pass: 'inbox-password',
    smtp: { host: 'smtp.test.example', port: 587, secure: false },
  })
  library.getTestMessageUrl.mockReturnValue('https://test.example/message/1')
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('sending an email', () => {
  test.each(['development', 'production'])(
    'goes through the mail settings in %s',
    async (NODE_ENV) => {
      const { sendEmail } = await load({ NODE_ENV, ...MAIL })
      await sendEmail(email)

      expect(library.createTransport).toHaveBeenCalledExactlyOnceWith({
        host: 'smtp.example.com',
        port: 587,
        auth: { user: 'mail-user', pass: 'mail-password' },
      })
      expect(sendMail).toHaveBeenCalledExactlyOnceWith({
        from: { name: 'Zero Food Waste', address: 'noreply@example.com' },
        ...email,
      })
      expect(library.createTestAccount).not.toHaveBeenCalled()
      expect(log).not.toHaveBeenCalled()
    },
  )

  test('goes to one test inbox without them, and prints a link to each', async () => {
    const { sendEmail } = await load({ NODE_ENV: 'development' })
    expect(library.createTestAccount).not.toHaveBeenCalled()
    await Promise.all([sendEmail(email), sendEmail(email)])
    await sendEmail(email)

    expect(library.createTestAccount).toHaveBeenCalledOnce()
    expect(library.createTransport).toHaveBeenCalledWith({
      host: 'smtp.test.example',
      port: 587,
      auth: { user: 'inbox@test.example', pass: 'inbox-password' },
    })
    expect(sendMail).toHaveBeenCalledTimes(3)
    expect(log.mock.calls).toEqual(
      Array(3).fill([
        'Email to the test inbox: https://test.example/message/1',
      ]),
    )
  })

  test('tries again to create the test inbox after a failure', async () => {
    const { sendEmail } = await load({ NODE_ENV: 'development' })
    library.createTestAccount.mockRejectedValueOnce(new Error('No connection'))

    await expect(sendEmail(email)).rejects.toThrow('No connection')
    await sendEmail(email)
    expect(sendMail).toHaveBeenCalledOnce()
  })

  test('never uses a test inbox in production', async () => {
    const { sendEmail } = await load({ NODE_ENV: 'production' })

    await expect(sendEmail(email)).rejects.toThrow(
      'The mail settings are not set.',
    )
    expect(library.createTestAccount).not.toHaveBeenCalled()
    expect(sendMail).not.toHaveBeenCalled()
  })

  test.each([
    ['without the mail settings', {}],
    ['with them', MAIL],
  ])('does nothing in the tests, %s', async (_description, variables) => {
    const { config, sendEmail } = await load(variables)
    await sendEmail(email)

    expect(config.nodeEnv).toBe('test')
    expect(library.createTransport).not.toHaveBeenCalled()
    expect(library.createTestAccount).not.toHaveBeenCalled()
  })
})

describe('the settings', () => {
  // What the server prints when it refuses to start
  async function getRefusal(variables: Record<string, string>) {
    const exit = vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('The server stopped')
    })
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(load(variables)).rejects.toThrow('The server stopped')
    expect(exit).toHaveBeenCalledWith(1)
    return error.mock.calls.slice(1).map(([line]) => line)
  }

  const missing = (name: string) =>
    `- ${name}: is missing. Set all five mail settings or none of them`

  test.each(Object.keys(MAIL))(
    'stop the start when only %s is missing',
    async (name) => {
      expect(await getRefusal({ ...MAIL, [name]: '' })).toEqual([missing(name)])
    },
  )

  test('name everything that is missing, and no value', async () => {
    const lines = await getRefusal({ SMTP_PASSWORD: 'mail-password' })

    expect(lines).toEqual(
      ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'MAIL_FROM'].map(missing),
    )
    expect(lines.join()).not.toContain('mail-password')
  })

  test.each([
    ['SMTP_PORT', 'mail', 'must be a whole number between 1 and 65535'],
    ['MAIL_FROM', 'no-address', 'must be an email address'],
    [
      'WEBSITE_URL',
      'website.test',
      'must be an address that starts with http:// or https://',
    ],
  ])('refuse a wrong %s', async (name, value, message) => {
    expect(await getRefusal({ ...MAIL, [name]: value })).toEqual([
      `- ${name}: ${message}`,
    ])
  })

  test.each([
    ['', 'http://localhost:5173'],
    ['https://example.com', 'https://example.com'],
    ['https://example.com/', 'https://example.com'],
  ])('read the website address %j', async (value, expected) => {
    const { config } = await load({ WEBSITE_URL: value })

    expect(config.websiteUrl).toBe(expected)
    expect(config.mail).toBeUndefined()
  })
})
