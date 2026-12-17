import { useEffect, useEffectEvent, useState } from 'react'
import { flushSync } from 'react-dom'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { getSavedScrollPosition } from '../../hooks/useScrollPosition.ts'
import LoadError from '../ui/LoadError.tsx'

type PagePlaceholderProps = {
  // Downloads the code of the page
  download: () => Promise<void>
  // Shows the page in this place
  onDownloaded: () => void
}

// In the place of a page while its code is downloaded, and when that has failed
function PagePlaceholder({ download, onDownloaded }: PagePlaceholderProps) {
  usePageTitle()
  const [isLoading, setIsLoading] = useState(true)
  const [hasFailed, setHasFailed] = useState(false)
  const [scrollPosition] = useState(getSavedScrollPosition)
  useKeepFocus(isLoading)

  const showPage = useEffectEvent(() => {
    flushSync(onDownloaded)
    if (scrollPosition) window.scrollTo(0, scrollPosition)
    // "Try again" has left the page with the keyboard.
    if (hasFailed && document.activeElement === document.body) focusPage()
  })
  useEffect(() => {
    if (!isLoading) return
    let isLeft = false
    download().then(
      () => {
        if (!isLeft) showPage()
      },
      () => {
        setHasFailed(true)
        setIsLoading(false)
      },
    )
    return () => {
      isLeft = true
    }
  }, [isLoading, download])

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(40px,5vw,88px)] pb-24 text-[18px]">
      {hasFailed ? (
        <LoadError
          message="This page could not be loaded."
          isRetrying={isLoading}
          onRetry={() => setIsLoading(true)}
        />
      ) : (
        <p role="status" className="text-ps-100">
          Loading…
        </p>
      )}
    </div>
  )
}

// Only until the keyboard moves on. A click on an empty part of the page must not focus it.
function focusPage() {
  const main = document.querySelector('main')
  if (!main) return
  main.tabIndex = -1
  main.focus({ preventScroll: true })
  main.addEventListener('blur', () => main.removeAttribute('tabindex'), {
    once: true,
  })
}

export default PagePlaceholder
