import { RESERVATION_METHODS, RESERVATION_STATUSES } from '@zfw/shared'
import {
  type HydratedDocument,
  type InferSchemaType,
  model,
  Schema,
} from 'mongoose'
import { pointSchema } from './pointSchema.ts'

// A reservation in one of these waits to be picked up, by the recipient or by a volunteer.
export const WAITING_RESERVATION_STATUSES: (
  'reserved' | 'preparing' | 'ready'
)[] = ['reserved', 'preparing', 'ready']

// A reservation in one of these is active: the recipient does not have the package yet.
export const ACTIVE_RESERVATION_STATUSES: (
  'reserved' | 'preparing' | 'ready' | 'inDelivery'
)[] = [...WAITING_RESERVATION_STATUSES, 'inDelivery']

// A reservation in one of these ended without the package being picked up. It counts for none
// of the rules, and nobody needs its details any more.
export const DROPPED_RESERVATION_STATUSES: ('cancelled' | 'expired')[] = [
  'cancelled',
  'expired',
]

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
    method: {
      type: String,
      enum: RESERVATION_METHODS,
      default: 'collect',
      required: true,
    },
    // Copied from the recipient when they ask for delivery, so that a later change in
    // Settings does not move a delivery that is under way.
    deliveryPin: { type: pointSchema },
    deliveryAddress: { type: String },
    // Who accepted the delivery. Missing while the request is open.
    volunteer: { type: Schema.Types.ObjectId, ref: 'User' },
    // Only who collects the package may see it, so it is not loaded by default. Code that needs it asks
    // for it with select('+pickupCode').
    pickupCode: { type: String, required: true, select: false },
    // Changes together with the status of the package, until the reservation ends.
    status: { type: String, enum: RESERVATION_STATUSES, required: true },
    // The time of each status change, oldest first
    statusHistory: { type: [statusChangeSchema], required: true },
    cancelledBy: { type: String, enum: ['recipient', 'donator', 'admin'] },
    // When the recipient was told that no volunteer has accepted the delivery. Missing until
    // then, so that they are told only once.
    fallbackNoticeAt: { type: Date },
  },
  { timestamps: true },
)

// The database itself refuses what would break one of these three rules, also when two
// requests arrive at the same moment. The first two indexes do not cover the statuses of a
// delivery: those are checked before reserving. An index that exists in a database cannot
// get other options, so do not change them here.
// One active reservation per recipient:
reservationSchema.index(
  { recipient: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: WAITING_RESERVATION_STATUSES },
    },
  },
)
// One package per business per day:
reservationSchema.index(
  { recipient: 1, donator: 1, day: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: [...WAITING_RESERVATION_STATUSES, 'pickedUp'] },
    },
  },
)
// One active delivery per volunteer:
reservationSchema.index(
  { volunteer: 1 },
  {
    unique: true,
    partialFilterExpression: {
      volunteer: { $exists: true },
      status: { $in: ACTIVE_RESERVATION_STATUSES },
    },
  },
)
// For the volunteer's own list, newest first
reservationSchema.index({ volunteer: 1, createdAt: -1 })
// For the open delivery requests, oldest first
reservationSchema.index({ method: 1, status: 1, createdAt: 1 })
// For the timed actions, which look for the waiting ones every minute
reservationSchema.index({ status: 1 })
// For the recipient's own list, newest first
reservationSchema.index({ recipient: 1, createdAt: -1 })
// For the reservation that belongs to a package
reservationSchema.index({ package: 1 })

export type ReservationDocument = HydratedDocument<
  InferSchemaType<typeof reservationSchema>
>

export const Reservation = model('Reservation', reservationSchema)
