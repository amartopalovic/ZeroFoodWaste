import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { requireVerified } from '../middleware/requireVerified.ts'
import * as donations from '../controllers/donationController.ts'

const routes = Router()
routes.use(requireAuth)
routes.get('/', donations.list)
routes.post('/', donations.pay)
routes.post(
  '/claims/:id',
  requireRole('volunteer'),
  requireVerified,
  donations.claim,
)
export default routes
