import type { Pin } from '@zfw/shared'
import { CRS, latLng } from 'leaflet'
import { PIN_HEIGHT, PIN_WIDTH } from './pinIcon.ts'

// The closest zoom of OpenStreetMap
export const MAX_ZOOM = 19

// Between the middles of two pins that stand side by side
const STEP = PIN_WIDTH + 2

type Place = { id: string; pin: Pin }

// Pins that still cover each other at the closest zoom count as pins at the same place, and
// stand side by side. Answers how many pixels each of those moves to the side, by its id.
// The others are left out, because they stay exactly on their place.
export function spreadPins(places: Place[]) {
  const offsets = new Map<string, number>()
  for (const group of groupSamePlace(places)) {
    if (group.length === 1) continue
    // From west to east, so that moving them never brings two closer together. The id keeps
    // the order the same when the list is loaded again.
    group.sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : 1))
    group.forEach(({ id }, index) =>
      offsets.set(id, (index - (group.length - 1) / 2) * STEP),
    )
  }
  return offsets
}

// A pin also joins a group when it covers only one pin of it.
function groupSamePlace(places: Place[]) {
  let rest = places.map(({ id, pin }) => {
    const { x, y } = CRS.EPSG3857.latLngToPoint(
      latLng(pin.latitude, pin.longitude),
      MAX_ZOOM,
    )
    return { id, x, y }
  })
  const groups: (typeof rest)[] = []
  while (rest.length > 0) {
    const group = rest.splice(0, 1)
    // The loop also reaches the pins that it adds.
    for (const a of group) {
      const isCovered = (b: typeof a) =>
        Math.abs(a.x - b.x) < PIN_WIDTH && Math.abs(a.y - b.y) < PIN_HEIGHT
      group.push(...rest.filter(isCovered))
      rest = rest.filter((b) => !isCovered(b))
    }
    groups.push(group)
  }
  return groups
}
