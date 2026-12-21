import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import * as templates from '../controllers/templateController.ts'
const routes = Router()
routes.use(requireAuth, requireRole('donator'))
routes.get('/', templates.list)
routes.post('/', templates.save)
routes.delete('/:id', templates.remove)
export default routes
