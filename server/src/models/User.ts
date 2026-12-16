import { RECIPIENT_TYPES, ROLES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'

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
    // Donators only
    businessName: { type: String, trim: true },
    // Recipients only
    recipientType: { type: String, enum: RECIPIENT_TYPES },
    organizationName: { type: String, trim: true },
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
