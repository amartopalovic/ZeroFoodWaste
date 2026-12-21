import { useState } from 'react'
import type { Pin } from '@zfw/shared'
import Button from '../../components/ui/Button.tsx'

type Location = { origin?: Pin; radius: number }
export default function LocationFilter({
  value,
  onChange,
}: {
  value: Location
  onChange: (location: Location) => void
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  function locate() {
    if (!navigator.geolocation) {
      setMessage(
        'Location is unavailable. Use HTTPS or localhost in a supported browser.',
      )
      return
    }
    setBusy(true)
    setMessage('')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false)
        onChange({
          ...value,
          origin: { latitude: coords.latitude, longitude: coords.longitude },
        })
        setMessage(
          'Location accuracy is about ' + Math.round(coords.accuracy) + ' m.',
        )
      },
      (error) => {
        setBusy(false)
        setMessage(
          error.code === 1
            ? 'Location permission denied. Allow location in your browser settings to try again.'
            : 'Could not find your location. Try again or browse without a distance limit.',
        )
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    )
  }
  return (
    <div className="my-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={busy} onClick={locate}>
          {busy
            ? 'Locating…'
            : value.origin
              ? 'Update location'
              : 'Use my location'}
        </Button>
        <label className="flex items-center gap-3 font-semibold">
          Distance
          <select
            className="rounded-lg border border-ps-700 bg-ps-950 p-3 disabled:opacity-60"
            disabled={!value.origin || busy}
            value={value.radius}
            onChange={(e) =>
              onChange({ ...value, radius: Number(e.target.value) })
            }
          >
            <option value={0}>Any distance</option>
            {[0.5, 1, 2, 5, 10, 20, 50].map((n) => (
              <option key={n} value={n}>
                Within {n === 0.5 ? '500 m' : n + ' km'}
              </option>
            ))}
          </select>
        </label>
        {value.origin && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              onChange({ radius: 0 })
              setMessage('')
            }}
          >
            Clear location
          </Button>
        )}
      </div>
      <p role="status" className="mt-3 text-ps-200">
        {message}{' '}
        {value.origin
          ? 'Nearest first · Straight-line distance to pickup.'
          : !message
            ? 'Use your location to find nearby meals. Your location is used only on this page.'
            : ''}
      </p>
    </div>
  )
}
