import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

// The form that the Edit button of a row opens and closes
export function useRowEditing() {
  const [isEditing, setIsEditing] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)

  const closeEditing = () => {
    flushSync(() => setIsEditing(false))
    // While a question is open, its "Keep" is there instead of the Edit button.
    const keepButton = row.current?.querySelector<HTMLElement>(
      '[role=group] button:last-child',
    )
    const target = editButton.current ?? keepButton
    target?.focus({ preventScroll: true })
  }

  return {
    row,
    editButton,
    isEditing,
    toggleEditing: () => setIsEditing(!isEditing),
    closeEditing,
  }
}
