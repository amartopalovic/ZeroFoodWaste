import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { type Package, useCancelPackage } from '../../hooks/usePackages.ts'
import {
  categoryLabels,
  formatDeadline,
  formatPrice,
  isPastDeadline,
  statusLabels,
} from '../../utils/packageText.ts'
import EditPackageForm from './EditPackageForm.tsx'

type PackageRowProps = {
  item: Package
  isActive: boolean
  onCancelled: () => void
}

// One of the donator's own packages, with what can be done with it
function PackageRow({ item, isActive, onCancelled }: PackageRowProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const cancelPackage = useCancelPackage(item.id)
  const titleForScreenReaders = <span className="sr-only"> {item.title}</span>

  // Closing something puts the keyboard back on the button that opened it.
  const closeEditing = () => {
    flushSync(() => setIsEditing(false))
    editButton.current?.focus()
  }
  const keep = () => {
    flushSync(() => setIsAsking(false))
    cancelPackage.reset()
    cancelButton.current?.focus()
  }

  const cancel = async () => {
    try {
      await cancelPackage.mutateAsync()
    } catch {
      // The message is shown in the row.
      return
    }
    // The row leaves the list, and the keyboard must not be lost with it.
    const focused = document.activeElement
    if (focused === document.body || row.current?.contains(focused)) {
      onCancelled()
    }
  }

  return (
    <li ref={row} className="border-t border-ps-800 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <div className="min-w-0 text-[16px] leading-snug wrap-anywhere">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h3 className="text-[20px] leading-[1.2] font-extrabold font-stretch-90%">
              {item.title}
            </h3>
            <p className="rounded-md border border-ps-700 px-2 py-0.5 text-[14px] leading-[normal] font-semibold font-stretch-semi-condensed text-ps-200">
              {isPastDeadline(item)
                ? 'Deadline passed'
                : statusLabels[item.status]}
            </p>
          </div>
          <p className="mt-1.5 text-ps-100">
            {categoryLabels[item.category]} · {formatPrice(item)} ·{' '}
            {formatDeadline(item.pickupUntil)}
          </p>
        </div>

        {isAsking ? (
          // The keys keep React from reusing the buttons, so that autoFocus works.
          <div
            key="question"
            role="group"
            aria-label={`Cancel ${item.title}`}
            className="flex flex-wrap items-center gap-3"
          >
            <p className="text-[16px] font-semibold">Cancel this package?</p>
            <Button
              variant="danger"
              size="small"
              disabled={cancelPackage.isPending}
              onClick={cancel}
            >
              Yes, cancel
            </Button>
            <Button variant="ghost" size="small" autoFocus onClick={keep}>
              Keep it
            </Button>
          </div>
        ) : (
          <div key="actions" className="flex flex-wrap gap-3">
            <Button to={`/packages/${item.id}`} variant="ghost" size="small">
              View{titleForScreenReaders}
            </Button>
            {item.status === 'announced' && (
              <Button
                ref={editButton}
                variant="ghost"
                size="small"
                aria-expanded={isEditing}
                onClick={() => setIsEditing(!isEditing)}
              >
                Edit{titleForScreenReaders}
              </Button>
            )}
            {isActive && (
              <Button
                ref={cancelButton}
                variant="ghost"
                size="small"
                onClick={() => setIsAsking(true)}
              >
                Cancel{titleForScreenReaders}
              </Button>
            )}
          </div>
        )}
      </div>

      {cancelPackage.error && (
        <div className="mt-4">
          <FormError message={cancelPackage.error.message} />
        </div>
      )}
      {isEditing && <EditPackageForm item={item} onClose={closeEditing} />}
    </li>
  )
}

export default PackageRow
