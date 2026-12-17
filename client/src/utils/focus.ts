// Puts the keyboard on an element that cannot take it by itself, such as a text or an area,
// only until the keyboard moves on. A click on it later must not focus it.
export function focusOnce(element: HTMLElement | null | undefined) {
  if (!element) return
  if (element.tabIndex < 0 && !element.hasAttribute('tabindex')) {
    element.tabIndex = -1
    element.addEventListener(
      'blur',
      () => element.removeAttribute('tabindex'),
      {
        once: true,
      },
    )
  }
  element.focus({ preventScroll: true })
}

// The start of a list that was loaded: its first entry, or the message in its place
export function getListStart(
  message: HTMLElement | null,
  list: HTMLElement | null,
) {
  return message?.textContent ? message : list?.querySelector('li')
}
