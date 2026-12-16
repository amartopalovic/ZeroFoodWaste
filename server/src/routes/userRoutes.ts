import { accountDeletionSchema, passwordChangeSchema } from '@zfw/shared'
import { Router } from 'express'
import {
  changeMyPassword,
  deleteMe,
  updateMe,
} from '../controllers/userController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { validateBody } from '../validators/validateBody.ts'
import { validateProfile } from '../validators/validateProfile.ts'

const userRoutes = Router()

userRoutes.patch('/me', requireAuth, validateProfile, updateMe)
userRoutes.patch(
  '/me/password',
  requireAuth,
  validateBody(passwordChangeSchema),
  changeMyPassword,
)
userRoutes.delete(
  '/me',
  requireAuth,
  // Everyone except the admin, who cannot delete their own account.
  requireRole('donator', 'recipient', 'volunteer'),
  validateBody(accountDeletionSchema),
  deleteMe,
)

export default userRoutes
