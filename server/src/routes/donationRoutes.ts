import { contributionSchema } from '@zfw/shared'
import { Router } from 'express'
import * as donationController from '../controllers/donationController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { requireVerified } from '../middleware/requireVerified.ts'
import { validateBody } from '../validators/validateBody.ts'

const donationRoutes = Router()

donationRoutes.use(requireAuth)

donationRoutes.get('/', donationController.list)
// The service refuses a sponsorship by the admin.
donationRoutes.post(
  '/',
  validateBody(contributionSchema),
  donationController.pay,
)
donationRoutes.post(
  '/claims/:id',
  requireRole('volunteer'),
  requireVerified,
  donationController.claim,
)

export default donationRoutes
