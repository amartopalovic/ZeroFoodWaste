import type {
  PackageStatusData,
  PickupCodeData,
  ReservationData,
} from '@zfw/shared'
import { isObjectIdOrHexString, type QueryFilter, type Types } from 'mongoose'
import { Package, type PackageDocument } from '../models/Package.ts'
import {
  ACTIVE_RESERVATION_STATUSES,
  DROPPED_RESERVATION_STATUSES,
  Reservation,
  type ReservationDocument,
  WAITING_RESERVATION_STATUSES,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { getDuplicateFields } from '../utils/duplicateKey.ts'
import { fieldError } from '../utils/fieldError.ts'
import { createPickupCode } from '../utils/pickupCode.ts'
import { getSarajevoDay } from '../utils/sarajevoDay.ts'
import { toPackageAnswer } from '../utils/toPackageAnswer.ts'
import { toReservationAnswer } from '../utils/toReservationAnswer.ts'
import {
  notifySponsor,
  notifyOnItsWay,
  notifyPreparing,
  notifyReady,
  notifyReservationCancelled,
  notifyReserved,
} from './notificationService.ts'
import {
  changeReservationStatus,
  getPackage,
  requireOwner,
} from './packageService.ts'

// While a reservation is active, its status and the status of the package change together.
// Every change starts with one step that checks the old status and sets the new one, so of
// two changes at the same moment only one succeeds. When reserving or cancelling a package
// that step is on the package, otherwise on the reservation. The other one then follows.

const activeReservationError = () =>
  new AppError(
    409,
    'You already have an active reservation. Collect or cancel it first.',
  )
const sameDayError = () =>
  new AppError(409, 'You can take one package per business per day.')
const unavailableError = () =>
  new AppError(409, 'This package is no longer available.')

export async function reservePackage(
  recipient: UserDocument,
  id: string,
  { method }: ReservationData,
) {
  const item = await getPackage(id)
  const now = new Date()
  const ofToday = { donator: item.donator, day: getSarajevoDay(now) }

  // The unique indexes enforce these two rules as well, except for a package in delivery or
  // delivered.
  const active = { status: { $in: ACTIVE_RESERVATION_STATUSES } }
  if (await Reservation.exists({ recipient: recipient._id, ...active })) {
    throw activeReservationError()
  }
  const taken = { ...ofToday, status: { $nin: DROPPED_RESERVATION_STATUSES } }
  if (await Reservation.exists({ recipient: recipient._id, ...taken })) {
    throw sameDayError()
  }
  if (method === 'delivery' && !recipient.deliveryPin) {
    throw new AppError(
      409,
      'Set your delivery location in Settings before asking for delivery.',
    )
  }

  // Of several recipients at the same moment, only one finds the package still announced.
  const reserved = await Package.findOneAndUpdate(
    { _id: item._id, status: 'announced', pickupUntil: { $gt: now } },
    { status: 'reserved' },
  )
  if (!reserved) throw unavailableError()

  let reservation
  try {
    reservation = await Reservation.create({
      ...ofToday,
      package: item._id,
      recipient: recipient._id,
      pickupCode: createPickupCode(),
      method,
      ...(method === 'delivery' && {
        deliveryPin: recipient.deliveryPin,
        deliveryAddress: recipient.deliveryAddress,
      }),
      status: 'reserved',
      statusHistory: [{ status: 'reserved', at: now }],
    })
  } catch (error) {
    await releasePackage(item._id)
    const fields = getDuplicateFields(error)
    if (!fields) throw error
    throw fields.includes('day') ? sameDayError() : activeReservationError()
  }

  // The package may have been cancelled, or removed by the admin, just before its reservation
  // existed.
  const current = await Package.findById(item._id)
  if (!current) {
    await Reservation.deleteOne({ _id: reservation._id })
    throw unavailableError()
  }
  if (current.status === 'cancelled') {
    await changeReservationStatus(
      { _id: reservation._id, ...active },
      'cancelled',
      { cancelledBy: 'donator' },
    )
    throw unavailableError()
  }
  await notifyReserved(reservation)
  return getOwnReservation(recipient, reservation._id)
}

// The recipient's own reservations with their packages, newest first
export async function listReservationsOf(recipient: UserDocument) {
  return answerReservations({ recipient: recipient._id })
}

async function getOwnReservation(recipient: UserDocument, id: Types.ObjectId) {
  const [answer] = await answerReservations({
    _id: id,
    recipient: recipient._id,
  })
  return answer
}

async function answerReservations(filter: {
  _id?: Types.ObjectId
  recipient: Types.ObjectId
}) {
  const reservations = await Reservation.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .select('+pickupCode')
    .populate<{ package: PackageDocument }>('package')
    .populate<{ donator: Pick<UserDocument, 'phone'> | null }>(
      'donator',
      'phone',
    )
    .populate<{ volunteer: Pick<UserDocument, 'name' | 'phone'> | null }>(
      'volunteer',
      'name phone',
    )
  return reservations.map((reservation) => ({
    ...toReservationAnswer(reservation, reservation),
    package: toPackageAnswer(reservation.package),
  }))
}

export async function cancelReservation(recipient: UserDocument, id: string) {
  const reservation = await getReservation(id)
  if (!reservation.recipient.equals(recipient._id)) {
    throw new AppError(403, 'You can cancel only your own reservations.')
  }

  const cancelled = await changeReservationStatus(
    { _id: reservation._id, status: { $in: ['reserved', 'preparing'] } },
    'cancelled',
    { cancelledBy: 'recipient' },
  )
  if (!cancelled) {
    throw new AppError(409, 'This reservation can no longer be cancelled.')
  }
  await releasePackage(reservation.package)
  await notifyReservationCancelled(cancelled)
  return getOwnReservation(recipient, reservation._id)
}

// When a recipient deletes their account, or the admin blocks them, also a package that is
// ready becomes available. A package in delivery stays as it is.
export async function cancelWaitingReservationsOf(
  recipient: UserDocument,
  cancelledBy: 'recipient' | 'admin',
) {
  const active = await Reservation.find({
    recipient: recipient._id,
    status: { $in: WAITING_RESERVATION_STATUSES },
  })
  for (const { _id, package: packageId } of active) {
    const cancelled = await changeReservationStatus(
      { _id, status: { $in: WAITING_RESERVATION_STATUSES } },
      'cancelled',
      { cancelledBy },
    )
    if (cancelled) {
      await releasePackage(packageId)
      await notifyReservationCancelled(cancelled)
    }
  }
}

// Others can reserve the package again. After its deadline nobody can, so it expires.
async function releasePackage(id: Types.ObjectId) {
  const isReserved = { _id: id, status: { $in: WAITING_RESERVATION_STATUSES } }
  const now = new Date()
  await Package.updateOne(
    { ...isReserved, pickupUntil: { $gt: now } },
    { status: 'announced' },
  )
  await Package.updateOne(
    { ...isReserved, pickupUntil: { $lte: now } },
    { status: 'expired' },
  )
}

const PREVIOUS_STATUSES: Record<
  PackageStatusData['status'],
  ('reserved' | 'preparing')[]
> = {
  preparing: ['reserved'],
  ready: ['reserved', 'preparing'],
}

export async function setPackageStatus(
  donator: UserDocument,
  id: string,
  { status }: PackageStatusData,
) {
  const item = await getPackage(id)
  requireOwner(donator, item)

  const reservation = await changeReservationStatus(
    { package: item._id, status: { $in: PREVIOUS_STATUSES[status] } },
    status,
  )
  if (!reservation) {
    throw new AppError(
      409,
      'The status of this package cannot be changed like that.',
    )
  }
  await Package.updateOne(
    { _id: item._id, status: { $in: PREVIOUS_STATUSES[status] } },
    { status },
  )
  await (status === 'ready' ? notifyReady : notifyPreparing)(reservation)
  return getPackage(id)
}

export async function confirmPickup(
  donator: UserDocument,
  id: string,
  { pickupCode }: PickupCodeData,
) {
  const reservation = await getReservation(id)
  if (!reservation.donator.equals(donator._id)) {
    throw new AppError(
      403,
      'You can confirm only pickups of your own packages.',
    )
  }

  const change = (
    filter: QueryFilter<ReservationDocument>,
    status: 'pickedUp' | 'inDelivery',
  ) =>
    changeReservationStatus(
      {
        _id: reservation._id,
        status: { $in: WAITING_RESERVATION_STATUSES },
        pickupCode,
        ...filter,
      },
      status,
    )
  // Whether a volunteer collects it and whether the code is right are both checked in the
  // same step as the change. The order matters: a volunteer who accepts between the two
  // steps is found by the second one, and one who gives up has made the code wrong.
  const changed =
    (await change({ volunteer: null }, 'pickedUp')) ??
    (await change({ volunteer: { $ne: null } }, 'inDelivery'))
  if (!changed) {
    const current = await getReservation(id)
    if (isWaiting(current)) {
      throw fieldError('pickupCode', 'This is not the right code.')
    }
    throw new AppError(409, 'This package is not waiting for pickup.')
  }
  await Package.updateOne(
    {
      _id: reservation.package,
      status: { $in: WAITING_RESERVATION_STATUSES },
    },
    { status: changed.status },
  )
  if (changed.status === 'inDelivery') await notifyOnItsWay(changed)
  const item = await getPackage(reservation.package.toString())
  await notifySponsor(item)
  return item
}

function isWaiting({ status }: ReservationDocument) {
  return WAITING_RESERVATION_STATUSES.some((waiting) => waiting === status)
}

export async function getReservation(id: string) {
  const reservation = isObjectIdOrHexString(id)
    ? await Reservation.findById(id).select('+pickupCode')
    : null
  if (!reservation) throw new AppError(404, 'This reservation does not exist.')
  return reservation
}
