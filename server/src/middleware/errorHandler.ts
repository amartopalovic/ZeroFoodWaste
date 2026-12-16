import { STATUS_CODES } from 'node:http'
import type { ErrorRequestHandler } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../utils/AppError.ts'

// Express marks errors caused by a bad request, such as a broken JSON body, with a 4xx status.
function getRequestErrorStatus(error: unknown) {
  if (!(error instanceof Error) || !('status' in error)) return undefined
  const { status } = error
  return typeof status === 'number' && status >= 400 && status < 500
    ? status
    : undefined
}

// Every error ends here. Express recognises an error handler by its four parameters.
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  // The answer is already on its way, so only Express can still close the connection.
  if (res.headersSent) {
    next(error)
    return
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message })
    return
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      message: 'Some fields are not valid.',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return
  }

  const requestErrorStatus = getRequestErrorStatus(error)
  if (requestErrorStatus !== undefined) {
    const message =
      error.type === 'entity.parse.failed'
        ? 'The request body is not valid JSON.'
        : (STATUS_CODES[requestErrorStatus] ?? 'Bad Request')
    res.status(requestErrorStatus).json({ message })
    return
  }

  console.error(error)
  res.status(500).json({ message: 'Something went wrong on the server.' })
}
