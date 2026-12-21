import { PACKAGE_CATEGORIES, PACKAGE_STATUSES, PRICE_TYPES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'
import { pointSchema } from './pointSchema.ts'

const packageSchema = new Schema(
  {
    sponsorship: Schema.Types.ObjectId,
    donator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    category: { type: String, enum: PACKAGE_CATEGORIES, required: true },
    priceType: { type: String, enum: PRICE_TYPES, required: true },
    // In KM. A free package has price 0.
    price: { type: Number, min: 0, required: true },
    pickupUntil: { type: Date, required: true },
    status: {
      type: String,
      enum: PACKAGE_STATUSES,
      default: 'announced',
      required: true,
    },
    // Copied from the donator when the package is posted, so that the package keeps them
    // when the donator later changes or deletes their account.
    businessName: { type: String, required: true },
    address: { type: String },
    pickupPin: { type: pointSchema, required: true },
  },
  { timestamps: true },
)

// For map searches
packageSchema.index({ pickupPin: '2dsphere' })
// For the list: announced packages, soonest deadline first
packageSchema.index({ status: 1, pickupUntil: 1 })

export type PackageDocument = HydratedDocument<
  InferSchemaType<typeof packageSchema>
>

export const Package = model('Package', packageSchema)
