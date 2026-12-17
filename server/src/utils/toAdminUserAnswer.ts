import type { UserDocument } from '../models/User.ts'
import { toUserAnswer } from './toUserAnswer.ts'

// A user as the admin sees them. Where a recipient lives, the pins and the notification
// switches are the user's own business.
export function toAdminUserAnswer(user: UserDocument) {
  return {
    ...toUserAnswer(user),
    pickupPin: undefined,
    deliveryPin: undefined,
    deliveryAddress: undefined,
    notificationPreferences: undefined,
    blocked: user.blocked,
    createdAt: user.createdAt,
  }
}
