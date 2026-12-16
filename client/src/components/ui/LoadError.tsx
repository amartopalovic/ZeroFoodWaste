import Button from './Button.tsx'
import FormError from './FormError.tsx'

type LoadErrorProps = {
  message: string
  isRetrying: boolean
  onRetry: () => void
}

// For when something could not be loaded from the server: the message and a way to try again.
function LoadError({ message, isRetrying, onRetry }: LoadErrorProps) {
  return (
    <div className="grid justify-items-start gap-4">
      <FormError message={message} />
      <Button variant="ghost" disabled={isRetrying} onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

export default LoadError
