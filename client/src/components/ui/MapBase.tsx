import type { Pin } from '@zfw/shared'
import {
  AttributionControl,
  MapContainer,
  type MapContainerProps,
  TileLayer,
} from 'react-leaflet'
import { MAX_ZOOM } from '../../utils/spreadPins.ts'
import './MapBase.css'

type MapBaseProps = Omit<MapContainerProps, 'center'> & {
  // Where the map starts, or Sarajevo without it
  start?: Pin
}

const SARAJEVO: Pin = { latitude: 43.8563, longitude: 18.4131 }
const CITY_ZOOM = 13
const STREET_ZOOM = 16

// The OpenStreetMap map with its required credit, for every page that shows a map. It loads
// Leaflet, so only components that are loaded with lazy() may import it. It fills the
// MapFrame around it.
function MapBase({ start, children, ...props }: MapBaseProps) {
  const { latitude, longitude } = start ?? SARAJEVO

  return (
    <MapContainer
      center={[latitude, longitude]}
      zoom={start ? STREET_ZOOM : CITY_ZOOM}
      // The mouse wheel scrolls the page.
      scrollWheelZoom={false}
      attributionControl={false}
      {...props}
      className="h-full rounded-[7px] bg-ps-900 font-sans"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={MAX_ZOOM}
        attribution='© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
      />
      <AttributionControl prefix={false} />
      {children}
    </MapContainer>
  )
}

export default MapBase
