import { useLayoutEffect, useRef } from 'react'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import LoadError from '../../components/ui/LoadError.tsx'
import QuestionButton from '../../components/ui/QuestionButton.tsx'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import {
  LIST_LENGTH,
  useDeleteAllNotifications,
  useMarkAllAsRead,
  useMarkAsRead,
  useNotifications,
} from '../../hooks/useNotifications.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { focusOnce, getListStart } from '../../utils/focus.ts'
import NotificationRow from './NotificationRow.tsx'

function NotificationsPage() {
  usePageTitle('Notifications')
  const { data, error, isFetching, refetch } = useNotifications()
  const markAsRead = useMarkAsRead()
  const markAllAsRead = useMarkAllAsRead()
  const deleteAll = useDeleteAllNotifications()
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

  // A deleted row takes the keyboard with it. It then continues at the row that has taken its
  // place, at the last one, or at the title when none is left. Not when it has moved on.
  const deletedIds = useRef(new Set<string>())
  const shownIds = useRef<string[]>([])
  useLayoutEffect(() => {
    if (!data) return
    const ids = data.notifications.map(({ id }) => id)
    const place = shownIds.current.findIndex(
      (id) => deletedIds.current.has(id) && !ids.includes(id),
    )
    shownIds.current = ids
    if (place === -1 || document.activeElement !== document.body) return
    const rows = listRef.current?.querySelectorAll('li')
    focusOnce(rows?.[Math.min(place, ids.length - 1)] ?? heading.current)
  }, [data])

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
        <div className="flex flex-wrap items-center gap-3">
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
          {notifications.length > 0 && (
            <QuestionButton
              label="Delete all"
              question="Delete all your notifications?"
              confirmText="Yes, delete"
              keepText="Keep them"
              isPending={deleteAll.isPending}
              onConfirm={() => {
                for (const { id } of notifications) deletedIds.current.add(id)
                deleteAll.mutate()
              }}
              onKeep={deleteAll.reset}
            />
          )}
        </div>
      </div>

      {hasUnread && markAllAsRead.error && (
        <div className="mb-4">
          <FormError message={markAllAsRead.error.message} />
        </div>
      )}
      {notifications.length > 0 && deleteAll.error && (
        <div className="mb-4">
          <FormError message={deleteAll.error.message} />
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
            onDelete={() => deletedIds.current.add(notification.id)}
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
