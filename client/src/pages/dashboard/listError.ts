import { createContext, useContext, useEffect, useEffectEvent } from 'react'

// The message of the list that holds the rows, while its loading has failed. The list shows
// it with "Try again".
export const ListErrorContext = createContext<string | undefined>(undefined)

// For the message of a row's action, or of a form in the row. When the action failed for the
// same reason as the reload of the list, the list already shows the message, so the row shows
// none. clear then forgets the action's error, so that it does not come back once the list
// loads again. A refusal of the action alone has a message of its own and still shows.
export function useRowError(
  message: string | undefined,
  clear: () => void,
): string | undefined {
  const listError = useContext(ListErrorContext)
  const isShownByList = message !== undefined && message === listError

  const onShownByList = useEffectEvent(clear)
  useEffect(() => {
    if (isShownByList) onShownByList()
  }, [isShownByList])

  return isShownByList ? undefined : message
}
