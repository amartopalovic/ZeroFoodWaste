import { RECIPIENT_TYPES, ROLES, VERIFICATION_STATES } from '@zfw/shared'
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
    // Only while the user has a link to reset the password that was not used yet. The link
    // holds the token itself. Not loaded by default, like the password hash.
    resetTokenHash: { type: String, select: false },
    resetTokenExpiresAt: { type: Date, select: false },
    role: { type: String, enum: ROLES, required: true },
    verification: { type: String, enum: VERIFICATION_STATES },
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
    // Which in-app notifications the user wants. Each role has its own two switches and the
    // sponsor's switch, and one that is missing is on. The admin has none.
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
      // Donators, recipients and volunteers
      sponsoredPackages: { type: Boolean },
    },
  },
  {
    timestamps: true,
    toJSON: {
      // Also when these were loaded on purpose, they never become part of an answer.
      transform: (
        _document,
        user: {
          passwordHash?: string
          resetTokenHash?: string | null
          resetTokenExpiresAt?: unknown
        },
      ) => {
        delete user.passwordHash
        delete user.resetTokenHash
        delete user.resetTokenExpiresAt
        return user
      },
    },
  },
)

export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>

export const User = model('User', userSchema)
