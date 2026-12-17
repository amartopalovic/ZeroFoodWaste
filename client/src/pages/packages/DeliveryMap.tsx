import type { Pin } from '@zfw/shared'
import { useEffect } from 'react'
import { Marker, useMap } from 'react-leaflet'
import MapBase from '../../components/ui/MapBase.tsx'
import {
  createDeliveryPinIcon,
  createPinIcon,
  moveIcon,
  pinDot,
} from '../../utils/pinIcon.ts'
import { spreadPins } from '../../utils/spreadPins.ts'

type DeliveryMapProps = {
  pickupPin: Pin
  deliveryPin: Pin
}

const pickupIcon = createPinIcon(pinDot, 'Pickup')
const deliveryIcon = createDeliveryPinIcon('Deliver to')

// Where a volunteer collects the package and where they bring it
function DeliveryMap({ pickupPin, deliveryPin }: DeliveryMapProps) {
  const offsets = spreadPins([
    { id: 'from', pin: pickupPin },
    { id: 'to', pin: deliveryPin },
  ])

  return (
    <MapBase>
      <ShowBothPins pickupPin={pickupPin} deliveryPin={deliveryPin} />
      <Marker
        position={[pickupPin.latitude, pickupPin.longitude]}
        icon={moveIcon(pickupIcon, offsets.get('from'))}
        interactive={false}
        keyboard={false}
      />
      <Marker
        position={[deliveryPin.latitude, deliveryPin.longitude]}
        icon={moveIcon(deliveryIcon, offsets.get('to'))}
        interactive={false}
        keyboard={false}
      />
    </MapBase>
  )
}

// Only at the start. After that the volunteer may move the map.
function ShowBothPins({ pickupPin, deliveryPin }: DeliveryMapProps) {
  const map = useMap()
  // As numbers, so that loading the same places again does not move the map back.
  const { latitude: pickupLat, longitude: pickupLng } = pickupPin
  const { latitude: deliveryLat, longitude: deliveryLng } = deliveryPin

  useEffect(() => {
    map.fitBounds(
      [
        [pickupLat, pickupLng],
        [deliveryLat, deliveryLng],
      ],
      {
        // Room for the pins and their labels
        paddingTopLeft: [50, 80],
        paddingBottomRight: [50, 40],
        maxZoom: 17,
        animate: false,
      },
    )
  }, [map, pickupLat, pickupLng, deliveryLat, deliveryLng])

  return null
}

export default DeliveryMap
