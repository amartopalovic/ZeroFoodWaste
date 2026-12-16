import { loginSchema, signupSchema } from '@zfw/shared'
import { Router } from 'express'
import { login, logout, me, signup } from '../controllers/authController.ts'
import { loginLimiter } from '../middleware/loginLimiter.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody } from '../validators/validateBody.ts'

const authRoutes = Router()

authRoutes.post('/signup', validateBody(signupSchema), signup)
authRoutes.post('/login', loginLimiter, validateBody(loginSchema), login)
authRoutes.post('/logout', requireAuth, logout)
authRoutes.get('/me', requireAuth, me)

export default authRoutes
