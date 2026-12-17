import { type ComponentType, useState } from 'react'
import PagePlaceholder from './PagePlaceholder.tsx'

// A page whose code is downloaded when it is first opened. Like React's lazy(), but a
// download that failed can be tried again.
export function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  // Kept, so that the page shows at once the next time.
  let loaded: ComponentType | undefined
  const download = async () => {
    loaded = (await load()).default
  }

  return function LazyPage() {
    const [Page, setPage] = useState(() => loaded)
    if (Page) return <Page />

    return (
      <PagePlaceholder
        download={download}
        onDownloaded={() => setPage(() => loaded)}
      />
    )
  }
}
