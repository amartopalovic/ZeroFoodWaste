import { divIcon } from 'leaflet'

// The pin of every map. It is drawn here instead of using Leaflet's marker image, so that it
// takes the theme's colours. The content is SVG, placed around the point 18, 18. Leaflet
// inserts it as HTML, so it must never hold text that a user wrote.
export function createPinIcon(content: string, label = '') {
  return divIcon({
    className: 'text-ps-500',
    iconSize: [36, 47],
    // The tip of the pin marks the place.
    iconAnchor: [18, 46],
    popupAnchor: [0, -42],
    html: `<svg viewBox="0 0 36 47" fill="currentColor" aria-hidden="true">
      <path class="stroke-ps-950" stroke-width="1.5" d="M18 1C8.6 1 1 8.6 1 18c0 12 17 28 17 28s17-16 17-28C35 8.6 27.4 1 18 1Z"/>
      ${content}
    </svg>${label}`,
  })
}

// The pin without a number, for a map with one place
export const dotPinIcon = createPinIcon(
  '<circle class="fill-ps-950" cx="18" cy="18" r="6"/>',
)
