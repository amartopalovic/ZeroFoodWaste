import type { VerificationReviewData } from '@zfw/shared'
import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import {
  requestVerification,
  reviewVerification,
} from '../services/verificationService.ts'
import { toAdminUserAnswer } from '../utils/toAdminUserAnswer.ts'
import { toUserAnswer } from '../utils/toUserAnswer.ts'

type IdParams = { id: string }

export async function apply(req: Request, res: Response) {
  const user = await requestVerification(getCurrentUser(req))
  res.json({ user: toUserAnswer(user) })
}

export async function review(
  req: Request<IdParams, unknown, VerificationReviewData>,
  res: Response,
) {
  const user = await reviewVerification(req.params.id, req.body)
  res.json({ user: toAdminUserAnswer(user) })
}
