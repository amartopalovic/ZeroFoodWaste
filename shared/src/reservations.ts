import { z } from 'zod'

export const RESERVATION_STATUSES = [
  'reserved',
  'preparing',
  'ready',
  'pickedUp',
  'cancelled',
] as const

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number]

// What the donator can set on a reserved package
export const packageStatusSchema = z.object({
  status: z.enum(
    ['preparing', 'ready'],
    'Choose Preparing or Ready for pickup.',
  ),
})

export type PackageStatusData = z.infer<typeof packageStatusSchema>

const codeMessage = 'Enter the 4 digits of the pickup code.'

// What the donator enters when the recipient tells the code at the counter. It is text, so
// that a code such as 0042 keeps its zeros.
export const pickupCodeSchema = z.object({
  pickupCode: z
    .string(codeMessage)
    .trim()
    .regex(/^[0-9]{4}$/, codeMessage),
})

export type PickupCodeData = z.infer<typeof pickupCodeSchema>
