import type { UserDocument } from '../models/User.ts'

// The one shape in which a user is sent to the client. Fields that are not set are left out.
export function toUserAnswer(user: UserDocument) {
  return {
    id: user.id as string,
    name: user.name,
    email: user.email,
    role: user.role,
    businessName: user.businessName,
    recipientType: user.recipientType,
    organizationName: user.organizationName,
  }
}
