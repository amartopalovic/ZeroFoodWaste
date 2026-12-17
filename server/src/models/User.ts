import { RECIPIENT_TYPES, ROLES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'
import { pointSchema } from './pointSchema.ts'

const DEFAULT_CLOSING_TIME = '21:00'

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // Not loaded by default. Code that needs it asks for it with select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    blocked: { type: Boolean, default: false, required: true },
    phone: { type: String, trim: true },
    // Donators only
    businessName: { type: String, trim: true },
    closingTime: {
      type: String,
      default: function (this: { role?: string }) {
        return this.role === 'donator' ? DEFAULT_CLOSING_TIME : undefined
      },
    },
    address: { type: String, trim: true },
    pickupPin: { type: pointSchema },
    // Recipients only
    recipientType: { type: String, enum: RECIPIENT_TYPES },
    organizationName: { type: String, trim: true },
    deliveryAddress: { type: String, trim: true },
    deliveryPin: { type: pointSchema },
    // Which in-app notifications the user wants. Each role has its own two switches, and one
    // that is missing is on.
    notificationPreferences: {
      // Donators only
      packageReservations: { type: Boolean },
      packageDeliveries: { type: Boolean },
      // Recipients only
      reservationUpdates: { type: Boolean },
      deliveryUpdates: { type: Boolean },
      // Volunteers only
      deliveryRequests: { type: Boolean },
      acceptedDeliveries: { type: Boolean },
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Also when the hash was loaded on purpose, it never becomes part of an answer.
      transform: (_document, user: { passwordHash?: string }) => {
        delete user.passwordHash
        return user
      },
    },
  },
)

export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>

export const User = model('User', userSchema)
