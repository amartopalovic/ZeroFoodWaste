import { z } from 'zod'
import { ROLES } from './roles.ts'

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
