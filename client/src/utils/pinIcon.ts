import { divIcon } from 'leaflet'

// Tailwind classes
const orangePin = {
  fill: 'text-ps-500',
  outline: 'stroke-ps-950',
  labelPlace: 'bottom-full mb-0.5',
}
// Its label is below it, so that both can be read when a package is delivered next door.
const darkPin = {
  fill: 'text-ps-950',
  outline: 'stroke-ps-200',
  labelPlace: 'top-full mt-0.5',
}

// The pin of every map. It is drawn here instead of using Leaflet's marker image, so that it
// takes the theme's colours. The content is SVG, placed around the point 18, 18. Leaflet
// inserts it as HTML, so it must never hold text that a user wrote.
export function createPinIcon(
  content: string,
  // Next to the pin. Like the content, only fixed text.
  label = '',
  { fill, outline, labelPlace } = orangePin,
) {
  return divIcon({
    className: fill,
    iconSize: [36, 47],
    // The tip of the pin marks the place.
    iconAnchor: [18, 46],
    popupAnchor: [0, -42],
    html: `<svg viewBox="0 0 36 47" fill="currentColor" aria-hidden="true">
      <path class="${outline}" stroke-width="1.5" d="M18 1C8.6 1 1 8.6 1 18c0 12 17 28 17 28s17-16 17-28C35 8.6 27.4 1 18 1Z"/>
      ${content}
    </svg>${label && `<span class="absolute ${labelPlace} left-1/2 -translate-x-1/2 rounded-md border border-ps-950 bg-ps-200 px-1.5 text-[13px] leading-[1.4] font-semibold whitespace-nowrap text-ps-950">${label}</span>`}`,
  })
}

export const pinDot = '<circle class="fill-ps-950" cx="18" cy="18" r="6"/>'

// The pin without a number, for a map with one place
export const dotPinIcon = createPinIcon(pinDot)

// The pin of a place where a package must be delivered: dark, with a house
export function createDeliveryPinIcon(label?: string) {
  return createPinIcon(
    '<path class="fill-ps-200" d="M18 8.5 8 17.5h2.8V26h5v-5.5h4.4V26h5v-8.5H28Z"/>',
    label,
    darkPin,
  )
}
