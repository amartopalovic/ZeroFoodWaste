import type { Pin } from '@zfw/shared'

const radians = (degrees: number) => (degrees * Math.PI) / 180

export function distanceKm(a: Pin, b: Pin) {
  const lat = radians(b.latitude - a.latitude)
  const lng = radians(b.longitude - a.longitude)
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(lng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)))
}

export function nearby<T extends { pickupPin: Pin }>(
  items: T[],
  origin: Pin | undefined,
  radius: number,
) {
  if (!origin) return items
  return items
    .map((item) => ({ item, km: distanceKm(origin, item.pickupPin) }))
    .filter(({ km }) => !radius || km <= radius)
    .sort((a, b) => a.km - b.km)
    .map(({ item }) => item)
}

export function directions(pin: Pin) {
  return (
    'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(pin.latitude + ',' + pin.longitude)
  )
}
