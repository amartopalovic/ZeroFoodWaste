import { loginSchema, signupSchema } from '@zfw/shared'
import { describe, expect, test } from 'vitest'

const account = {
  name: 'Test User',
  email: 'test@example.com',
  password: 'Password1',
}
const donator = { ...account, role: 'donator', businessName: 'Test Bakery' }
const volunteer = { ...account, role: 'volunteer' }
const citizen = { ...account, role: 'recipient', recipientType: 'citizen' }
const organization = {
  ...account,
  role: 'recipient',
  recipientType: 'organization',
  organizationName: 'Test Charity',
}

// The problems of one field, as the messages a person would read.
function messagesFor(
  schema: typeof signupSchema | typeof loginSchema,
  data: unknown,
  field: string,
) {
  const issues = schema.safeParse(data).error?.issues ?? []
  return issues
    .filter((issue) => issue.path.join('.') === field)
    .map((issue) => issue.message)
}

describe('signup rules accept', () => {
  test.each([
    ['a donator with a business name', donator],
    ['a volunteer', volunteer],
    ['a recipient who is a citizen', citizen],
    ['a recipient that is an organization with a name', organization],
  ])('%s', (_description, data) => {
    expect(signupSchema.parse(data)).toEqual(data)
  })

  test.each([
    ['a name of 2 characters', volunteer, { name: 'Al' }],
    ['a name of 80 characters', volunteer, { name: 'a'.repeat(80) }],
    ['a password of 8 characters', volunteer, { password: 'Passwor1' }],
    ['a password of 72 bytes', volunteer, { password: `P1${'a'.repeat(70)}` }],
    [
      'a password of 72 bytes with letters of 2 bytes',
      volunteer,
      { password: `P1${'č'.repeat(35)}` },
    ],
    [
      'a password whose only capital letter is Š',
      volunteer,
      { password: 'Šifra123' },
    ],
    [
      'a business name of 120 characters',
      donator,
      { businessName: 'a'.repeat(120) },
    ],
    [
      'an organization name of 120 characters',
      organization,
      { organizationName: 'a'.repeat(120) },
    ],
  ])('%s', (_description, validData, change) => {
    expect(signupSchema.safeParse({ ...validData, ...change }).success).toBe(
      true,
    )
  })
})

describe('signup rules reject', () => {
  const role = 'Choose a role: donator, recipient or volunteer.'
  const recipientType = 'Choose citizen or organization.'
  const passwordTooLong =
    'The password can have at most 72 characters. Letters such as č count as two.'
  const businessName = 'Enter the name of your business.'
  const organizationName = 'Enter the name of your organization.'

  test.each([
    ['a missing name', volunteer, 'name', undefined, 'Enter your name.'],
    [
      'a name shorter than 2 characters',
      volunteer,
      'name',
      'A',
      'Your name must have at least 2 characters.',
    ],
    [
      'a name of only spaces',
      volunteer,
      'name',
      '    ',
      'Your name must have at least 2 characters.',
    ],
    [
      'a name longer than 80 characters',
      volunteer,
      'name',
      'a'.repeat(81),
      'Your name can have at most 80 characters.',
    ],
    [
      'a missing email',
      volunteer,
      'email',
      undefined,
      'Enter a valid email address.',
    ],
    [
      'an invalid email',
      volunteer,
      'email',
      'not-an-email',
      'Enter a valid email address.',
    ],
    [
      'a missing password',
      volunteer,
      'password',
      undefined,
      'Enter a password.',
    ],
    [
      'a password shorter than 8 characters',
      volunteer,
      'password',
      'Passwo1',
      'The password must have at least 8 characters.',
    ],
    [
      'a password longer than 72 bytes',
      volunteer,
      'password',
      `P1${'a'.repeat(71)}`,
      passwordTooLong,
    ],
    [
      'a password longer than 72 bytes that has only 38 characters',
      volunteer,
      'password',
      `P1${'č'.repeat(36)}`,
      passwordTooLong,
    ],
    [
      'a password without a number',
      volunteer,
      'password',
      'Passwords',
      'The password must contain at least one number.',
    ],
    [
      'a password without a capital letter',
      volunteer,
      'password',
      'password1',
      'The password must contain at least one capital letter.',
    ],
    ['a missing role', volunteer, 'role', undefined, role],
    ['an unknown role', volunteer, 'role', 'guest', role],
    ['the role admin', volunteer, 'role', 'admin', role],
    [
      'a donator without a business name',
      donator,
      'businessName',
      undefined,
      businessName,
    ],
    [
      'a donator with an empty business name',
      donator,
      'businessName',
      ' ',
      businessName,
    ],
    [
      'a business name longer than 120 characters',
      donator,
      'businessName',
      'a'.repeat(121),
      'The name of your business can have at most 120 characters.',
    ],
    [
      'a recipient without a recipient type',
      citizen,
      'recipientType',
      undefined,
      recipientType,
    ],
    [
      'a recipient with an unknown recipient type',
      citizen,
      'recipientType',
      'company',
      recipientType,
    ],
    [
      'an organization without a name',
      organization,
      'organizationName',
      undefined,
      organizationName,
    ],
    [
      'an organization with an empty name',
      organization,
      'organizationName',
      ' ',
      organizationName,
    ],
    [
      'an organization name longer than 120 characters',
      organization,
      'organizationName',
      'a'.repeat(121),
      'The name of your organization can have at most 120 characters.',
    ],
  ])('%s', (_description, validData, field, value, message) => {
    const data = { ...validData, [field]: value }

    expect(messagesFor(signupSchema, data, field)).toEqual([message])
  })
})

describe('signup rules clean the data', () => {
  test('the email becomes lower case, without spaces around it', () => {
    const data = { ...volunteer, email: ' Test@Example.COM ' }

    expect(signupSchema.parse(data).email).toBe('test@example.com')
  })

  test('fields of another role and unknown fields are dropped', () => {
    const data = { ...volunteer, businessName: 'Test Bakery', blocked: false }

    expect(signupSchema.parse(data)).toEqual(volunteer)
  })
})

describe('login rules', () => {
  const login = { email: 'test@example.com', password: 'anything' }

  test('accept an email and any password, with the email in lower case', () => {
    const data = { ...login, email: 'Test@Example.com' }

    expect(loginSchema.parse(data)).toEqual(login)
  })

  test.each([
    ['a missing email', 'email', undefined, 'Enter a valid email address.'],
    ['an invalid email', 'email', 'test@', 'Enter a valid email address.'],
    ['a missing password', 'password', undefined, 'Enter your password.'],
    ['an empty password', 'password', '', 'Enter your password.'],
  ])('reject %s', (_description, field, value, message) => {
    const data = { ...login, [field]: value }

    expect(messagesFor(loginSchema, data, field)).toEqual([message])
  })
})
