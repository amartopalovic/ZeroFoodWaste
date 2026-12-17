import type {
  DivIcon,
  LeafletKeyboardEvent,
  Marker as LeafletMarker,
} from 'leaflet'
import type { Pin } from '@zfw/shared'
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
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

// A pin on the main map. A click, Enter or Space opens its box.
function MapPin({ pin, icon, offset, label, children }: MapPinProps) {
  const marker = useRef<LeafletMarker>(null)
  const movedIcon = useMemo(() => moveIcon(icon, offset), [icon, offset])
  // Whether the box was opened with the keyboard, until it shows
  const isOpenedByKeyboard = useRef(false)

  // React Leaflet has no prop for the label that follows later changes.
  useEffect(() => {
    marker.current?.getElement()?.setAttribute('aria-label', label)
  }, [label])

  // An open box follows its pin when a pin next to it comes or goes.
  useEffect(() => {
    marker.current?.getPopup()?.update()
  }, [offset])

  // Leaflet opens the box on Enter by itself. Space does the same here.
  const onPinKey = ({ originalEvent: event }: LeafletKeyboardEvent) => {
    if (event.key === 'Enter') isOpenedByKeyboard.current = true
    if (event.key === ' ') {
      event.preventDefault()
      isOpenedByKeyboard.current = true
      marker.current?.togglePopup()
    }
  }

  // Opened with the keyboard, the box takes the keyboard to its first link: when it opens, or
  // the first time, when its content appears just after.
  const focusBox = (content: HTMLElement | null | undefined) => {
    const link = content?.querySelector<HTMLElement>('a[href]')
    if (!link || !isOpenedByKeyboard.current) return
    isOpenedByKeyboard.current = false
    link.focus({ preventScroll: true })
  }

  // The box stands after all the pins on the page. With the keyboard it is placed right
  // after its own pin: Escape and Shift+Tab before its first link go back to the pin, and
  // Tab after its last link, the close button, goes on to the next pin.
  // One function for as long as the pin is there, so that it can be taken off the box again.
  const onBoxKey = useCallback((event: KeyboardEvent) => {
    const box = event.currentTarget as HTMLElement
    const pinElement = marker.current?.getElement()
    if (!pinElement) return
    const links = [...box.querySelectorAll<HTMLElement>('a[href]')]
    const toPin = () => {
      event.preventDefault()
      marker.current?.closePopup()
      pinElement.focus({ preventScroll: true })
    }

    if (event.key === 'Escape') {
      toPin()
    } else if (event.key === 'Enter' && event.target === links.at(-1)) {
      // The close button
      toPin()
    } else if (event.key === 'Tab' && event.shiftKey) {
      if (event.target === links[0]) {
        event.preventDefault()
        pinElement.focus({ preventScroll: true })
      }
    } else if (event.key === 'Tab' && event.target === links.at(-1)) {
      const pins = [
        ...(pinElement.parentElement?.querySelectorAll<HTMLElement>(
          '[tabindex="0"]',
        ) ?? []),
      ]
      const nextPin = pins[pins.indexOf(pinElement) + 1]
      if (nextPin) {
        event.preventDefault()
        nextPin.focus()
      }
    }
  }, [])

  return (
    <Marker
      ref={marker}
      position={[pin.latitude, pin.longitude]}
      icon={movedIcon}
      riseOnHover
      eventHandlers={{
        keydown: onPinKey,
        popupopen: ({ popup }) => {
          popup.getElement()?.addEventListener('keydown', onBoxKey)
          focusBox(popup.getElement()?.querySelector('.leaflet-popup-content'))
        },
        popupclose: ({ popup }) => {
          isOpenedByKeyboard.current = false
          popup.getElement()?.removeEventListener('keydown', onBoxKey)
        },
      }}
    >
      <Popup
        minWidth={220}
        maxWidth={260}
        className="[&_.leaflet-popup-close-button]:text-ps-200! [&_.leaflet-popup-content]:m-4 [&_.leaflet-popup-content]:text-[15px] [&_.leaflet-popup-content]:leading-snug [&_.leaflet-popup-content-wrapper]:rounded-lg [&_.leaflet-popup-content-wrapper]:bg-ps-950 [&_.leaflet-popup-content-wrapper]:text-ps-50 [&_.leaflet-popup-tip]:bg-ps-950"
      >
        <div ref={focusBox} className="wrap-anywhere">
          {children}
        </div>
      </Popup>
    </Marker>
  )
}

export default MapPin
