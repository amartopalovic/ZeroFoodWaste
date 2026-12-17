import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'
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
import RowDetails from './RowDetails.tsx'

type PackageRowProps = {
  item: Package
  isActive: boolean
  onLeave: () => void
}

// One of the donator's own packages, with what can be done with it
function PackageRow({ item, isActive, onLeave }: PackageRowProps) {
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
      onLeave()
    }
  }

  return (
    <li ref={row} className="border-t border-ps-800 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <RowDetails
          title={item.title}
          status={
            isPastDeadline(item) ? 'Deadline passed' : statusLabels[item.status]
          }
        >
          {categoryLabels[item.category]} · {formatPrice(item)} ·{' '}
          {formatDeadline(item.pickupUntil)}
        </RowDetails>

        {isAsking ? (
          <CancelQuestion
            question="Cancel this package?"
            label={`Cancel ${item.title}`}
            isPending={cancelPackage.isPending}
            onConfirm={cancel}
            onKeep={keep}
          />
        ) : (
          <div className="flex flex-wrap gap-3">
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
