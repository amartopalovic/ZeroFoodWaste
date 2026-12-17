import { useLayoutEffect, useRef } from 'react'
import { focusOnce } from '../utils/focus.ts'

// "Try again" is disabled or taken off the page while it works, and the keyboard is lost.
// When the answer is in, the keyboard goes back to "Try again" if it failed again, or to the
// start of what was loaded. Not when the keyboard has moved on meanwhile.
export function useRetryFocus(
  isFetching: boolean,
  hasFailed: boolean,
  // The start of what was loaded
  getStart: () => HTMLElement | null | undefined,
) {
  const button = useRef<HTMLButtonElement>(null)
  const isWaiting = useRef(false)
  const getStartRef = useRef(getStart)
  useLayoutEffect(() => {
    getStartRef.current = getStart
  })

  useLayoutEffect(() => {
    if (isFetching || !isWaiting.current) return
    isWaiting.current = false
    if (document.activeElement !== document.body) return
    if (hasFailed) button.current?.focus({ preventScroll: true })
    else focusOnce(getStartRef.current())
  }, [isFetching, hasFailed])

  return {
    // For the "Try again" button
    button,
    // Whether "Try again" was pressed and its answer is not in yet
    isWaiting,
    // Wraps what "Try again" does
    retry: (action: () => void) => () => {
      isWaiting.current = true
      action()
    },
  }
}
