import type { NotificationDocument } from '../models/Notification.ts'

// The one shape in which a notification is sent to the client
export function toNotificationAnswer(notification: NotificationDocument) {
  return {
    id: notification.id as string,
    type: notification.type,
    message: notification.message,
    packageId: notification.package.toString(),
    read: notification.read,
    createdAt: notification.createdAt,
  }
}
