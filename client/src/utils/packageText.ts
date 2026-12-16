import type { PackageCategory, PriceType } from '@zfw/shared'

export const categoryLabels: Record<PackageCategory, string> = {
  bakery: 'Bakery',
  meals: 'Meals',
  groceries: 'Groceries',
  other: 'Other',
}

export function formatPrice(item: { priceType: PriceType; price: number }) {
  return item.priceType === 'free' ? 'Free' : `${item.price.toFixed(2)} KM`
}

// British English writes times in the 24-hour form.
const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
})

// In the visitor's own time zone. A deadline is at most 24 hours ahead, so it is either today
// or tomorrow.
export function formatDeadline(pickupUntil: string) {
  const deadline = new Date(pickupUntil)
  const isToday = deadline.toDateString() === new Date().toDateString()
  return `Pick up until ${isToday ? '' : 'tomorrow '}${timeFormat.format(deadline)}`
}
