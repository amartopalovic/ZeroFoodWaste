import templateRoutes from './routes/templateRoutes.ts'
import donationRoutes from './routes/donationRoutes.ts'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { errorHandler } from './middleware/errorHandler.ts'
import { notFound } from './middleware/notFound.ts'
import adminRoutes from './routes/adminRoutes.ts'
import authRoutes from './routes/authRoutes.ts'
import healthRoutes from './routes/healthRoutes.ts'
import deliveryRoutes from './routes/deliveryRoutes.ts'
import notificationRoutes from './routes/notificationRoutes.ts'
import packageRoutes from './routes/packageRoutes.ts'
import reservationRoutes from './routes/reservationRoutes.ts'
import userRoutes from './routes/userRoutes.ts'

const app = express()

app.use(helmet())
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

// These two stay last: unknown addresses first, then every error.
app.use('/api', notFound)
app.use(errorHandler)

export default app
