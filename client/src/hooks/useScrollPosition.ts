import { useLayoutEffect } from 'react'

// The browser brings the position back after Back and after a reload, but only when the page
// is there at once. A page whose code is still being downloaded needs a copy of it, which is
// kept in the browser's history, with the entry of the page.

const PAUSE_MS = 100

// Keeps the copy up to date. entry is different for every entry in the history.
export function useSaveScrollPosition(entry: string) {
  useLayoutEffect(() => {
    let timer: number | undefined
    const save = () => {
      clearTimeout(timer)
      const scrollPosition = Math.round(window.scrollY)
      if (scrollPosition === (getSavedScrollPosition() ?? 0)) return
      // The rest of the state belongs to React Router.
      window.history.replaceState(
        { ...window.history.state, scrollPosition },
        '',
      )
    }
    // Shortly after scrolling stops, because browsers limit how often the history changes.
    const onScroll = () => {
      clearTimeout(timer)
      timer = window.setTimeout(save, PAUSE_MS)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', save)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pagehide', save)
    }
  }, [entry])
}

// Undefined for a page that was just opened by a click or by its address
export function getSavedScrollPosition(): number | undefined {
  return window.history.state?.scrollPosition
}
