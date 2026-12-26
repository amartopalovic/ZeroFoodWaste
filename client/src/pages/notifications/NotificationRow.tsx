import { Link } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import {
  type Notification,
  useDeleteNotification,
} from '../../hooks/useNotifications.ts'
import { formatDateTime } from '../../utils/packageText.ts'

type NotificationRowProps = {
  notification: Notification
  onOpen: () => void
  // When Delete is pressed, before the server has answered
  onDelete: () => void
}

function NotificationRow({
  notification: { id, message, packageId, read, createdAt },
  onOpen,
  onDelete,
}: NotificationRowProps) {
  const deletion = useDeleteNotification(id)
  useKeepFocus(deletion.isPending)

  return (
    <li className="border-t border-ps-800 first:border-t-0">
      <div className="flex items-center gap-4">
        <Link
          to={`/packages/${packageId}`}
          onClick={onOpen}
          className="flex min-w-0 grow gap-3 py-5 leading-snug hover:text-ps-200"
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
        <Button
          variant="ghost"
          size="small"
          disabled={deletion.isPending}
          onClick={() => {
            onDelete()
            deletion.mutate()
          }}
          className="shrink-0"
        >
          Delete<span className="sr-only"> {message}</span>
        </Button>
      </div>
      {deletion.error && (
        <div className="pb-5">
          <FormError message={deletion.error.message} />
        </div>
      )}
    </li>
  )
}

export default NotificationRow
