import { z } from 'zod'
import type { RecipientType } from './auth.ts'
import { nameSchema, newPasswordSchema, requiredName } from './fields.ts'
import {
  getNotificationPreferencesSchema,
  type NotificationPreferences,
} from './notifications.ts'
import type { Role } from './roles.ts'

function coordinate(name: string, limit: number) {
  const message = `The ${name} must be between -${limit} and ${limit}.`
  return z.number(message).min(-limit, message).max(limit, message)
}

// A point on the map
export const pinSchema = z.object(
  {
    latitude: coordinate('latitude', 90),
    longitude: coordinate('longitude', 180),
  },
  'Choose a point on the map.',
)

export type Pin = z.infer<typeof pinSchema>

const addressMessage = 'The address can have at most 200 characters.'
const addressSchema = z.string(addressMessage).trim().max(200, addressMessage)

const phoneMessage = 'A phone number must have 6 to 20 characters.'
const phoneSchema = z
  .string(phoneMessage)
  .trim()
  .regex(/^(.{6,20})?$/, phoneMessage)
  .regex(
    /^[0-9 +()-]*$/,
    'A phone number can contain only digits, spaces, + - ( ).',
  )

// Every section of the Settings page is saved on its own, so a request holds only some of
// the fields: a field that is not sent stays as it is. An empty phone number or address
// removes the saved one.
const everyoneSchema = z.object({ name: nameSchema, phone: phoneSchema })

const donatorSchema = everyoneSchema.extend({
  businessName: requiredName('business'),
  closingTime: z
    .string('Enter a time such as 21:00.')
    .regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/, 'Enter a time such as 21:00.'),
  address: addressSchema,
  pickupPin: pinSchema,
})

const recipientSchema = everyoneSchema.extend({
  deliveryAddress: addressSchema,
  deliveryPin: pinSchema,
})

const organizationSchema = recipientSchema.extend({
  organizationName: requiredName('organization'),
})

// Every field that some role can edit
export type ProfileData = Partial<
  z.infer<typeof donatorSchema> &
    z.infer<typeof organizationSchema> & {
      notificationPreferences: NotificationPreferences
    }
>

// The fields this user may edit. Anything else in a request is dropped, except a
// notification switch of another role, which is refused.
export function getProfileSchema(user: {
  role: Role
  recipientType?: RecipientType | null
}): z.ZodType<ProfileData> {
  const preferences = {
    notificationPreferences: getNotificationPreferencesSchema(user.role),
  }
  if (user.role === 'donator') {
    return donatorSchema.extend(preferences).partial()
  }
  if (user.role === 'recipient') {
    return user.recipientType === 'organization'
      ? organizationSchema.extend(preferences).partial()
      : recipientSchema.extend(preferences).partial()
  }
  return everyoneSchema.extend(preferences).partial()
}

const currentPasswordMessage = 'Enter your current password.'

export const passwordChangeSchema = z.object({
  currentPassword: z
    .string(currentPasswordMessage)
    .min(1, currentPasswordMessage),
  newPassword: newPasswordSchema,
})

export type PasswordChangeData = z.infer<typeof passwordChangeSchema>

export const accountDeletionSchema = z.object({
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
})

export type AccountDeletionData = z.infer<typeof accountDeletionSchema>
