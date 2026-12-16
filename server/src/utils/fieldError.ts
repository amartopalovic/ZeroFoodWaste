import { ZodError } from 'zod'

// An error about one field that only the server can find, such as a wrong current password.
// It is answered in the same form as the errors of the shared rules.
export function fieldError(field: string, message: string) {
  return new ZodError([
    { code: 'custom', path: [field], message, input: undefined },
  ])
}
