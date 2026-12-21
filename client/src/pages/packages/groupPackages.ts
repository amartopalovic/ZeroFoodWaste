import type { Pin } from '@zfw/shared'
import type { Package } from '../../hooks/usePackages.ts'

// Identical packages, shown as one card. All of them look the same, so the first one stands
// for the group.
export type PackageGroup = {
  item: Package
  count: number
}

// A business with its available packages, shown as one pin.
export type Business = {
  id: string
  name: string
  address?: string
  pin: Pin
  groups: PackageGroup[]
  count: number
}

// Both functions keep the order of the packages, which is by deadline or distance.

export function groupIdentical(packages: Package[]): PackageGroup[] {
  const groups = new Map<string, PackageGroup>()
  for (const item of packages) {
    const key = JSON.stringify([
      item.donatorId,
      item.pickupPin,
      item.sponsored,
      item.title,
      item.description,
      item.category,
      item.priceType,
      item.price,
      item.pickupUntil,
    ])
    const group = groups.get(key)
    if (group) group.count++
    else groups.set(key, { item, count: 1 })
  }
  return [...groups.values()]
}

export function groupByBusiness(packages: Package[]): Business[] {
  const byDonator = new Map<string, Package[]>()
  for (const item of packages) {
    const key = JSON.stringify([item.donatorId, item.pickupPin])
    const items = byDonator.get(key)
    if (items) items.push(item)
    else byDonator.set(key, [item])
  }
  return [...byDonator].map(([id, items]) => {
    // Every package holds the details from when it was posted. The newest ones count.
    const newest = items.reduce((a, b) => (b.createdAt > a.createdAt ? b : a))
    return {
      id,
      name: newest.businessName,
      address: newest.address,
      pin: newest.pickupPin,
      groups: groupIdentical(items),
      count: items.length,
    }
  })
}
