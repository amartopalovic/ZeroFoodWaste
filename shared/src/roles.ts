import { z } from 'zod'

export const ROLES = ['admin', 'donator', 'recipient', 'volunteer'] as const

export type Role = (typeof ROLES)[number]

export const roleSchema = z.enum(ROLES)

export const VERIFICATION_STATES = [
  'unverified',
  'pending',
  'verified',
  'rejected',
  'suspended',
] as const
export type VerificationStatus = (typeof VERIFICATION_STATES)[number]
