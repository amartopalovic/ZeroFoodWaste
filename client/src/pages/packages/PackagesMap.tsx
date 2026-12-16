import type { LatLngTuple, Marker as LeafletMarker } from 'leaflet'
import { useEffect, useMemo, useRef } from 'react'
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router'
import MapBase from '../../components/ui/MapBase.tsx'
import { formatDeadline, formatPrice } from '../../utils/packageText.ts'
import { createPinIcon } from '../../utils/pinIcon.ts'
import type { Business } from './groupPackages.ts'
import YoursTag from './YoursTag.tsx'

type PackagesMapProps = {
  businesses: Business[]
  // The id of the donator who is looking at the page
  ownId?: string
  // Changes with the filters. The map then shows all pins again.
  filterKey: string
}

function PackagesMap({ businesses, ownId, filterKey }: PackagesMapProps) {
  return (
    <MapBase>
      <ShowAllPins businesses={businesses} filterKey={filterKey} />
      {businesses.map((business) => (
        <BusinessPin
          key={business.id}
          business={business}
          isYours={business.id === ownId}
        />
      ))}
    </MapBase>
  )
}

type BusinessPinProps = {
  business: Business
  isYours: boolean
}

// A pin with the number of available packages. A click opens the box with the packages.
function BusinessPin({ business, isYours }: BusinessPinProps) {
  const { name, address, pin, groups, count } = business
  const marker = useRef<LeafletMarker>(null)
  const icon = useMemo(() => createNumberIcon(count, isYours), [count, isYours])
  const label = `${name}${isYours ? ', yours' : ''}, ${count} available`

  // For screen readers. React Leaflet has no prop for it that follows later changes.
  useEffect(() => {
    marker.current?.getElement()?.setAttribute('aria-label', label)
  }, [label])

  return (
    <Marker
      ref={marker}
      position={[pin.latitude, pin.longitude]}
      icon={icon}
      riseOnHover
    >
      <Popup
        minWidth={220}
        maxWidth={260}
        className="[&_.leaflet-popup-close-button]:text-ps-200! [&_.leaflet-popup-content]:m-4 [&_.leaflet-popup-content]:text-[15px] [&_.leaflet-popup-content]:leading-snug [&_.leaflet-popup-content-wrapper]:rounded-lg [&_.leaflet-popup-content-wrapper]:bg-ps-950 [&_.leaflet-popup-content-wrapper]:text-ps-50 [&_.leaflet-popup-tip]:bg-ps-950"
      >
        <div className="wrap-anywhere">
          <div className="flex items-start gap-2.5 pr-4">
            <h3 className="text-[18px] leading-[1.2] font-extrabold font-stretch-90%">
              {name}
            </h3>
            {isYours && <YoursTag />}
          </div>
          {address && <p className="m-0 mt-1 text-ps-200">{address}</p>}
          <ul className="mt-3 max-h-40 overflow-y-auto">
            {groups.map(({ item, count }) => (
              <li key={item.id} className="border-t border-ps-800 py-2.5">
                <Link
                  to={`/packages/${item.id}`}
                  className="font-semibold text-ps-50 underline underline-offset-4 -outline-offset-2 hover:text-ps-200"
                >
                  {item.title}
                </Link>
                <p className="m-0 mt-1 text-ps-100">
                  {formatPrice(item)} · {count} available
                </p>
                <p className="m-0 text-ps-100">
                  {formatDeadline(item.pickupUntil)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Popup>
    </Marker>
  )
}

function createNumberIcon(count: number, isYours: boolean) {
  return createPinIcon(
    `<text x="18" y="18.5" text-anchor="middle" dominant-baseline="central" class="fill-ps-950 text-[15px] font-extrabold">${count}</text>`,
    isYours
      ? '<span class="absolute bottom-full left-1/2 mb-0.5 -translate-x-1/2 rounded-md border border-ps-950 bg-ps-200 px-1.5 text-[13px] leading-[1.4] font-semibold text-ps-950">Yours</span>'
      : '',
  )
}

type ShowAllPinsProps = Pick<PackagesMapProps, 'businesses' | 'filterKey'>

// Moves the map so that every pin is visible, or to Sarajevo when there are none: at the
// start, after a change of the filters, and when the pins change by themselves. In that last
// case a map that the visitor has moved, or a box they are reading, is left alone.
function ShowAllPins({ businesses, filterKey }: ShowAllPinsProps) {
  const map = useMap()
  const isInUse = useRef(false)
  const shownFilterKey = useRef(filterKey)
  const markInUse = () => {
    isInUse.current = true
  }
  useMapEvents({ movestart: markInUse, popupopen: markInUse })

  // As text, so that the effect runs only when a place really changes.
  const placesText = JSON.stringify(
    businesses.map(({ pin }) => [pin.latitude, pin.longitude]).sort(),
  )

  useEffect(() => {
    const places = JSON.parse(placesText) as LatLngTuple[]
    const isNewFilter = shownFilterKey.current !== filterKey
    shownFilterKey.current = filterKey

    if (places.length === 0) {
      const { center, zoom } = map.options
      if (center) map.setView(center, zoom, { animate: false })
    } else if (!isInUse.current || isNewFilter) {
      map.fitBounds(places, {
        // Room for the pins, which stand above their place
        paddingTopLeft: [50, 80],
        paddingBottomRight: [50, 30],
        maxZoom: 15,
        animate: false,
      })
    } else {
      return
    }
    // The move above was not made by the visitor.
    isInUse.current = false
  }, [map, placesText, filterKey])

  return null
}

export default PackagesMap
