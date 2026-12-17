import { Router } from 'express'
import * as adminController from '../controllers/adminController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'

const adminRoutes = Router()

adminRoutes.use(requireAuth, requireRole('admin'))

adminRoutes.get('/users', adminController.listUsers)
adminRoutes.patch('/users/:id', adminController.editUser)
adminRoutes.get('/packages', adminController.listPackages)
adminRoutes.delete('/packages/:id', adminController.removePackage)
adminRoutes.get('/stats', adminController.showStatistics)

export default adminRoutes
