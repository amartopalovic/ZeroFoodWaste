import { mealTemplateSchema } from '@zfw/shared'
import { Router } from 'express'
import * as templateController from '../controllers/templateController.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { requireRole } from '../middleware/requireRole.ts'
import { validateBody } from '../validators/validateBody.ts'

const templateRoutes = Router()

templateRoutes.use(requireAuth, requireRole('donator'))

templateRoutes.get('/', templateController.list)
templateRoutes.post(
  '/',
  validateBody(mealTemplateSchema),
  templateController.save,
)
// The service checks that the template belongs to the user.
templateRoutes.delete('/:id', templateController.remove)

export default templateRoutes
