import type { PackageStatus, Receipt } from '@zfw/shared'
import type { DonationDocument } from '../models/Donation.ts'

const COLLECTED: PackageStatus[] = ['pickedUp', 'inDelivery', 'delivered']
const NOT_COLLECTED: PackageStatus[] = ['cancelled', 'expired']

// The one shape in which a receipt is sent to the client. A sponsorship follows its
// package: collected, refunded when the package can no longer be collected or was
// removed before that, and sponsored until then (19).
export function toReceiptAnswer(
  donation: DonationDocument,
  packageStatus?: PackageStatus,
): Receipt {
  return {
    id: donation.id as string,
    title: donation.title,
    amount: donation.amount,
    date: donation.createdAt.toISOString(),
    status: getStatus(donation, packageStatus),
  }
}

function getStatus(
  { packageId, collected }: DonationDocument,
  packageStatus?: PackageStatus,
): Receipt['status'] {
  if (!packageId) return 'Contributed'
  if (collected || (packageStatus && COLLECTED.includes(packageStatus))) {
    return 'Collected'
  }
  if (!packageStatus || NOT_COLLECTED.includes(packageStatus)) {
    return 'Refunded'
  }
  return 'Sponsored'
}
