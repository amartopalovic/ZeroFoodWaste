import type { Ref } from 'react'
import Button from './Button.tsx'
import FormError from './FormError.tsx'

type LoadErrorProps = {
  message: string
  isRetrying: boolean
  onRetry: () => void
  // For useRetryFocus
  buttonRef?: Ref<HTMLButtonElement>
}

// For when something could not be loaded from the server: the message and a way to try again.
function LoadError({
  message,
  isRetrying,
  onRetry,
  buttonRef,
}: LoadErrorProps) {
  return (
    <div className="grid justify-items-start gap-4">
      <FormError message={message} />
      <Button
        ref={buttonRef}
        variant="ghost"
        disabled={isRetrying}
        onClick={onRetry}
      >
        Try again
      </Button>
    </div>
  )
}

export default LoadError
