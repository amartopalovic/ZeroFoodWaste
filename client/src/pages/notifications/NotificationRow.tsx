import { Link } from 'react-router'
import type { Notification } from '../../hooks/useNotifications.ts'
import { formatDateTime } from '../../utils/packageText.ts'

type NotificationRowProps = {
  notification: Notification
  onOpen: () => void
}

function NotificationRow({
  notification: { message, packageId, read, createdAt },
  onOpen,
}: NotificationRowProps) {
  return (
    <li className="border-t border-ps-800 first:border-t-0">
      <Link
        to={`/packages/${packageId}`}
        onClick={onOpen}
        className="flex gap-3 py-5 leading-snug hover:text-ps-200"
      >
        {/* A read row keeps the place of the dot, so that the text does not move. */}
        <span
          aria-hidden="true"
          className={`mt-2 size-2.5 shrink-0 rounded-full ${read ? '' : 'bg-ps-500'}`}
        />
        <span className="min-w-0 wrap-anywhere">
          {!read && <span className="sr-only">Unread </span>}
          <span className={`text-[18px] ${read ? '' : 'font-bold'}`}>
            {message}
          </span>{' '}
          <time
            dateTime={createdAt}
            className="mt-1 block text-[16px] text-ps-200"
          >
            {formatDateTime(createdAt)}
          </time>
        </span>
      </Link>
    </li>
  )
}

export default NotificationRow
