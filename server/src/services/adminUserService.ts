import { getUserEditSchema, type UserListQuery } from '@zfw/shared'
import { isObjectIdOrHexString } from 'mongoose'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { loadPage } from '../utils/loadPage.ts'
import { toSearchPattern } from '../utils/toSearchPattern.ts'
import {
  giveUpWaitingDeliveryOf,
  hasPackageInDelivery,
} from './deliveryService.ts'
import { cancelOpenPackagesOf } from './packageService.ts'
import { cancelWaitingReservationsOf } from './reservationService.ts'
import { isNameLocked, updateProfile } from './userService.ts'

// One page of the users who match, newest first
export function listUsers({ search, role, page }: UserListQuery) {
  const pattern = toSearchPattern(search)
  return loadPage(
    User,
    {
      ...(role && { role }),
      ...(search && { $or: [{ name: pattern }, { email: pattern }] }),
    },
    page,
  )
}

// Which fields may be changed depends on the user, so the request is checked here.
export async function editUser(id: string, data: unknown) {
  const { blocked, ...details } = getUserEditSchema(await getUser(id)).parse(
    data ?? {},
  )
  // First, because these may be refused, and then nothing is changed.
  if (isNameLocked(await getUser(id), details.name)) {
    throw new AppError(
      409,
      "Reject or suspend this volunteer's verification before changing the name.",
    )
  }
  if (blocked === true) await blockUser(await getUser(id))
  if (blocked === false) await User.updateOne({ _id: id }, { blocked })
  return updateProfile(await getUser(id), details)
}

async function getUser(id: string) {
  const user = isObjectIdOrHexString(id) ? await User.findById(id) : null
  if (!user) throw new AppError(404, 'This user does not exist.')
  return user
}

async function blockUser(user: UserDocument) {
  if (user.role === 'admin') {
    throw new AppError(409, 'The admin cannot be blocked.')
  }
  if (user.blocked) return
  await refuseInDelivery(user)

  // The user is blocked first, so that they cannot start anything new in the meantime. Of
  // two requests at the same moment, only one goes on.
  const { modifiedCount } = await User.updateOne(
    { _id: user._id, blocked: false },
    { blocked: true },
  )
  if (modifiedCount === 0) return
  try {
    await cancelOpenPackagesOf(user, 'admin')
    await cancelWaitingReservationsOf(user, 'admin')
    await giveUpWaitingDeliveryOf(user)
    // Again, because a package that waited until now may have been collected at this moment.
    await refuseInDelivery(user)
  } catch (error) {
    // Nobody stays blocked with something still open, and the admin can try again.
    await User.updateOne({ _id: user._id }, { blocked: false })
    throw error
  }
}

async function refuseInDelivery(user: UserDocument) {
  if (await hasPackageInDelivery(user)) {
    throw new AppError(
      409,
      'This user has a package in delivery. Block them after it is delivered.',
    )
  }
}
