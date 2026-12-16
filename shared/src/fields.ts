import { z } from 'zod'

// Rules for single fields that several forms share.

export const nameSchema = z
  .string('Enter your name.')
  .trim()
  .min(2, 'Your name must have at least 2 characters.')
  .max(80, 'Your name can have at most 80 characters.')

export function requiredName(what: string) {
  const message = `Enter the name of your ${what}.`
  return z
    .string(message)
    .trim()
    .min(1, message)
    .max(120, `The name of your ${what} can have at most 120 characters.`)
}

// bcrypt reads at most 72 bytes of a password. Letters such as č take more than one byte.
const MAX_PASSWORD_BYTES = 72

function countBytes(text: string) {
  let bytes = 0
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

export const newPasswordSchema = z
  .string('Enter a password.')
  .min(8, 'The password must have at least 8 characters.')
  .refine(
    (password) => countBytes(password) <= MAX_PASSWORD_BYTES,
    'The password can have at most 72 characters. Letters such as č count as two.',
  )
  .regex(/[0-9]/, 'The password must contain at least one number.')
  .regex(/\p{Lu}/u, 'The password must contain at least one capital letter.')
