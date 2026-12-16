import type { PackageCategory, PackageStatus, PriceType } from '@zfw/shared'

export const categoryLabels: Record<PackageCategory, string> = {
  bakery: 'Bakery',
  meals: 'Meals',
  groceries: 'Groceries',
  other: 'Other',
}

// The steps of a package that goes well. Cancelled and expired are not steps.
export type ProgressStatus = Exclude<PackageStatus, 'cancelled' | 'expired'>

export const statusLabels: Record<ProgressStatus, string> = {
  announced: 'Announced',
  reserved: 'Reserved',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  pickedUp: 'Picked up',
  inDelivery: 'In delivery',
  delivered: 'Delivered',
}

export function formatPrice(item: { priceType: PriceType; price: number }) {
  return item.priceType === 'free' ? 'Free' : `${item.price.toFixed(2)} KM`
}

// British English writes times in the 24-hour form.
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
})

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
})

// In the visitor's own time zone. A deadline is at most 24 hours ahead, so a later day is
// always tomorrow. An earlier day, of an older package, is written as a date.
export function formatDeadline(pickupUntil: string) {
  const deadline = new Date(pickupUntil)
  const now = new Date()
  let day = ''
  if (deadline.toDateString() !== now.toDateString()) {
    day = deadline > now ? 'tomorrow ' : `${dateFormat.format(deadline)} `
  }
  return `Pick up until ${day}${timeFormat.format(deadline)}`
}
