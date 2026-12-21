import { NOTIFICATION_SWITCHES } from '@zfw/shared'
import type { UserDocument } from '../models/User.ts'
import { toPin } from './point.ts'

// The one shape in which a user is sent to the client. Fields that are not set are left out.
export function toUserAnswer(user: UserDocument) {
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    role: user.role,
    verification:
      user.role === 'volunteer'
        ? (user.verification ?? 'unverified')
        : undefined,
    phone: user.phone,
    businessName: user.businessName,
    closingTime: user.closingTime,
    address: user.address,
    pickupPin: toPin(user.pickupPin),
    recipientType: user.recipientType,
    organizationName: user.organizationName,
    deliveryAddress: user.deliveryAddress,
    deliveryPin: toPin(user.deliveryPin),
    notificationPreferences: getNotificationPreferences(user),
  }
}

// Both switches of the user's role, also when they were never set. The admin has none.
function getNotificationPreferences({
  role,
  notificationPreferences,
}: UserDocument) {
  if (role === 'admin') return undefined
  return Object.fromEntries(
    NOTIFICATION_SWITCHES[role].map((name) => [
      name,
      notificationPreferences?.[name] ?? true,
    ]),
  )
}
