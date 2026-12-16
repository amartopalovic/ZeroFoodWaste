import type { RequestHandler } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import type { z } from 'zod'

// Checks the request body with a Zod schema. The controller receives the cleaned data,
// and a ZodError goes to the central error handler.
export function validateBody<Schema extends z.ZodType>(
  schema: Schema,
): RequestHandler<ParamsDictionary, unknown, z.infer<Schema>> {
  return (req, _res, next) => {
    req.body = schema.parse(req.body ?? {})
    next()
  }
}
