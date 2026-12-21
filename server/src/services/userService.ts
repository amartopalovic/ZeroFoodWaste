import type {
  AccountDeletionData,
  PasswordChangeData,
  ProfileData,
} from '@zfw/shared'
import { MealTemplate } from '../models/MealTemplate.ts'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { fieldError } from '../utils/fieldError.ts'
import { toPoint } from '../utils/point.ts'
import { hashPassword, isPasswordOf } from './authService.ts'
import {
  giveUpWaitingDeliveryOf,
  hasPackageInDelivery,
} from './deliveryService.ts'
import { deleteNotificationsOf } from './notificationService.ts'
import { cancelOpenPackagesOf } from './packageService.ts'
import { cancelWaitingReservationsOf } from './reservationService.ts'

// The admin checks a volunteer's name against their photo ID, so the name cannot change
// while the review is pending or after the approval (18).
const NAME_LOCKED = ['pending', 'verified']

export function isNameLocked(user: UserDocument, name: string | undefined) {
  return (
    user.role === 'volunteer' &&
    !!name &&
    name !== user.name &&
    NAME_LOCKED.includes(user.verification ?? '')
  )
}

export async function updateProfile(
  user: UserDocument,
  { pickupPin, deliveryPin, notificationPreferences, ...fields }: ProfileData,
) {
  if (user.role === 'volunteer' && fields.name && fields.name !== user.name) {
    // Also when the review starts at this very moment
    user.$where = { verification: { $nin: NAME_LOCKED } }
    if (isNameLocked(user, fields.name))
      throw new AppError(
        409,
        'Contact an administrator to reopen your identity review before changing your name.',
      )
  }
  for (const [field, value] of Object.entries(fields)) {
    // An empty text removes the field.
    user.set(field, value === '' ? undefined : value)
  }
  if (pickupPin) user.set('pickupPin', toPoint(pickupPin))
  if (deliveryPin) user.set('deliveryPin', toPoint(deliveryPin))
  // One by one, so that a switch that was not sent stays as it is.
  for (const [name, isOn] of Object.entries(notificationPreferences ?? {})) {
    user.set(`notificationPreferences.${name}`, isOn)
  }
  return user.save()
}

export async function changePassword(
  user: UserDocument,
  { currentPassword, newPassword }: PasswordChangeData,
) {
  if (!(await isPasswordOf(user, currentPassword))) {
    throw fieldError('currentPassword', 'This is not your current password.')
  }
  user.set('passwordHash', await hashPassword(newPassword))
  await user.save()
}

export async function deleteAccount(
  user: UserDocument,
  { password }: AccountDeletionData,
) {
  if (!(await isPasswordOf(user, password))) {
    throw fieldError('password', 'This is not your password.')
  }
  await removeAccount(user)
}

// Without asking for the password. Ends what the user has open, and then deletes them.
export async function removeAccount(user: UserDocument) {
  // First, so that nothing open is left behind if something fails in between.
  await cancelOpenPackagesOf(user, 'donator')
  await cancelWaitingReservationsOf(user, 'recipient')
  await giveUpWaitingDeliveryOf(user)
  // Last, because a package that waited until now may have been collected at this moment.
  // Whoever has one in delivery has nothing that the lines above could have changed.
  if (await hasPackageInDelivery(user)) {
    throw new AppError(
      409,
      'You have a package in delivery. Delete your account after it is delivered.',
    )
  }
  if (user.role === 'donator')
    await MealTemplate.deleteMany({ owner: user._id })
  await deleteNotificationsOf(user)
  await User.deleteOne({ _id: user._id })
}
