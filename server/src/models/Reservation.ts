import { RESERVATION_STATUSES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'

// A reservation in one of these is active: not yet picked up, and not cancelled.
export const ACTIVE_RESERVATION_STATUSES: (
  'reserved' | 'preparing' | 'ready'
)[] = ['reserved', 'preparing', 'ready']

const statusChangeSchema = new Schema(
  {
    status: { type: String, enum: RESERVATION_STATUSES, required: true },
    at: { type: Date, required: true },
  },
  { _id: false },
)

const reservationSchema = new Schema(
  {
    package: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    recipient: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // Copied from the package, for the rule about one package per business per day.
    donator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // The calendar day in Sarajevo on which it was made, such as 2026-12-17.
    day: { type: String, required: true },
    // Only the recipient may see it, so it is not loaded by default. Code that needs it asks
    // for it with select('+pickupCode').
    pickupCode: { type: String, required: true, select: false },
    // Changes together with the status of the package, until the reservation ends.
    status: { type: String, enum: RESERVATION_STATUSES, required: true },
    // The time of each status change, oldest first
    statusHistory: { type: [statusChangeSchema], required: true },
    cancelledBy: { type: String, enum: ['recipient', 'donator', 'admin'] },
  },
  { timestamps: true },
)

// The database itself refuses a second reservation that would break one of these two rules,
// also when two requests arrive at the same moment.
// One active reservation per recipient:
reservationSchema.index(
  { recipient: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_RESERVATION_STATUSES },
    },
  },
)
// One package per business per day:
reservationSchema.index(
  { recipient: 1, donator: 1, day: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: [...ACTIVE_RESERVATION_STATUSES, 'pickedUp'] },
    },
  },
)
// For the recipient's own list, newest first
reservationSchema.index({ recipient: 1, createdAt: -1 })
// For the reservation that belongs to a package
reservationSchema.index({ package: 1 })

export type ReservationDocument = HydratedDocument<
  InferSchemaType<typeof reservationSchema>
>

export const Reservation = model('Reservation', reservationSchema)
