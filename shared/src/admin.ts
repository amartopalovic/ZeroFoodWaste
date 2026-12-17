import { z } from 'zod'
import { PACKAGE_STATUSES } from './packages.ts'
import { type Role, ROLES } from './roles.ts'

// Rules for the query of the admin's lists.

const pageMessage = 'The page must be a whole number from 1.'
const searchMessage = 'The search can have at most 200 characters.'

const listQuerySchema = z.object({
  search: z.string(searchMessage).trim().max(200, searchMessage).default(''),
  page: z.coerce
    .number(pageMessage)
    .int(pageMessage)
    .min(1, pageMessage)
    .default(1),
})

export const userListQuerySchema = listQuerySchema.extend({
  role: z.enum(ROLES, 'This role does not exist.').optional(),
})

export type UserListQuery = z.infer<typeof userListQuerySchema>

export const packageListQuerySchema = listQuerySchema.extend({
  status: z.enum(PACKAGE_STATUSES, 'This status does not exist.').optional(),
})

export type PackageListQuery = z.infer<typeof packageListQuerySchema>

// How many in all, and how many of them in the last 7 days
type Count = { total: number; last7Days: number }

// The answer of GET /api/admin/stats
export type Statistics = {
  users: Record<Exclude<Role, 'admin'>, Count>
  packages: Record<
    'posted' | 'collected' | 'delivered' | 'expired' | 'cancelled',
    Count
  >
}
