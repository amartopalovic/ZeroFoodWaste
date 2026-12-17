import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../../components/ui/Button.tsx'
import CancelQuestion from '../../../components/ui/CancelQuestion.tsx'
import FormError from '../../../components/ui/FormError.tsx'
import StatusTag from '../../../components/ui/StatusTag.tsx'
import { type AdminUser, useEditUser } from '../../../hooks/useAdmin.ts'
import { formatFullDate } from '../../../utils/packageText.ts'
import RowDetails from '../RowDetails.tsx'
import EditUserForm from './EditUserForm.tsx'

const roleLabels = {
  admin: 'Admin',
  donator: 'Donator',
  recipient: 'Recipient',
  volunteer: 'Volunteer',
}

// One user, with what the admin can do
function UserRow({ user }: { user: AdminUser }) {
  const { name, email, role, recipientType, blocked, createdAt } = user
  const [isEditing, setIsEditing] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const blockButton = useRef<HTMLButtonElement>(null)
  // Apart from the one of the form, which shows its own errors
  const { mutate, isPending, error, reset } = useEditUser(user.id)

  // The pressed button is disabled during the request, and after "Yes, block" it is gone with
  // the question. The keyboard then goes to the button that can undo the change. After a
  // refusal the question is still there and takes the keyboard back by itself.
  const hasActed = useRef(false)
  useEffect(() => {
    if (isPending || !hasActed.current) return
    if (document.activeElement === document.body) {
      blockButton.current?.focus({ preventScroll: true })
    }
    hasActed.current = false
  }, [isPending, blocked])

  const setBlocked = (value: boolean) => {
    hasActed.current = true
    mutate({ blocked: value })
  }

  const keep = () => {
    flushSync(() => setIsAsking(false))
    reset()
    blockButton.current?.focus({ preventScroll: true })
  }
  const closeEditing = () => {
    flushSync(() => setIsEditing(false))
    // While the question is open, its "Keep" is there instead of the Edit button.
    const keepButton = row.current?.querySelector<HTMLElement>(
      '[role=group] button:last-child',
    )
    const target = editButton.current ?? keepButton
    target?.focus({ preventScroll: true })
  }

  const nameForScreenReaders = <span className="sr-only"> {name}</span>

  return (
    <li ref={row} className="border-t border-ps-800 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <RowDetails
          title={name}
          status={
            recipientType === 'organization' ? 'Organization' : roleLabels[role]
          }
          extra={blocked && <StatusTag status="Blocked" />}
        >
          {email} · Signed up {formatFullDate(createdAt)}
        </RowDetails>

        {role === 'admin' ? null : isAsking && !blocked ? (
          <CancelQuestion
            question={`Block ${name}? Their open packages and reservations will be cancelled.`}
            label={`Block ${name}`}
            confirmText="Yes, block"
            keepText="Keep"
            isPending={isPending}
            onConfirm={() => setBlocked(true)}
            onKeep={keep}
          />
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button
              ref={editButton}
              variant="ghost"
              size="small"
              aria-expanded={isEditing}
              onClick={() => setIsEditing(!isEditing)}
            >
              Edit{nameForScreenReaders}
            </Button>
            <Button
              ref={blockButton}
              variant="ghost"
              size="small"
              disabled={isPending}
              onClick={() => {
                // The question is asked again the next time.
                setIsAsking(!blocked)
                if (blocked) setBlocked(false)
                else reset()
              }}
            >
              {blocked ? 'Unblock' : 'Block'}
              {nameForScreenReaders}
            </Button>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <FormError message={error.message} />
        </div>
      )}
      {isEditing && <EditUserForm user={user} onClose={closeEditing} />}
    </li>
  )
}

export default UserRow
