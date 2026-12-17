import { Link } from 'react-router'
import { useUnreadCount } from '../../hooks/useNotifications.ts'

type NotificationBellProps = {
  onClick: () => void
  className?: string
}

function NotificationBell({ onClick, className = '' }: NotificationBellProps) {
  const unreadCount = useUnreadCount()

  return (
    <Link
      to="/notifications"
      onClick={onClick}
      aria-label={
        unreadCount > 0
          ? `Notifications, ${unreadCount} unread`
          : 'Notifications'
      }
      className={`relative shrink-0 p-2 hover:text-ps-200 ${className}`}
    >
      <svg
        className="size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6Z" />
        <path d="M10 20.5a2.3 2.3 0 0 0 4 0" />
      </svg>
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-0.5 left-5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ps-500 px-1 text-[12px] font-bold text-ps-950"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </Link>
  )
}

export default NotificationBell
