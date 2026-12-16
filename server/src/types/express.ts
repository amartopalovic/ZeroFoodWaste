import type { UserDocument } from '../models/User.ts'

declare module 'express-serve-static-core' {
  interface Request {
    // Set by the requireAuth middleware. Read it with getCurrentUser(req).
    user?: UserDocument
  }
}
