import { z } from 'zod'

// Amounts are whole hundredths of a KM: 250 is 2.50 KM (21).

const packageMessage = 'Choose a package to sponsor.'
const mealAmountMessage =
  'The amount must be the price of the package, at most 10 KM.'
const fundAmountMessage = 'Enter a whole amount from 1 to 1,000 KM.'

// A simulated payment: the price of one package, or a gift to the volunteer fund
export const contributionSchema = z.discriminatedUnion(
  'kind',
  [
    z.object({
      kind: z.literal('meal'),
      packageId: z
        .string(packageMessage)
        .regex(/^[a-f0-9]{24}$/, packageMessage),
      amount: z
        .number(mealAmountMessage)
        .int(mealAmountMessage)
        .positive(mealAmountMessage)
        .max(1000, mealAmountMessage),
    }),
    z.object({
      kind: z.literal('fund'),
      amount: z
        .number(fundAmountMessage)
        .int(fundAmountMessage)
        .min(100, fundAmountMessage)
        .max(100000, fundAmountMessage)
        .multipleOf(100, fundAmountMessage),
    }),
  ],
  'Choose a package to sponsor or the volunteer fund.',
)

export type Contribution = z.infer<typeof contributionSchema>

// What a volunteer may claim from the fund for one completed delivery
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
