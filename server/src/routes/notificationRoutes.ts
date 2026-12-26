import { Router } from 'express'
import * as notificationController from '../controllers/notificationController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'

const notificationRoutes = Router()

notificationRoutes.use(requireAuth)

// The service finds only the user's own notifications.
notificationRoutes.get('/', notificationController.list)
notificationRoutes.patch('/read-all', notificationController.markAllAsRead)
notificationRoutes.patch('/:id/read', notificationController.markAsRead)
notificationRoutes.delete('/', notificationController.removeAll)
notificationRoutes.delete('/:id', notificationController.remove)

export default notificationRoutes
