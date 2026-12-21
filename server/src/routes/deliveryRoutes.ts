import { requireVerified } from '../middleware/requireVerified.ts'
import { Router } from 'express'
import * as deliveryController from '../controllers/deliveryController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'

const deliveryRoutes = Router()

deliveryRoutes.use(requireAuth, requireRole('volunteer'), requireVerified)

deliveryRoutes.get('/open', deliveryController.listOpen)
deliveryRoutes.get('/mine', deliveryController.listMine)

export default deliveryRoutes
