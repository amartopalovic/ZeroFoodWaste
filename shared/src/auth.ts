import { z } from 'zod'

export const RECIPIENT_TYPES = ['citizen', 'organization'] as const

export type RecipientType = (typeof RECIPIENT_TYPES)[number]

const emailMessage = 'Enter a valid email address.'
const emailSchema = z
  .string(emailMessage)
  .trim()
  .toLowerCase()
  .pipe(z.email(emailMessage))

function requiredName(what: string) {
  const message = `Enter the name of your ${what}.`
  return z
    .string(message)
    .trim()
    .min(1, message)
    .max(120, `The name of your ${what} can have at most 120 characters.`)
}

// bcrypt reads at most 72 bytes of a password. Letters such as č take more than one byte.
const MAX_PASSWORD_BYTES = 72

function countBytes(text: string) {
  let bytes = 0
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

// What every new account gives, whatever its role.
const accountSchema = z.object({
  name: z
    .string('Enter your name.')
    .trim()
    .min(2, 'Your name must have at least 2 characters.')
    .max(80, 'Your name can have at most 80 characters.'),
  email: emailSchema,
  password: z
    .string('Enter a password.')
    .min(8, 'The password must have at least 8 characters.')
    .refine(
      (password) => countBytes(password) <= MAX_PASSWORD_BYTES,
      'The password can have at most 72 characters. Letters such as č count as two.',
    )
    .regex(/[0-9]/, 'The password must contain at least one number.')
    .regex(/\p{Lu}/u, 'The password must contain at least one capital letter.'),
})

const donatorSchema = accountSchema.extend({
  role: z.literal('donator'),
  businessName: requiredName('business'),
})

const volunteerSchema = accountSchema.extend({
  role: z.literal('volunteer'),
})

const citizenSchema = accountSchema.extend({
  role: z.literal('recipient'),
  recipientType: z.literal('citizen'),
})

const organizationSchema = accountSchema.extend({
  role: z.literal('recipient'),
  recipientType: z.literal('organization'),
  organizationName: requiredName('organization'),
})

// Each role has its own rules, and fields that do not belong to the role are dropped.
// There is no admin here, so nobody can sign up as one.
export const signupSchema = z.discriminatedUnion(
  'role',
  [
    donatorSchema,
    volunteerSchema,
    z.discriminatedUnion(
      'recipientType',
      [citizenSchema, organizationSchema],
      'Choose citizen or organization.',
    ),
  ],
  'Choose a role: donator, recipient or volunteer.',
)

export type SignupData = z.infer<typeof signupSchema>

// The password rules are not repeated here: login only checks that one was entered.
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
})

export type LoginData = z.infer<typeof loginSchema>
