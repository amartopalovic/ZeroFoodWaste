import { z } from 'zod'

export const ROLES = ['admin', 'donator', 'recipient', 'volunteer'] as const

export type Role = (typeof ROLES)[number]

export const roleSchema = z.enum(ROLES)
