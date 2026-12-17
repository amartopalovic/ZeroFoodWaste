import { z } from 'zod'

export const RESERVATION_STATUSES = [
  'reserved',
  'preparing',
  'ready',
  'pickedUp',
  'inDelivery',
  'delivered',
  'cancelled',
  'expired',
] as const

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number]

// How the package gets to the recipient
export const RESERVATION_METHODS = ['collect', 'delivery'] as const

export type ReservationMethod = (typeof RESERVATION_METHODS)[number]

// What the recipient chooses when reserving. Nothing means that they collect it.
export const reservationSchema = z.object({
  method: z
    .enum(
      RESERVATION_METHODS,
      'Choose whether you collect the package or need delivery.',
    )
    .default('collect'),
})

export type ReservationData = z.infer<typeof reservationSchema>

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
