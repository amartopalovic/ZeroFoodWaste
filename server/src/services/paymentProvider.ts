import { randomUUID } from 'node:crypto'

// Amounts are integer hundredths of a KM. Only simulated authorizations settle locally.
export interface PaymentProvider {
  authorize(order: {
    amount: number
    currency: 'BAM'
    customerId: string
  }): Promise<{ provider: string; reference: string }>
}

export const payments: PaymentProvider = {
  async authorize() {
    return { provider: 'simulation', reference: randomUUID() }
  },
}
