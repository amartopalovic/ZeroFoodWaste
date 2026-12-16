import type { Pin } from '@zfw/shared'

// Pins travel as latitude and longitude, and are stored as a GeoJSON point, where the
// longitude comes first. Only these two functions know about the order.
export function toPoint({ latitude, longitude }: Pin) {
  return { type: 'Point' as const, coordinates: [longitude, latitude] }
}

export function toPin(
  point: { coordinates: number[] } | null | undefined,
): Pin | undefined {
  const [longitude, latitude] = point?.coordinates ?? []
  if (longitude === undefined || latitude === undefined) return undefined
  return { latitude, longitude }
}
