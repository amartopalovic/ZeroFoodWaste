import { fileURLToPath } from 'node:url'
import templateRoutes from './routes/templateRoutes.ts'
import donationRoutes from './routes/donationRoutes.ts'
import cookieParser from 'cookie-parser'
import express from 'express'
import { config } from './config/config.ts'
import { errorHandler } from './middleware/errorHandler.ts'
import { notFound } from './middleware/notFound.ts'
import { securityHeaders } from './middleware/securityHeaders.ts'
import { serveWebsite } from './middleware/serveWebsite.ts'
import adminRoutes from './routes/adminRoutes.ts'
import authRoutes from './routes/authRoutes.ts'
import healthRoutes from './routes/healthRoutes.ts'
import deliveryRoutes from './routes/deliveryRoutes.ts'
import notificationRoutes from './routes/notificationRoutes.ts'
import packageRoutes from './routes/packageRoutes.ts'
import reservationRoutes from './routes/reservationRoutes.ts'
import userRoutes from './routes/userRoutes.ts'

const RENDER_PROXIES = 3
const BUILT_WEBSITE = fileURLToPath(
  new URL('../../client/dist', import.meta.url),
)

// In production the server also serves the website. In development Vite does. The tests pass
// their own options.
export function createApp({
  production = config.nodeEnv === 'production',
  googleMaps = config.googleMaps,
  websiteFolder = BUILT_WEBSITE,
} = {}) {
  const app = express()

  // Render adds three addresses to X-Forwarded-For: the visitor, Cloudflare and its own
  // balancer. Counting from the end gives the visitor and ignores whatever they sent themselves.
  if (production) app.set('trust proxy', RENDER_PROXIES)

  app.use(securityHeaders(googleMaps))
  app.use(express.json())
  app.use(cookieParser())

  app.use('/api/donations', donationRoutes)
  app.use('/api/templates', templateRoutes)
  app.use('/api/health', healthRoutes)
  app.use('/api/auth', authRoutes)
  app.use('/api/users', userRoutes)
  app.use('/api/packages', packageRoutes)
  app.use('/api/reservations', reservationRoutes)
  app.use('/api/deliveries', deliveryRoutes)
  app.use('/api/notifications', notificationRoutes)
  app.use('/api/admin', adminRoutes)

  // These stay last: unknown /api addresses, then the website, then every error.
  app.use('/api', notFound)
  if (production) app.use(serveWebsite(websiteFolder))
  app.use(errorHandler)

  return app
}

export default createApp()
