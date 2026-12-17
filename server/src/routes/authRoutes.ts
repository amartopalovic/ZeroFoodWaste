import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '@zfw/shared'
import { Router } from 'express'
import {
  forgotPassword,
  login,
  logout,
  me,
  resetPassword,
  signup,
} from '../controllers/authController.ts'
import { loginLimiter } from '../middleware/loginLimiter.ts'
import { resetLinkLimiter } from '../middleware/resetLinkLimiter.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody } from '../validators/validateBody.ts'

const authRoutes = Router()

authRoutes.post('/signup', validateBody(signupSchema), signup)
authRoutes.post('/login', loginLimiter, validateBody(loginSchema), login)
authRoutes.post('/logout', requireAuth, logout)
authRoutes.get('/me', requireAuth, me)
authRoutes.post(
  '/forgot-password',
  resetLinkLimiter,
  validateBody(forgotPasswordSchema),
  forgotPassword,
)
authRoutes.post(
  '/reset-password',
  validateBody(resetPasswordSchema),
  resetPassword,
)

export default authRoutes
