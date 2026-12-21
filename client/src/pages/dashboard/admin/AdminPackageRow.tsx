import type { PackageStatus } from '@zfw/shared'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../../components/ui/Button.tsx'
import CancelQuestion from '../../../components/ui/CancelQuestion.tsx'
import FormError from '../../../components/ui/FormError.tsx'
import { useRemovePackage } from '../../../hooks/useAdmin.ts'
import {
  getDeliveryText,
  getRecipientName,
  type Package,
  useCancelPackage,
} from '../../../hooks/usePackages.ts'
import {
  formatFullDate,
  formatPrice,
  statusLabels,
} from '../../../utils/packageText.ts'
import EditPackageForm from '../EditPackageForm.tsx'
import { useRowError } from '../listError.ts'
import RowDetails from '../RowDetails.tsx'
import { useRowEditing } from './useRowEditing.ts'

// Still at the business
const cancellableStatuses: PackageStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
]

type Question = 'cancel' | 'remove'

type AdminPackageRowProps = {
  item: Package
  // The admin starts to work with this package, so it keeps its place in the list.
  onKeep: () => void
  onRemoved: () => void
  // Puts the keyboard on another row, when this one has left the list with it
  onLeave: () => void
}

// One package of any business, with what the admin can do
function AdminPackageRow({
  item,
  onKeep,
  onRemoved,
  onLeave,
}: AdminPackageRowProps) {
  const { id, title, status } = item
  const { row, editButton, isEditing, toggleEditing, closeEditing } =
    useRowEditing()
  const [question, setQuestion] = useState<Question>()
  const buttons = useRef<HTMLDivElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const removeButton = useRef<HTMLButtonElement>(null)
  const cancelPackage = useCancelPackage(id)
  const removePackage = useRemovePackage(id, onRemoved)
  const clearErrors = () => {
    cancelPackage.reset()
    removePackage.reset()
  }
  const errorMessage = useRowError(
    cancelPackage.error?.message ?? removePackage.error?.message,
    clearErrors,
  )

  const recipientName = getRecipientName(item)
  const deliveryText = getDeliveryText(item)
  const canCancel = cancellableStatuses.includes(status)
  const canRemove = status !== 'inDelivery'
  // The package was cancelled, or it has changed in the meantime.
  if (question && !(question === 'cancel' ? canCancel : canRemove)) {
    setQuestion(undefined)
  }

  // When the question leaves the page with the keyboard, the first button takes it.
  const focusFirstButton = useEffectEvent(() => {
    if (document.activeElement !== document.body) return
    const button = buttons.current?.querySelector<HTMLElement>('a, button')
    button?.focus({ preventScroll: true })
  })
  useEffect(() => {
    if (question) return () => focusFirstButton()
  }, [question])

  // The same when the whole row leaves the page
  const isRemoving = useRef(false)
  const leave = useEffectEvent(() => {
    if (isRemoving.current && document.activeElement === document.body) {
      onLeave()
    }
  })
  useEffect(() => () => leave(), [])

  const ask = (next: Question) => {
    onKeep()
    clearErrors()
    setQuestion(next)
  }
  const keep = () => {
    const opener = question === 'cancel' ? cancelButton : removeButton
    flushSync(() => setQuestion(undefined))
    clearErrors()
    opener.current?.focus({ preventScroll: true })
  }
  const remove = () => {
    isRemoving.current = true
    removePackage.mutate(undefined, {
      onError: () => {
        isRemoving.current = false
      },
    })
  }

  const titleForScreenReaders = <span className="sr-only"> {title}</span>

  return (
    <li ref={row} className="border-t border-ps-800 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <RowDetails
          title={title}
          status={statusLabels[status]}
          extra={
            <>
              {recipientName && <p>Reserved by {recipientName}</p>}
              {deliveryText && <p>{deliveryText}</p>}
            </>
          }
        >
          {item.businessName} · {formatPrice(item)} · Posted{' '}
          {formatFullDate(item.createdAt)}
        </RowDetails>

        {question === 'cancel' ? (
          <CancelQuestion
            key="cancel"
            question={
              recipientName
                ? `Cancel this package? ${recipientName} has reserved it.`
                : 'Cancel this package?'
            }
            label={`Cancel ${title}`}
            isPending={cancelPackage.isPending}
            onConfirm={() => cancelPackage.mutate()}
            onKeep={keep}
          />
        ) : question === 'remove' ? (
          <CancelQuestion
            key="remove"
            question={`Remove ${title} for good? This cannot be undone.`}
            label={`Remove ${title}`}
            confirmText="Yes, remove"
            isPending={removePackage.isPending}
            onConfirm={remove}
            onKeep={keep}
          />
        ) : (
          <div ref={buttons} className="flex flex-wrap gap-3">
            <Button to={`/packages/${id}`} variant="ghost" size="small">
              View{titleForScreenReaders}
            </Button>
            {!item.sponsored && (
              <Button
                ref={editButton}
                variant="ghost"
                size="small"
                aria-expanded={isEditing}
                onClick={() => {
                  onKeep()
                  toggleEditing()
                }}
              >
                Edit{titleForScreenReaders}
              </Button>
            )}
            {canCancel && (
              <Button
                ref={cancelButton}
                variant="ghost"
                size="small"
                onClick={() => ask('cancel')}
              >
                Cancel{titleForScreenReaders}
              </Button>
            )}
            {canRemove && (
              <Button
                ref={removeButton}
                variant="ghost"
                size="small"
                onClick={() => ask('remove')}
              >
                Remove{titleForScreenReaders}
              </Button>
            )}
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="mt-4">
          <FormError message={errorMessage} />
        </div>
      )}
      {isEditing && (
        <EditPackageForm item={item} onClose={closeEditing} onlyChanges />
      )}
    </li>
  )
}

export default AdminPackageRow
