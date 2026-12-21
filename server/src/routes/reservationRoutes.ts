import { requireVerified } from '../middleware/requireVerified.ts'
import { pickupCodeSchema } from '@zfw/shared'
import { Router } from 'express'
import * as deliveryController from '../controllers/deliveryController.ts'
import * as reservationController from '../controllers/reservationController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { validateBody } from '../validators/validateBody.ts'

const reservationRoutes = Router()

reservationRoutes.use(requireAuth)

reservationRoutes.get(
  '/mine',
  requireRole('recipient'),
  reservationController.listMine,
)
// The service checks that the reservation belongs to the user.
reservationRoutes.post(
  '/:id/cancel',
  requireRole('recipient'),
  reservationController.cancel,
)
reservationRoutes.post(
  '/:id/confirm-pickup',
  requireRole('donator'),
  validateBody(pickupCodeSchema),
  reservationController.confirmPickup,
)

reservationRoutes.post(
  '/:id/accept-delivery',
  requireRole('volunteer'),
  requireVerified,
  deliveryController.accept,
)
// For these two the service checks that the delivery belongs to the user.
reservationRoutes.post(
  '/:id/give-up-delivery',
  requireRole('volunteer'),
  requireVerified,
  deliveryController.giveUp,
)
reservationRoutes.post(
  '/:id/delivered',
  requireRole('volunteer'),
  requireVerified,
  deliveryController.setDelivered,
)

export default reservationRoutes
