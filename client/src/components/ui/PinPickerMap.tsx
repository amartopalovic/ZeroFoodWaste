import type { Pin } from '@zfw/shared'
import type { LatLng, Marker as LeafletMarker } from 'leaflet'
import { Marker, useMapEvents } from 'react-leaflet'
import { createPinIcon } from '../../utils/pinIcon.ts'
import MapBase from './MapBase.tsx'

const pinIcon = createPinIcon(
  '<circle class="fill-ps-950" cx="18" cy="18" r="6"/>',
)

type PinPickerMapProps = {
  label: string
  value?: Pin
  onChange: (pin: Pin) => void
}

// The map of PinPicker. It starts at the pin, or at Sarajevo when there is none, and then
// stays where the user moves it.
function PinPickerMap({ label, value, onChange }: PinPickerMapProps) {
  return (
    // A double click would also place the pin, so it does not zoom.
    <MapBase start={value} doubleClickZoom={false}>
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
    </MapBase>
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

export default PinPickerMap
