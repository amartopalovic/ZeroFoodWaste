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

const checkedNameMessage = 'Enter the name you checked on the photo ID.'

// What the admin decides about a volunteer's verification (18). An approval names the
// account name that was checked against the photo ID, which must still be the current one.
export const verificationReviewSchema = z.discriminatedUnion(
  'action',
  [
    z.object({
      action: z.literal('approve'),
      checkedName: z.string(checkedNameMessage).min(1, checkedNameMessage),
    }),
    z.object({ action: z.enum(['reject', 'suspend', 'reopen']) }),
  ],
  'Choose approve, reject, suspend or reopen.',
)

export type VerificationReviewData = z.infer<typeof verificationReviewSchema>
