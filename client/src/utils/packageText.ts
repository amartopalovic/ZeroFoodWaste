import type { PackageCategory, PackageStatus, PriceType } from '@zfw/shared'

export const categoryLabels: Record<PackageCategory, string> = {
  bakery: 'Bakery',
  meals: 'Meals',
  groceries: 'Groceries',
  other: 'Other',
}

// The steps of a package that goes well. Cancelled and expired are not steps.
export type ProgressStatus = Exclude<PackageStatus, 'cancelled' | 'expired'>

export const statusLabels: Record<PackageStatus, string> = {
  announced: 'Announced',
  reserved: 'Reserved',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  pickedUp: 'Picked up',
  inDelivery: 'In delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  expired: 'Expired',
}

export function formatPrice(item: {
  priceType: PriceType
  price: number
  sponsored?: boolean
}) {
  if (item.sponsored) return 'Free · Sponsored'
  return item.priceType === 'free' ? 'Free' : `${item.price.toFixed(2)} KM`
}

// Who pays what when a volunteer delivers a priced package, as the recipient reads it
export function getDeliveryPayment(item: {
  priceType: PriceType
  price: number
}) {
  return `A volunteer pays ${formatPrice(item)} at the counter. You pay them back on delivery.`
}

// The same, as the volunteer reads it
export function getVolunteerPayment(item: {
  priceType: PriceType
  price: number
}) {
  return `You pay ${formatPrice(item)} at the counter. The recipient pays you back on delivery.`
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

// For example 17 December
export function formatDate(date: string) {
  return dateFormat.format(new Date(date))
}

const fullDateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' })

// For example 17 December 2026, for a day that can be years ago
export function formatFullDate(date: string) {
  return fullDateFormat.format(new Date(date))
}

// For example 17 December, 14:05, in the visitor's own time zone
export function formatDateTime(date: string) {
  return `${formatDate(date)}, ${timeFormat.format(new Date(date))}`
}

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

// An announced package that nobody reserved in time. The server marks it as expired later.
export function isPastDeadline(item: {
  status: PackageStatus
  pickupUntil: string
}) {
  return item.status === 'announced' && new Date(item.pickupUntil) <= new Date()
}

// For a link that calls the number. Phones cannot dial the "(0)" in +387 (0)33 111 222.
export function toPhoneLink(phone: string) {
  const number = phone.startsWith('+') ? phone.replace('(0)', '') : phone
  return `tel:${number.replace(/[^+0-9]/g, '')}`
}
