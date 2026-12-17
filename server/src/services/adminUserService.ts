import { getUserEditSchema, type UserListQuery } from '@zfw/shared'
import { isObjectIdOrHexString } from 'mongoose'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { toSearchPattern } from '../utils/toSearchPattern.ts'
import {
  giveUpWaitingDeliveryOf,
  hasPackageInDelivery,
} from './deliveryService.ts'
import { cancelOpenPackagesOf } from './packageService.ts'
import { cancelWaitingReservationsOf } from './reservationService.ts'
import { updateProfile } from './userService.ts'

const PAGE_SIZE = 20

// One page of the users who match, newest first
export async function listUsers({ search, role, page }: UserListQuery) {
  const pattern = toSearchPattern(search)
  const filter = {
    ...(role && { role }),
    ...(search && { $or: [{ name: pattern }, { email: pattern }] }),
  }
  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    User.countDocuments(filter),
  ])
  // An empty list still has one page.
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  return { users, page, pageCount, total }
}

// Which fields may be changed depends on the user, so the request is checked here.
export async function editUser(id: string, data: unknown) {
  const { blocked, ...details } = getUserEditSchema(await getUser(id)).parse(
    data ?? {},
  )
  // First, because it may be refused, and then nothing is changed.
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
