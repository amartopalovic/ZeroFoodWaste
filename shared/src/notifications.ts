import { z } from 'zod'
import type { Role } from './roles.ts'

// What a notification is about. The same event has the same type for everyone it is told to.
export const NOTIFICATION_TYPES = [
  'packageReserved',
  'reservationCancelled',
  'packagePreparing',
  'packageReady',
  'packageCancelled',
  'packageExpired',
  'deliveryRequested',
  'deliveryAccepted',
  'deliveryGivenUp',
  'deliveryCancelled',
  'collectYourself',
  'packageOnItsWay',
  'packageDelivered',
  'sponsoredPickup',
] as const

export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

// The switches of each role. Every notification belongs to one of them. The last one, for
// the sponsor of a package, is the same for every role except the admin.
export const NOTIFICATION_SWITCHES = {
  admin: [],
  donator: ['packageReservations', 'packageDeliveries', 'sponsoredPackages'],
  recipient: ['reservationUpdates', 'deliveryUpdates', 'sponsoredPackages'],
  volunteer: ['deliveryRequests', 'acceptedDeliveries', 'sponsoredPackages'],
} as const satisfies Record<Role, readonly string[]>

export type NotificationSwitch = (typeof NOTIFICATION_SWITCHES)[Role][number]

// A switch that is missing is on.
export type NotificationPreferences = Partial<
  Record<NotificationSwitch, boolean>
>

// The switches a user of this role may set. Any other one is refused, and one that is not
// sent stays as it is.
export function getNotificationPreferencesSchema(
  role: Role,
): z.ZodType<NotificationPreferences> {
  const message = 'Choose on or off for each notification.'
  const isOn = z.boolean(message).optional()
  return z.strictObject(
    Object.fromEntries(NOTIFICATION_SWITCHES[role].map((name) => [name, isOn])),
    {
      error: ({ code }) =>
        code === 'unrecognized_keys'
          ? 'Your role does not have these notifications.'
          : message,
    },
  )
}
