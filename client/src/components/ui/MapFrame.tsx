import { type ReactNode, Suspense } from 'react'

type MapFrameProps = {
  hasError?: boolean
  // The height of the map
  className: string
  children: ReactNode
}

// The box around a map. It keeps the map's place on the page while the map code loads.
// isolate keeps Leaflet's own layers inside the box, below the navbar and its menu.
function MapFrame({ hasError, className, children }: MapFrameProps) {
  return (
    <div
      className={`isolate rounded-lg border bg-ps-900 ${hasError ? 'border-danger' : 'border-ps-700'} ${className}`}
    >
      <Suspense fallback={null}>{children}</Suspense>
    </div>
  )
}

export default MapFrame
