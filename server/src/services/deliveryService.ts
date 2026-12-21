import type { QueryFilter } from 'mongoose'
import { Package, type PackageDocument } from '../models/Package.ts'
import {
  ACTIVE_RESERVATION_STATUSES,
  Reservation,
  type ReservationDocument,
  WAITING_RESERVATION_STATUSES,
} from '../models/Reservation.ts'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { getDuplicateFields } from '../utils/duplicateKey.ts'
import { createPickupCode } from '../utils/pickupCode.ts'
import {
  toOpenDeliveryAnswer,
  toOwnDeliveryAnswer,
} from '../utils/toDeliveryAnswer.ts'
import {
  notifyAccepted,
  notifyDelivered,
  notifyGivenUp,
  notifyNoVolunteer,
} from './notificationService.ts'
import { changeReservationStatus } from './packageService.ts'
import { getReservation } from './reservationService.ts'

// A delivery is a reservation whose recipient asked for it. It has no document of its own.

// After this long without a volunteer, the recipient is told to collect the package.
const VOLUNTEER_WAIT_MS = 10 * 60 * 1000

const waiting = { status: { $in: WAITING_RESERVATION_STATUSES } }

// A request that a volunteer can accept now
const openRequest = {
  ...waiting,
  method: 'delivery' as const,
  volunteer: null,
}

const unavailableError = () =>
  new AppError(409, 'This delivery is no longer available.')
const activeDeliveryError = () =>
  new AppError(
    409,
    'You already have an active delivery. Finish it or give it up first.',
  )

// Oldest first
export function listOpenDeliveries() {
  return answerOpenDeliveries(openRequest)
}

async function answerOpenDeliveries(filter: QueryFilter<ReservationDocument>) {
  const requests = await Reservation.find(filter)
    .sort({ createdAt: 1, _id: 1 })
    .populate<{ package: PackageDocument }>('package')
  return requests.map(toOpenDeliveryAnswer)
}

// The volunteer's own deliveries, newest first. One they gave up is no longer theirs. A
// volunteer who is not verified sees only a package already in delivery, so that they can
// finish it (05).
export function listDeliveriesOf(volunteer: UserDocument) {
  return answerOwnDeliveries({
    volunteer: volunteer._id,
    ...(volunteer.verification !== 'verified' && { status: 'inDelivery' }),
  })
}

async function answerOwnDeliveries(filter: QueryFilter<ReservationDocument>) {
  const deliveries = await Reservation.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .select('+pickupCode')
    .populate<{ package: PackageDocument }>('package')
    .populate<{ recipient: Pick<UserDocument, 'name' | 'phone'> | null }>(
      'recipient',
      'name phone',
    )
    .populate<{ donator: Pick<UserDocument, 'phone'> | null }>(
      'donator',
      'phone',
    )
  return deliveries.map(toOwnDeliveryAnswer)
}

export async function acceptDelivery(volunteer: UserDocument, id: string) {
  const reservation = await getReservation(id)
  const { _id } = reservation

  // This only chooses the right message. The unique index enforces the rule.
  const isBusy = await Reservation.exists({
    volunteer: volunteer._id,
    status: { $in: ACTIVE_RESERVATION_STATUSES },
  })
  if (isBusy) throw activeDeliveryError()

  // Of several volunteers at the same moment, only one finds the request still open.
  let isAccepted: boolean
  try {
    const { modifiedCount } = await Reservation.updateOne(
      { ...openRequest, _id },
      { volunteer: volunteer._id },
    )
    isAccepted = modifiedCount > 0
  } catch (error) {
    if (getDuplicateFields(error)) throw activeDeliveryError()
    throw error
  }
  if (!isAccepted) throw unavailableError()
  // Suspension can race the claim after the route checked the session.
  if (
    volunteer.verification === 'verified' &&
    !(await User.exists({
      _id: volunteer._id,
      verification: 'verified',
      blocked: false,
    }))
  ) {
    await giveUpWaitingDeliveryOf(volunteer)
    throw new AppError(403, 'Volunteer verification is required.')
  }
  await notifyAccepted(reservation, volunteer)

  const [answer] = await answerOwnDeliveries({ _id, volunteer: volunteer._id })
  return answer
}

export async function giveUpDelivery(volunteer: UserDocument, id: string) {
  const reservation = await getOwnDelivery(volunteer, id)

  if (!(await openAgain(volunteer, reservation))) {
    const { status } = await getReservation(id)
    if (status === 'inDelivery' || status === 'delivered') {
      throw new AppError(
        409,
        'You already collected this package, so you can no longer give it up.',
      )
    }
    throw unavailableError()
  }
  const [answer] = await answerOpenDeliveries({ _id: reservation._id })
  return answer
}

// When a volunteer deletes their account, or the admin blocks them. A package they already collected stays with them.
export async function giveUpWaitingDeliveryOf(volunteer: UserDocument) {
  const delivery = await Reservation.findOne({
    ...waiting,
    volunteer: volunteer._id,
  }).select('+pickupCode')
  if (delivery) await openAgain(volunteer, delivery)
}

// With a new pickup code, so that the volunteer can no longer collect the package.
async function openAgain(
  volunteer: UserDocument,
  reservation: ReservationDocument,
) {
  const { _id, pickupCode } = reservation
  const { modifiedCount } = await Reservation.updateOne(
    { ...waiting, _id, volunteer: volunteer._id },
    {
      $unset: { volunteer: 1 },
      $set: { pickupCode: createPickupCode(pickupCode) },
    },
  )
  if (modifiedCount === 0) return false
  await notifyGivenUp(reservation, volunteer)
  return true
}

export async function setDelivered(volunteer: UserDocument, id: string) {
  const { _id, package: packageId } = await getOwnDelivery(volunteer, id)

  const delivered = await changeReservationStatus(
    { _id, volunteer: volunteer._id, status: 'inDelivery' },
    'delivered',
  )
  if (!delivered) {
    throw new AppError(409, 'This package is not in delivery.')
  }
  // The package may still be a step behind, when the pickup was confirmed just now.
  await Package.updateOne(
    { _id: packageId, status: { $in: ACTIVE_RESERVATION_STATUSES } },
    { status: 'delivered' },
  )
  await notifyDelivered(delivered)
  const [answer] = await answerOwnDeliveries({ _id })
  return answer
}

// Tells every recipient who has waited long enough that they can collect the package
// themselves. The request stays open.
export async function sendNoVolunteerNotices(now: Date) {
  // The notice is recorded in the same step that checks for it, so nobody gets it twice.
  const takeNext = () =>
    Reservation.findOneAndUpdate(
      {
        ...openRequest,
        createdAt: { $lte: new Date(now.getTime() - VOLUNTEER_WAIT_MS) },
        fallbackNoticeAt: null,
      },
      { fallbackNoticeAt: now },
    )
  let reservation = await takeNext()
  while (reservation) {
    await notifyNoVolunteer(reservation)
    reservation = await takeNext()
  }
}

async function getOwnDelivery(volunteer: UserDocument, id: string) {
  const reservation = await getReservation(id)
  if (!reservation.volunteer?.equals(volunteer._id)) {
    throw new AppError(403, 'This is not your delivery.')
  }
  return reservation
}

// The package is on its way, so neither its recipient nor its volunteer can leave now.
export function hasPackageInDelivery(user: UserDocument) {
  return Reservation.exists({
    status: 'inDelivery',
    $or: [{ recipient: user._id }, { volunteer: user._id }],
  })
}
