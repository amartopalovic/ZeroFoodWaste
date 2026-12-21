import type { LatLngTuple } from 'leaflet'
import type { Pin } from '@zfw/shared'
import { useEffect, useMemo, useRef } from 'react'
import { CircleMarker, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router'
import MapBase from '../../components/ui/MapBase.tsx'
import type { Delivery } from '../../hooks/useDeliveries.ts'
import { formatDeadline, formatPrice } from '../../utils/packageText.ts'
import { createDeliveryPinIcon, createPinIcon } from '../../utils/pinIcon.ts'
import { spreadPins } from '../../utils/spreadPins.ts'
import type { Business } from './groupPackages.ts'
import MapPin from './MapPin.tsx'
import YoursTag from './YoursTag.tsx'

type PackagesMapProps = {
  origin?: Pin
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
  origin,
  businesses,
  requests,
  ownId,
  filterKey,
}: PackagesMapProps) {
  const places = [
    ...businesses.map(({ id, pin }) => ({ id, pin })),
    ...requests.flatMap(({ id, deliveryPin }) =>
      deliveryPin ? { id, pin: deliveryPin } : [],
    ),
  ]
  const offsets = spreadPins(places)

  return (
    <MapBase>
      {origin && (
        <CircleMarker
          center={[origin.latitude, origin.longitude]}
          radius={9}
          pathOptions={{
            fillOpacity: 1,
            weight: 4,
            className: 'stroke-ps-50 fill-position',
          }}
        >
          <Tooltip permanent direction="top">
            You are here
          </Tooltip>
        </CircleMarker>
      )}
      <ShowAllPins
        pins={[...places.map(({ pin }) => pin), ...(origin ? [origin] : [])]}
        maxOffset={Math.max(0, ...offsets.values())}
        filterKey={filterKey}
      />
      {businesses.map((business) => (
        <BusinessPin
          key={business.id}
          business={business}
          offset={offsets.get(business.id)}
          isYours={business.groups[0].item.donatorId === ownId}
        />
      ))}
      {requests.map((request) => (
        <RequestPin
          key={request.id}
          request={request}
          offset={offsets.get(request.id)}
        />
      ))}
    </MapBase>
  )
}

type BusinessPinProps = {
  business: Business
  offset?: number
  isYours: boolean
}

// A pin with the number of available packages. Its box lists the packages.
function BusinessPin({ business, offset, isYours }: BusinessPinProps) {
  const { name, address, pin, groups, count } = business
  const icon = useMemo(() => createNumberIcon(count, isYours), [count, isYours])

  return (
    <MapPin
      pin={pin}
      icon={icon}
      offset={offset}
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
type RequestPinProps = { request: Delivery; offset?: number }

function RequestPin({ request, offset }: RequestPinProps) {
  const { deliveryPin, package: item } = request
  if (!deliveryPin) return null

  return (
    <MapPin
      pin={deliveryPin}
      icon={deliveryPinIcon}
      offset={offset}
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
  // How far a pin stands from its place, when others are at the same place
  maxOffset: number
  filterKey: string
}

// Moves the map so that every pin is visible, or to Sarajevo when there are none: at the
// start, after a change of the filters, and when the pins change by themselves. In that last
// case a map that the visitor has moved, or a box they are reading, is left alone.
function ShowAllPins({ pins, maxOffset, filterKey }: ShowAllPinsProps) {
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
      // Room for the pins, which stand above their place. Never the whole width of the map.
      const side = Math.min(50 + maxOffset, map.getSize().x / 2 - 10)
      map.fitBounds(places, {
        paddingTopLeft: [side, 80],
        paddingBottomRight: [side, 30],
        maxZoom: 15,
        animate: false,
      })
    } else {
      return
    }
    // The move above was not made by the visitor.
    isInUse.current = false
  }, [map, placesText, maxOffset, filterKey])

  return null
}

export default PackagesMap
