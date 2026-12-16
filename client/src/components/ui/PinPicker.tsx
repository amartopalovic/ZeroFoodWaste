import type { Pin } from '@zfw/shared'
import { lazy, useId } from 'react'
import FieldError from './FieldError.tsx'
import MapFrame from './MapFrame.tsx'
import MapUnavailable from './MapUnavailable.tsx'

const PinPickerMap = lazy(() =>
  import('./PinPickerMap.tsx').catch(() => ({ default: MapUnavailable })),
)

type PinPickerProps = {
  label: string
  value?: Pin
  onChange: (pin: Pin) => void
  error?: string
}

// A form field with a map, on which a click places the pin and the pin can be dragged.
function PinPicker({ label, value, onChange, error }: PinPickerProps) {
  const id = useId()
  const labelId = `${id}-label`
  const hintId = `${id}-hint`
  const errorId = `${id}-error`

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
    >
      <p
        id={labelId}
        className="mb-2 text-[16px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {label}
      </p>
      <MapFrame hasError={error !== undefined} className="h-80">
        <PinPickerMap label={label} value={value} onChange={onChange} />
      </MapFrame>
      <p id={hintId} className="mt-2 text-[15px] leading-snug text-ps-200">
        Click on the map to place the pin. Drag the pin to move it.
      </p>
      <FieldError id={errorId} message={error} />
    </div>
  )
}

export default PinPicker
