import type { VerificationReviewData } from '@zfw/shared'
import { isObjectIdOrHexString } from 'mongoose'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { giveUpWaitingDeliveryOf } from './deliveryService.ts'

export async function requestVerification(user: UserDocument) {
  const updated = await User.findOneAndUpdate(
    {
      _id: user._id,
      role: 'volunteer',
      blocked: false,
      verification: { $in: [null, 'unverified', 'rejected'] },
    },
    { verification: 'pending' },
    { returnDocument: 'after' },
  )
  if (!updated)
    throw new AppError(
      409,
      'You cannot request verification in your current status.',
    )
  return updated
}

const transitions = {
  approve: ['pending', 'verified'],
  reject: ['pending', 'rejected'],
  suspend: ['verified', 'suspended'],
  reopen: ['suspended', 'pending'],
} as const

export async function reviewVerification(
  id: string,
  review: VerificationReviewData,
) {
  if (!isObjectIdOrHexString(id)) throw new AppError(404, 'Unknown volunteer.')
  const [before, after] = transitions[review.action]
  const user = await User.findOneAndUpdate(
    {
      _id: id,
      role: 'volunteer',
      verification: before,
      ...(review.action === 'approve' && {
        name: review.checkedName,
        blocked: false,
      }),
    },
    { verification: after },
    { returnDocument: 'after' },
  )
  if (!user)
    throw new AppError(
      409,
      'Review unavailable. Refresh the user list and check the account status.',
    )
  if (after === 'suspended') await giveUpWaitingDeliveryOf(user)
  return user
}
