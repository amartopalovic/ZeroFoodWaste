import type { DivIcon, Marker as LeafletMarker } from 'leaflet'
import type { Pin } from '@zfw/shared'
import { type ReactNode, useEffect, useMemo, useRef } from 'react'
import { Marker, Popup } from 'react-leaflet'
import { moveIcon } from '../../utils/pinIcon.ts'

type MapPinProps = {
  pin: Pin
  icon: DivIcon
  // How many pixels the pin moves to the side, when others are at the same place
  offset?: number
  // For screen readers
  label: string
  // What the box shows
  children: ReactNode
}

// A pin on the main map. A click opens its box.
function MapPin({ pin, icon, offset, label, children }: MapPinProps) {
  const marker = useRef<LeafletMarker>(null)
  const movedIcon = useMemo(() => moveIcon(icon, offset), [icon, offset])

  // React Leaflet has no prop for the label that follows later changes.
  useEffect(() => {
    marker.current?.getElement()?.setAttribute('aria-label', label)
  }, [label])

  // An open box follows its pin when a pin next to it comes or goes.
  useEffect(() => {
    marker.current?.getPopup()?.update()
  }, [offset])

  return (
    <Marker
      ref={marker}
      position={[pin.latitude, pin.longitude]}
      icon={movedIcon}
      riseOnHover
    >
      <Popup
        minWidth={220}
        maxWidth={260}
        className="[&_.leaflet-popup-close-button]:text-ps-200! [&_.leaflet-popup-content]:m-4 [&_.leaflet-popup-content]:text-[15px] [&_.leaflet-popup-content]:leading-snug [&_.leaflet-popup-content-wrapper]:rounded-lg [&_.leaflet-popup-content-wrapper]:bg-ps-950 [&_.leaflet-popup-content-wrapper]:text-ps-50 [&_.leaflet-popup-tip]:bg-ps-950"
      >
        <div className="wrap-anywhere">{children}</div>
      </Popup>
    </Marker>
  )
}

export default MapPin
