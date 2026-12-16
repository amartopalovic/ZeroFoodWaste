import type { RequestHandler } from 'express'
import { AppError } from '../utils/AppError.ts'

export const notFound: RequestHandler = () => {
  throw new AppError(404, 'This address does not exist.')
}
