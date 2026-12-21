import { z } from 'zod'

export const contributionSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('meal'),
    packageId: z.string().regex(/^[a-f0-9]{24}$/),
    amount: z.number().int().positive().max(1000),
  }),
  z.object({
    kind: z.literal('fund'),
    amount: z.number().int().min(100).max(100000).multipleOf(100),
  }),
])
export type Contribution = z.infer<typeof contributionSchema>
export const DELIVERY_CREDIT = 100
export type Receipt = {
  id: string
  title: string
  amount: number
  date: string
  status: 'Sponsored' | 'Collected' | 'Refunded' | 'Contributed'
}
export type DonationSummary = {
  receipts: Receipt[]
  available: number
  credits: number
  eligible: string[]
}
