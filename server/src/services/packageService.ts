import type {
  PackageEditData,
  PackagePostData,
  PackageStatus,
  ReservationStatus,
} from '@zfw/shared'
import { isObjectIdOrHexString, type QueryFilter } from 'mongoose'
import { Package, type PackageDocument } from '../models/Package.ts'
import {
  ACTIVE_RESERVATION_STATUSES,
  Reservation,
  type ReservationDocument,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'

// A package in one of these is not finished yet, so it can still be cancelled.
const OPEN_STATUSES: PackageStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'inDelivery',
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

  // The status is checked in the same step as the change, so a package that is reserved at
  // this very moment is not edited.
  const edited = await Package.findOneAndUpdate(
    user.role === 'admin' ? { _id: id } : { _id: id, status: 'announced' },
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
  if (!cancelled) {
    throw new AppError(409, 'This package can no longer be cancelled.')
  }
  await changeReservationStatus(
    { package: item._id, status: { $in: ACTIVE_RESERVATION_STATUSES } },
    'cancelled',
    user.role === 'admin' ? 'admin' : 'donator',
  )
  return cancelled
}

export async function cancelOpenPackagesOf(donator: UserDocument) {
  await Package.updateMany(
    { donator: donator._id, status: { $in: OPEN_STATUSES } },
    { status: 'cancelled' },
  )
  await changeReservationStatus(
    { donator: donator._id, status: { $in: ACTIVE_RESERVATION_STATUSES } },
    'cancelled',
    'donator',
  )
}

// Changes the status of the reservations that match, in one step with the check, and records
// the time. Answers whether there was any.
export async function changeReservationStatus(
  filter: QueryFilter<ReservationDocument>,
  status: ReservationStatus,
  cancelledBy?: ReservationDocument['cancelledBy'],
) {
  const { modifiedCount } = await Reservation.updateMany(filter, {
    $set: { status, ...(cancelledBy && { cancelledBy }) },
    $push: { statusHistory: { status, at: new Date() } },
  })
  return modifiedCount > 0
}

export function requireOwner(user: UserDocument, item: PackageDocument) {
  if (!item.donator.equals(user._id)) {
    throw new AppError(403, 'You can change only your own packages.')
  }
}

function requireOwnerOrAdmin(user: UserDocument, item: PackageDocument) {
  if (user.role !== 'admin') requireOwner(user, item)
}
