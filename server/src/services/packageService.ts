import type {
  PackageEditData,
  PackagePostData,
  PackageStatus,
  ReservationStatus,
} from '@zfw/shared'
import { isObjectIdOrHexString, type QueryFilter } from 'mongoose'
import { Package, type PackageDocument } from '../models/Package.ts'
import {
  WAITING_RESERVATION_STATUSES,
  Reservation,
  type ReservationDocument,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { notifyExpired, notifyPackageCancelled } from './notificationService.ts'

// A package expires this long after its pickup deadline.
const EXPIRY_DELAY_MS = 2 * 60 * 60 * 1000

// A package in one of these is still at the business, so it can be cancelled and it can
// expire.
export const OPEN_STATUSES: PackageStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
]

export async function postPackages(
  donator: UserDocument,
  { count, description, ...details }: PackagePostData,
) {
  if (!donator.pickupPin) {
    throw new AppError(
      409,
      'Set your pickup location in Settings before posting a package.',
    )
  }

  const item = {
    ...details,
    description: description || undefined,
    donator: donator._id,
    // Signup and Settings make sure that every donator has one.
    businessName: donator.businessName as string,
    address: donator.address,
    pickupPin: donator.pickupPin,
  }
  return Package.insertMany(Array.from({ length: count }, () => item))
}

// The packages for the map and the list
export function listAvailablePackages() {
  return Package.find({
    status: 'announced',
    pickupUntil: { $gt: new Date() },
  }).sort({ pickupUntil: 1, _id: 1 })
}

export function listPackagesOf(donator: UserDocument) {
  return Package.find({ donator: donator._id }).sort({ createdAt: -1, _id: -1 })
}

export async function getPackage(id: string) {
  const item = isObjectIdOrHexString(id) ? await Package.findById(id) : null
  if (!item) throw new AppError(404, 'This package does not exist.')
  return item
}

export async function editPackage(
  user: UserDocument,
  id: string,
  { description, ...details }: PackageEditData,
) {
  const item = await getPackage(id)
  requireOwnerOrAdmin(user, item)
  if (item.sponsorship)
    throw new AppError(409, 'Sponsored packages cannot be edited.')

  // The status is checked in the same step as the change, so a package that is reserved at
  // this very moment is not edited.
  const edited = await Package.findOneAndUpdate(
    {
      _id: id,
      sponsorship: null,
      ...(user.role !== 'admin' && { status: 'announced' }),
    },
    {
      $set: { ...details, ...(description && { description }) },
      ...(description === '' && { $unset: { description: 1 } }),
    },
    { returnDocument: 'after' },
  )
  if (!edited) {
    throw new AppError(
      409,
      'A package can be edited only while it is announced.',
    )
  }
  return edited
}

export async function cancelPackage(user: UserDocument, id: string) {
  const item = await getPackage(id)
  requireOwnerOrAdmin(user, item)

  const cancelled = await Package.findOneAndUpdate(
    { _id: id, status: { $in: OPEN_STATUSES } },
    { status: 'cancelled' },
    { returnDocument: 'after' },
  )
  if (!cancelled) throw notCancellableError()
  const reservation = await changeReservationStatus(
    { package: item._id, status: { $in: WAITING_RESERVATION_STATUSES } },
    'cancelled',
    { cancelledBy: user.role === 'admin' ? 'admin' : 'donator' },
  )

  if (await followPickup(item)) throw notCancellableError()
  if (reservation) await notifyPackageCancelled(reservation)
  return cancelled
}

// The pickup may have been confirmed just before a package is cancelled or expires. The
// reservation then already says so, and the package has to follow it. Answers whether that
// was the case.
async function followPickup({ _id }: PackageDocument) {
  const collected = await Reservation.findOne({
    package: _id,
    status: { $in: ['pickedUp', 'inDelivery', 'delivered'] },
  })
  if (!collected) return false
  await Package.updateOne({ _id }, { status: collected.status })
  return true
}

const notCancellableError = () =>
  new AppError(409, 'This package can no longer be cancelled.')

// When a donator deletes their account, or the admin blocks them. A package that is in
// delivery stays as it is.
export async function cancelOpenPackagesOf(
  donator: UserDocument,
  cancelledBy: 'donator' | 'admin',
) {
  const open = await Package.find({
    donator: donator._id,
    status: { $in: OPEN_STATUSES },
  })
  await Package.updateMany(
    { donator: donator._id, status: { $in: OPEN_STATUSES } },
    { status: 'cancelled' },
  )
  const cancelNextReservation = () =>
    changeReservationStatus(
      { donator: donator._id, status: { $in: WAITING_RESERVATION_STATUSES } },
      'cancelled',
      { cancelledBy },
    )
  let reservation = await cancelNextReservation()
  while (reservation) {
    await notifyPackageCancelled(reservation)
    reservation = await cancelNextReservation()
  }
  for (const item of open) await followPickup(item)
}

// Expires every package that nobody collected in time, together with its reservation.
export async function expirePackages(now: Date) {
  const isDue = {
    status: { $in: OPEN_STATUSES },
    pickupUntil: { $lte: new Date(now.getTime() - EXPIRY_DELAY_MS) },
  }
  for (const { _id } of await Package.find(isDue).select('_id')) {
    // Checked again in the same step as the change: the package may have been cancelled, or
    // got a new deadline, in the meantime.
    const expired = await Package.findOneAndUpdate(
      { ...isDue, _id },
      { status: 'expired' },
      { returnDocument: 'after' },
    )
    if (expired) await expireReservationOf(expired, now)
  }

  // If a run stopped between a package and its reservation, this one finishes the work.
  const waiting = await Reservation.find({
    status: { $in: WAITING_RESERVATION_STATUSES },
  }).select('package')
  const left = await Package.find({
    _id: { $in: waiting.map((reservation) => reservation.package) },
    status: 'expired',
  })
  for (const item of left) await expireReservationOf(item, now)
}

async function expireReservationOf(item: PackageDocument, now: Date) {
  const reservation = await changeReservationStatus(
    { package: item._id, status: { $in: WAITING_RESERVATION_STATUSES } },
    'expired',
    { at: now },
  )
  if (reservation) await notifyExpired(reservation)
  else await followPickup(item)
}

// Changes the status of a reservation that matches, in one step with the check, and records
// the time. Answers with the changed reservation, or null when none matches.
export function changeReservationStatus(
  filter: QueryFilter<ReservationDocument>,
  status: ReservationStatus,
  {
    cancelledBy,
    at = new Date(),
  }: { cancelledBy?: ReservationDocument['cancelledBy']; at?: Date } = {},
) {
  return Reservation.findOneAndUpdate(
    filter,
    {
      $set: { status, ...(cancelledBy && { cancelledBy }) },
      $push: { statusHistory: { status, at } },
    },
    { returnDocument: 'after' },
  )
}

export function requireOwner(user: UserDocument, item: PackageDocument) {
  if (!item.donator.equals(user._id)) {
    throw new AppError(403, 'You can change only your own packages.')
  }
}

function requireOwnerOrAdmin(user: UserDocument, item: PackageDocument) {
  if (user.role !== 'admin') requireOwner(user, item)
}
