import {
  packageEditSchema,
  packagePostSchema,
  packageStatusSchema,
  reservationSchema,
} from '@zfw/shared'
import { Router } from 'express'
import * as packageController from '../controllers/packageController.ts'
import * as reservationController from '../controllers/reservationController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { validateBody } from '../validators/validateBody.ts'

const packageRoutes = Router()

packageRoutes.use(requireAuth)

packageRoutes.get('/', packageController.list)
packageRoutes.post(
  '/',
  requireRole('donator'),
  validateBody(packagePostSchema),
  packageController.post,
)
// Before /:id, which would otherwise read "mine" as an id.
packageRoutes.get('/mine', requireRole('donator'), packageController.listMine)
packageRoutes.get('/:id', packageController.getOne)
// The service checks that a donator is the owner.
packageRoutes.patch(
  '/:id',
  requireRole('donator', 'admin'),
  validateBody(packageEditSchema),
  packageController.edit,
)
packageRoutes.post(
  '/:id/cancel',
  requireRole('donator', 'admin'),
  packageController.cancel,
)

packageRoutes.patch(
  '/:id/status',
  requireRole('donator'),
  validateBody(packageStatusSchema),
  reservationController.setPackageStatus,
)
packageRoutes.post(
  '/:id/reservation',
  requireRole('recipient'),
  validateBody(reservationSchema),
  reservationController.reserve,
)

export default packageRoutes
