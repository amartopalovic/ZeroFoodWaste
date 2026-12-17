import { useLayoutEffect, useRef } from 'react'

// A button that is disabled while its request runs loses the keyboard. This gives it back
// when the request has ended and the button is still there.
export function useKeepFocus(isPending: boolean) {
  const focused = useRef<Element>(null)

  useLayoutEffect(() => {
    if (isPending) {
      focused.current = document.activeElement
      return
    }
    if (
      focused.current instanceof HTMLElement &&
      document.activeElement === document.body
    ) {
      focused.current.focus({ preventScroll: true })
    }
    focused.current = null
  }, [isPending])
}
