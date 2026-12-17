import { useLayoutEffect, useRef } from 'react'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import LoadError from '../../components/ui/LoadError.tsx'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import {
  LIST_LENGTH,
  useMarkAllAsRead,
  useMarkAsRead,
  useNotifications,
} from '../../hooks/useNotifications.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { getListStart } from '../../utils/focus.ts'
import NotificationRow from './NotificationRow.tsx'

function NotificationsPage() {
  usePageTitle('Notifications')
  const { data, error, isFetching, refetch } = useNotifications()
  const markAsRead = useMarkAsRead()
  const markAllAsRead = useMarkAllAsRead()
  const notifications = data?.notifications ?? []
  const hasUnread = data !== undefined && data.unreadCount > 0

  useKeepFocus(markAllAsRead.isPending)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const retryFocus = useRetryFocus(isFetching, error !== null, () =>
    getListStart(messageRef.current, listRef.current),
  )

  // The button disappears when it has done its work. The keyboard then continues at the title.
  const heading = useRef<HTMLHeadingElement>(null)
  const wasPressed = useRef(false)
  useLayoutEffect(() => {
    if (hasUnread) return
    if (wasPressed.current && document.activeElement === document.body) {
      heading.current?.focus({ preventScroll: true })
    }
    wasPressed.current = false
  }, [hasUnread])

  let message = ''
  if (!data) {
    if (!error) message = 'Loading notifications…'
  } else if (notifications.length === 0) {
    message = 'You have no notifications yet.'
  }

  return (
    <div className="mx-auto max-w-[640px] px-4 pt-[clamp(40px,5vw,88px)] pb-24">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <h1
          ref={heading}
          tabIndex={-1}
          className="text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%"
        >
          Notifications
        </h1>
        {hasUnread && (
          <Button
            variant="ghost"
            size="small"
            disabled={markAllAsRead.isPending}
            onClick={() => {
              wasPressed.current = true
              markAllAsRead.mutate()
            }}
          >
            Mark all as read
          </Button>
        )}
      </div>

      {hasUnread && markAllAsRead.error && (
        <div className="mb-4">
          <FormError message={markAllAsRead.error.message} />
        </div>
      )}
      {error && (
        <div className="mb-4">
          <LoadError
            message={error.message}
            isRetrying={isFetching}
            onRetry={retryFocus.retry(refetch)}
            buttonRef={retryFocus.button}
          />
        </div>
      )}
      {/* Always on the page, so that screen readers announce the text when it appears. */}
      <p ref={messageRef} role="status" className="text-[18px] text-ps-100">
        {message}
      </p>
      <ul ref={listRef}>
        {notifications.map((notification) => (
          <NotificationRow
            key={notification.id}
            notification={notification}
            onOpen={() => {
              if (!notification.read) markAsRead.mutate(notification.id)
            }}
          />
        ))}
      </ul>
      {notifications.length >= LIST_LENGTH && (
        <p className="mt-4 text-[16px] text-ps-200">
          Showing your newest {LIST_LENGTH} notifications.
        </p>
      )}
    </div>
  )
}

export default NotificationsPage
