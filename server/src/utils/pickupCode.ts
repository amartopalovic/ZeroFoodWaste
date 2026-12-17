import { randomInt } from 'node:crypto'

// Four random digits, as text. A code that replaces another one is never the same.
export function createPickupCode(previous?: string): string {
  const code = String(randomInt(10_000)).padStart(4, '0')
  return code === previous ? createPickupCode(previous) : code
}
