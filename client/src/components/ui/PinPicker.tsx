import type { Pin } from '@zfw/shared'
import { divIcon, type LatLng, type Marker as LeafletMarker } from 'leaflet'
import { useId } from 'react'
import {
  AttributionControl,
  MapContainer,
  Marker,
  TileLayer,
  useMapEvents,
} from 'react-leaflet'
import FieldError from './FieldError.tsx'

const SARAJEVO: Pin = { latitude: 43.8563, longitude: 18.4131 }
const CITY_ZOOM = 13
const STREET_ZOOM = 16

// Drawn here instead of Leaflet's marker image, so that it takes the theme's colours.
const pinIcon = divIcon({
  className: 'text-ps-500',
  iconSize: [36, 47],
  // The tip of the pin marks the place.
  iconAnchor: [18, 46],
  html: `<svg viewBox="0 0 36 47" fill="currentColor" aria-hidden="true">
    <path class="stroke-ps-950" stroke-width="1.5" d="M18 1C8.6 1 1 8.6 1 18c0 12 17 28 17 28s17-16 17-28C35 8.6 27.4 1 18 1Z"/>
    <circle class="fill-ps-950" cx="18" cy="18" r="6"/>
  </svg>`,
})

type PinPickerProps = {
  label: string
  value?: Pin
  onChange: (pin: Pin) => void
  error?: string
}

// A map on which a click places the pin and the pin can be dragged. The map starts at the
// pin, or at Sarajevo when there is none, and then stays where the user moves it.
function PinPicker({ label, value, onChange, error }: PinPickerProps) {
  const id = useId()
  const labelId = `${id}-label`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const start = value ?? SARAJEVO

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
    >
      <p
        id={labelId}
        className="mb-2 text-[16px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {label}
      </p>
      {/* isolate keeps Leaflet's own layers inside the map, below the navbar and its menu. */}
      <MapContainer
        center={[start.latitude, start.longitude]}
        zoom={value ? STREET_ZOOM : CITY_ZOOM}
        scrollWheelZoom={false}
        doubleClickZoom={false}
        attributionControl={false}
        className={`isolate h-80 rounded-lg border bg-ps-900 font-sans ${error ? 'border-danger' : 'border-ps-700'}`}
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
          attribution='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
        />
        <AttributionControl prefix={false} />
        <ClickToPlace onPlace={(place) => onChange(toPin(place))} />
        {value && (
          <Marker
            position={[value.latitude, value.longitude]}
            icon={pinIcon}
            title={label}
            draggable
            eventHandlers={{
              dragend: (event) =>
                onChange(toPin((event.target as LeafletMarker).getLatLng())),
            }}
          />
        )}
      </MapContainer>
      <p id={hintId} className="mt-2 text-[15px] leading-snug text-ps-200">
        Click on the map to place the pin. Drag the pin to move it.
      </p>
      <FieldError id={errorId} message={error} />
    </div>
  )
}

function ClickToPlace({ onPlace }: { onPlace: (place: LatLng) => void }) {
  useMapEvents({ click: (event) => onPlace(event.latlng) })
  return null
}

// The map repeats itself sideways, so a longitude can be beyond 180. wrap() brings it back.
function toPin(place: LatLng): Pin {
  const { lat, lng } = place.wrap()
  return { latitude: lat, longitude: lng }
}

export default PinPicker
