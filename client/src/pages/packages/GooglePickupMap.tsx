import type { Pin } from '@zfw/shared'
import {
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'
import { useNavigate } from 'react-router'
import { formatPrice } from '../../utils/packageText.ts'
import type { Business } from './groupPackages.ts'

type Position = { lat: number; lng: number }
type Bounds = { extend: (point: Position) => void }
type MapView = {
  setCenter: (point: Position) => void
  setZoom: (zoom: number) => void
  fitBounds: (bounds: Bounds, padding: number) => void
}
type Marker = HTMLElement & { map: MapView | null }
type Maps = {
  Map: new (element: HTMLElement, options: object) => MapView
  LatLngBounds: new () => Bounds
  marker: { AdvancedMarkerElement: new (options: object) => Marker }
  InfoWindow: new () => {
    setContent: (content: HTMLElement) => void
    open: (options: object) => void
    close: () => void
  }
}
const browser = window as Window & {
  google?: { maps: Maps }
  gm_authFailure?: () => void
}
let loading: Promise<Maps> | undefined
function loadMaps() {
  loading ??= new Promise<Maps>((resolve, reject) => {
    const script = document.createElement('script')
    const params = new URLSearchParams({
      key: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
      libraries: 'marker',
      v: 'weekly',
    })
    script.src = 'https://maps.googleapis.com/maps/api/js?' + params
    script.async = true
    script.onerror = () => reject(new Error('Map unavailable'))
    script.onload = () =>
      browser.google?.maps.marker
        ? resolve(browser.google.maps)
        : reject(new Error('Markers unavailable'))
    document.head.append(script)
    window.setTimeout(() => reject(new Error('Map timed out')), 12000)
  })
  return loading
}
const position = (pin: Pin) => ({ lat: pin.latitude, lng: pin.longitude })

export default function GooglePickupMap({
  businesses,
  origin,
  fallback,
}: {
  businesses: Business[]
  origin?: Pin
  fallback: ReactNode
}) {
  const navigate = useNavigate()
  // Opens a package without loading the site again, like the app's own links
  const openPackage = useEffectEvent((path: string) => void navigate(path))
  const mapView = useRef<MapView | null>(null)
  const element = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const snapshot = JSON.stringify({ businesses, origin })
  useEffect(() => {
    if (failed) return
    let active = true
    let cleanup = () => {}
    const fail = () => {
      if (active) setFailed(true)
    }
    browser.gm_authFailure = fail
    loadMaps()
      .then((maps) => {
        if (!active || !element.current) return
        const { businesses, origin } = JSON.parse(snapshot) as {
          businesses: Business[]
          origin?: Pin
        }
        mapView.current ??= new maps.Map(element.current, {
          mapId: import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID',
          center: origin ? position(origin) : { lat: 43.8563, lng: 18.4131 },
          zoom: origin ? 15 : 13,
          maxZoom: 18,
          streetViewControl: false,
          mapTypeControl: false,
        })
        const map = mapView.current
        const bounds = new maps.LatLngBounds()
        const info = new maps.InfoWindow()
        const markers: Marker[] = []
        function add(
          pin: Pin,
          title: string,
          label: string,
          content?: HTMLElement,
        ) {
          const point = position(pin)
          bounds.extend(point)
          const marker = new maps.marker.AdvancedMarkerElement({
            position: point,
            title,
            gmpClickable: !!content,
          })
          const badge = document.createElement('span')
          badge.className =
            'block rounded-full border-2 border-ps-50 px-3 py-2 font-bold shadow-lg ' +
            (content ? 'bg-ps-500 text-ps-950' : 'bg-position text-ps-50')
          badge.textContent = label
          marker.append(badge)
          if (content)
            marker.addEventListener('gmp-click', () => {
              info.setContent(content)
              info.open({ map, anchor: marker })
            })
          marker.map = map
          markers.push(marker)
        }
        if (origin) add(origin, 'You are here', 'You')
        const stops = new Map<string, Business[]>()
        for (const business of businesses) {
          const key = JSON.stringify(position(business.pin))
          stops.set(key, [...(stops.get(key) ?? []), business])
        }
        for (const businesses of stops.values()) {
          const content = document.createElement('div')
          content.className =
            'grid gap-2 text-ps-950 text-base max-h-48 overflow-auto'
          for (const business of businesses) {
            const name = document.createElement('strong')
            name.textContent = business.name
            content.append(name)
            for (const { item, count } of business.groups) {
              const link = document.createElement('a')
              link.className = 'underline'
              const path = '/packages/' + encodeURIComponent(item.id)
              link.href = path
              // A middle click or a key held down still opens it as the browser does.
              link.addEventListener('click', (event) => {
                if (
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return
                event.preventDefault()
                openPackage(path)
              })
              link.textContent =
                item.title + ' · ' + formatPrice(item) + ' × ' + count
              content.append(link)
            }
          }
          add(
            businesses[0].pin,
            businesses.map((b) => b.name).join(', '),
            String(businesses.reduce((n, b) => n + b.count, 0)),
            content,
          )
        }
        if (markers.length) map.fitBounds(bounds, 65)
        else {
          map.setCenter({ lat: 43.8563, lng: 18.4131 })
          map.setZoom(13)
        }
        cleanup = () => {
          info.close()
          for (const marker of markers) marker.map = null
        }
      })
      .catch(fail)
    return () => {
      active = false
      cleanup()
      if (browser.gm_authFailure === fail) delete browser.gm_authFailure
    }
  }, [snapshot, failed])
  return failed ? fallback : <div className="h-full rounded-lg" ref={element} />
}
