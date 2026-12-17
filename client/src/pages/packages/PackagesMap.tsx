import type { LatLngTuple } from 'leaflet'
import type { Pin } from '@zfw/shared'
import { useEffect, useMemo, useRef } from 'react'
import { useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router'
import MapBase from '../../components/ui/MapBase.tsx'
import type { Delivery } from '../../hooks/useDeliveries.ts'
import { formatDeadline, formatPrice } from '../../utils/packageText.ts'
import { createDeliveryPinIcon, createPinIcon } from '../../utils/pinIcon.ts'
import type { Business } from './groupPackages.ts'
import MapPin from './MapPin.tsx'
import YoursTag from './YoursTag.tsx'

type PackagesMapProps = {
  businesses: Business[]
  requests: Delivery[]
  // The id of the donator who is looking at the page
  ownId?: string
  // Changes with the filters. The map then shows all pins again.
  filterKey: string
}

const boxLinkStyle =
  'font-semibold text-ps-50 underline underline-offset-4 -outline-offset-2 hover:text-ps-200'
const deliveryPinIcon = createDeliveryPinIcon()

function PackagesMap({
  businesses,
  requests,
  ownId,
  filterKey,
}: PackagesMapProps) {
  const pins = [
    ...businesses.map(({ pin }) => pin),
    ...requests.flatMap(({ deliveryPin }) => deliveryPin ?? []),
  ]

  return (
    <MapBase>
      <ShowAllPins pins={pins} filterKey={filterKey} />
      {businesses.map((business) => (
        <BusinessPin
          key={business.id}
          business={business}
          isYours={business.id === ownId}
        />
      ))}
      {requests.map((request) => (
        <RequestPin key={request.id} request={request} />
      ))}
    </MapBase>
  )
}

type BusinessPinProps = {
  business: Business
  isYours: boolean
}

// A pin with the number of available packages. Its box lists the packages.
function BusinessPin({ business, isYours }: BusinessPinProps) {
  const { name, address, pin, groups, count } = business
  const icon = useMemo(() => createNumberIcon(count, isYours), [count, isYours])

  return (
    <MapPin
      pin={pin}
      icon={icon}
      label={`${name}${isYours ? ', yours' : ''}, ${count} available`}
    >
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
            <Link to={`/packages/${item.id}`} className={boxLinkStyle}>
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
    </MapPin>
  )
}

function createNumberIcon(count: number, isYours: boolean) {
  return createPinIcon(
    `<text x="18" y="18.5" text-anchor="middle" dominant-baseline="central" class="fill-ps-950 text-[15px] font-extrabold">${count}</text>`,
    isYours ? 'Yours' : '',
  )
}

// A pin where a package must be delivered to. Only volunteers get these.
function RequestPin({ request }: { request: Delivery }) {
  const { deliveryPin, package: item } = request
  if (!deliveryPin) return null

  return (
    <MapPin
      pin={deliveryPin}
      icon={deliveryPinIcon}
      label={`Delivery request: ${item.title}`}
    >
      <h3 className="pr-4 text-[18px] leading-[1.2] font-extrabold font-stretch-90%">
        <Link to={`/packages/${item.id}`} className={boxLinkStyle}>
          {item.title}
        </Link>
      </h3>
      <p className="m-0 mt-2">{item.businessName}</p>
      <p className="m-0 text-ps-100">{formatDeadline(item.pickupUntil)}</p>
    </MapPin>
  )
}

type ShowAllPinsProps = {
  pins: Pin[]
  filterKey: string
}

// Moves the map so that every pin is visible, or to Sarajevo when there are none: at the
// start, after a change of the filters, and when the pins change by themselves. In that last
// case a map that the visitor has moved, or a box they are reading, is left alone.
function ShowAllPins({ pins, filterKey }: ShowAllPinsProps) {
  const map = useMap()
  const isInUse = useRef(false)
  const shownFilterKey = useRef(filterKey)
  const markInUse = () => {
    isInUse.current = true
  }
  useMapEvents({ movestart: markInUse, popupopen: markInUse })

  // As text, so that the effect runs only when a place really changes.
  const placesText = JSON.stringify(
    pins.map(({ latitude, longitude }) => [latitude, longitude]).sort(),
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
