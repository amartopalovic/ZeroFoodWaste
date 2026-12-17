import { useLayoutEffect } from 'react'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { focusOnce } from '../../utils/focus.ts'
import LoadError from '../ui/LoadError.tsx'

type LoginCheckPlaceholderProps = {
  // The name in the browser tab. Without one it is the site name.
  name?: string
}

// In the place of a page while the login check runs, and when it has failed. Only for the
// pages that depend on who is logged in.
function LoginCheckPlaceholder({ name }: LoginCheckPlaceholderProps) {
  usePageTitle(name)
  const { isPending, error, retry } = useCurrentUser()
  const retryFocus = useRetryFocus(isPending, error !== null, () => null)
  // When the check works, the page takes this place, and the keyboard goes to its start.
  const { isWaiting } = retryFocus
  useLayoutEffect(
    () => () => {
      if (isWaiting.current && document.activeElement === document.body) {
        focusOnce(document.querySelector('main'))
      }
    },
    [isWaiting],
  )

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(40px,5vw,88px)] pb-24 text-[18px]">
      {error ? (
        // "Try again" leads back to "Loading…" at once, so it is never shown disabled.
        <LoadError
          message={error.message}
          isRetrying={false}
          onRetry={retryFocus.retry(retry)}
          buttonRef={retryFocus.button}
        />
      ) : (
        <p role="status" className="text-ps-100">
          Loading…
        </p>
      )}
    </div>
  )
}

export default LoginCheckPlaceholder
