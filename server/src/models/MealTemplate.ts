import { PACKAGE_CATEGORIES, PRICE_TYPES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'

const schema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    category: { type: String, enum: PACKAGE_CATEGORIES, required: true },
    description: String,
    priceType: { type: String, enum: PRICE_TYPES, required: true },
    price: { type: Number, required: true },
    count: { type: Number, required: true },
    pickupUntil: { type: String, required: true },
  },
  { timestamps: true },
)
schema.index({ owner: 1, title: 1 }, { unique: true })

export type MealTemplateDocument = HydratedDocument<
  InferSchemaType<typeof schema>
>

export const MealTemplate = model('MealTemplate', schema)
