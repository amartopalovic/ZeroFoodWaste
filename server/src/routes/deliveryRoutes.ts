import { Router } from 'express'
import * as deliveryController from '../controllers/deliveryController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { requireVerified } from '../middleware/requireVerified.ts'

const deliveryRoutes = Router()

deliveryRoutes.use(requireAuth, requireRole('volunteer'))

deliveryRoutes.get('/open', requireVerified, deliveryController.listOpen)
// Without the verification, the service answers only with a package in delivery.
deliveryRoutes.get('/mine', deliveryController.listMine)

export default deliveryRoutes
