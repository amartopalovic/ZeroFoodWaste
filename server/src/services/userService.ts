import type {
  AccountDeletionData,
  PasswordChangeData,
  ProfileData,
} from '@zfw/shared'
import { User, type UserDocument } from '../models/User.ts'
import { fieldError } from '../utils/fieldError.ts'
import { toPoint } from '../utils/point.ts'
import { hashPassword, isPasswordOf } from './authService.ts'
import { cancelOpenPackagesOf } from './packageService.ts'
import { cancelActiveReservationsOf } from './reservationService.ts'

export async function updateProfile(
  user: UserDocument,
  { pickupPin, deliveryPin, ...fields }: ProfileData,
) {
  for (const [field, value] of Object.entries(fields)) {
    // An empty text removes the field.
    user.set(field, value === '' ? undefined : value)
  }
  if (pickupPin) user.set('pickupPin', toPoint(pickupPin))
  if (deliveryPin) user.set('deliveryPin', toPoint(deliveryPin))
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
  // First, so that nothing open is left behind if something fails in between.
  await cancelOpenPackagesOf(user)
  await cancelActiveReservationsOf(user)
  await User.deleteOne({ _id: user._id })
}
