import { Donation } from '../models/Donation.ts'
import type { PackageListQuery } from '@zfw/shared'
import type { Types } from 'mongoose'
import { Package } from '../models/Package.ts'
import { Reservation } from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { loadPage } from '../utils/loadPage.ts'
import { toSearchPattern } from '../utils/toSearchPattern.ts'
import { cancelPackage, getPackage, OPEN_STATUSES } from './packageService.ts'

// One page of the packages that match, newest first
export function listPackages({ search, status, page }: PackageListQuery) {
  const pattern = toSearchPattern(search)
  return loadPage(
    Package,
    {
      ...(status && { status }),
      ...(search && { $or: [{ title: pattern }, { businessName: pattern }] }),
    },
    page,
  )
}

// Deletes a package for good, with its reservations. The notifications about it stay.
export async function removePackage(admin: UserDocument, id: string) {
  const { _id, status } = await getPackage(id)
  // Cancelled first, so that the people involved are told and free again. This is refused
  // when the package is collected at this very moment.
  if (OPEN_STATUSES.includes(status)) await cancelPackage(admin, id)

  // The reservation knows first when a package is collected.
  if (
    status === 'inDelivery' ||
    (await Reservation.exists({ package: _id, status: 'inDelivery' }))
  ) {
    throw new AppError(
      409,
      'This package is in delivery. Remove it after it is delivered.',
    )
  }

  await deletePackage(_id)
}

// In any status, and without telling anyone
export async function deletePackage(_id: Types.ObjectId) {
  const ofThisPackage = { package: _id }
  // The package goes last, so that this can be tried again if something fails in between.
  await Reservation.deleteMany(ofThisPackage)
  const item = await Package.findById(_id)
  if (item?.sponsorship && ['pickedUp', 'delivered'].includes(item.status)) {
    await Donation.updateOne({ _id: item.sponsorship }, { collected: true })
  }
  await Package.deleteOne({ _id })
  // Someone who was reserving the package while it was cancelled may have added one more.
  await Reservation.deleteMany(ofThisPackage)
}
