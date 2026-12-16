import type { UserDocument } from '../models/User.ts'
import { toPin } from './point.ts'

// The one shape in which a user is sent to the client. Fields that are not set are left out.
export function toUserAnswer(user: UserDocument) {
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    businessName: user.businessName,
    closingTime: user.closingTime,
    address: user.address,
    pickupPin: toPin(user.pickupPin),
    recipientType: user.recipientType,
    organizationName: user.organizationName,
    deliveryAddress: user.deliveryAddress,
    deliveryPin: toPin(user.deliveryPin),
  }
}
