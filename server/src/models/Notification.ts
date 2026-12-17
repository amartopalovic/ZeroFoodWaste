import { NOTIFICATION_TYPES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'

const notificationSchema = new Schema(
  {
    // Who it is for
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    // The finished text, with the names as they were when it happened
    message: { type: String, required: true },
    package: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    read: { type: Boolean, default: false, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

// For the user's own list, newest first
notificationSchema.index({ user: 1, createdAt: -1 })
// For counting and marking the unread ones
notificationSchema.index({ user: 1, read: 1 })

export type NotificationDocument = HydratedDocument<
  InferSchemaType<typeof notificationSchema>
>

export const Notification = model('Notification', notificationSchema)
