import { z } from 'zod'
import { nameSchema, newPasswordSchema, requiredName } from './fields.ts'

export const RECIPIENT_TYPES = ['citizen', 'organization'] as const

export type RecipientType = (typeof RECIPIENT_TYPES)[number]

const emailMessage = 'Enter a valid email address.'
const emailSchema = z
  .string(emailMessage)
  .trim()
  .toLowerCase()
  .pipe(z.email(emailMessage))

// What every new account gives, whatever its role.
const accountSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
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

export const forgotPasswordSchema = z.object({ email: emailSchema })

export type ForgotPasswordData = z.infer<typeof forgotPasswordSchema>

// The server decides whether the token from the link is still valid.
export const resetPasswordSchema = z.object({
  token: z.string('The link is not complete.'),
  password: newPasswordSchema,
})

export type ResetPasswordData = z.infer<typeof resetPasswordSchema>
