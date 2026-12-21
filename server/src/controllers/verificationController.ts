import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import {
  requestVerification,
  reviewVerification,
} from '../services/verificationService.ts'
import { toUserAnswer } from '../utils/toUserAnswer.ts'
import { toAdminUserAnswer } from '../utils/toAdminUserAnswer.ts'

export async function apply(req: Request, res: Response) {
  res.json({
    user: toUserAnswer(await requestVerification(getCurrentUser(req))),
  })
}
export async function review(req: Request<{ id: string }>, res: Response) {
  res.json({
    user: toAdminUserAnswer(await reviewVerification(req.params.id, req.body)),
  })
}
