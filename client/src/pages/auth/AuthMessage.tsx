import type { ReactNode } from 'react'
import FormError from '../../components/ui/FormError.tsx'

type AuthMessageProps = {
  message: string
  isError?: boolean
  // What the user can do next
  children?: ReactNode
}

// The server's message, in the place of a form or above a new one. The form that was sent is
// gone, so the keyboard continues here, and a screen reader reads the message.
function AuthMessage({ message, isError, children }: AuthMessageProps) {
  return (
    <div
      ref={takeKeyboard}
      tabIndex={-1}
      className="grid gap-6 text-[16px] outline-none"
    >
      {isError ? (
        <FormError message={message} />
      ) : (
        <p className="rounded-lg border border-ps-700 bg-ps-900 px-4 py-3 leading-snug">
          {message}
        </p>
      )}
      {children}
    </div>
  )
}

function takeKeyboard(element: HTMLElement | null) {
  element?.focus()
}

export default AuthMessage
