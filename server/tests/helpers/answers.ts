import type { Response } from 'supertest'
import { expect } from 'vitest'

// Every answer about a user goes through here, so none of them can contain a password
// hash, or the hash or expiry of a reset link.
export function withoutHash(response: Response) {
  const answer = response.text + JSON.stringify(response.headers)
  expect(answer).not.toContain('passwordHash')
  expect(answer).not.toContain('resetToken')
  expect(answer).not.toMatch(/\$2[aby]\$/)
  return response
}

// The whole Set-Cookie line, including the options.
export function cookieLine(response: Response) {
  return response.get('Set-Cookie')?.[0] ?? ''
}

// Only the part that a browser sends back: token=...
export function cookieFrom(response: Response) {
  return cookieLine(response).split(';')[0] ?? ''
}
