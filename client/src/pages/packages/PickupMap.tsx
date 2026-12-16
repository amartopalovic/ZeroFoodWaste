import type { Pin } from '@zfw/shared'
import { Marker } from 'react-leaflet'
import MapBase from '../../components/ui/MapBase.tsx'
import { dotPinIcon } from '../../utils/pinIcon.ts'

// Shows one place. The map cannot be moved, and zooming keeps the pin in the middle.
function PickupMap({ pin }: { pin: Pin }) {
  return (
    <MapBase
      start={pin}
      dragging={false}
      // The arrow keys would move the map, and Shift with the mouse as well.
      keyboard={false}
      boxZoom={false}
      doubleClickZoom="center"
      touchZoom="center"
    >
      <Marker
        position={[pin.latitude, pin.longitude]}
        icon={dotPinIcon}
        interactive={false}
        keyboard={false}
      />
    </MapBase>
  )
}

export default PickupMap
