import type { PackageStatus, PackageStatusData } from '@zfw/shared'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import {
  getDeliveryText,
  getRecipientName,
  getVolunteerName,
  type Package,
  useCancelPackage,
  useSetPackageStatus,
} from '../../hooks/usePackages.ts'
import { useConfirmPickup } from '../../hooks/useReservations.ts'
import { getFieldErrors } from '../../hooks/useSubmitForm.ts'
import {
  categoryLabels,
  formatDeadline,
  formatPrice,
  isPastDeadline,
  statusLabels,
} from '../../utils/packageText.ts'
import EditPackageForm from './EditPackageForm.tsx'
import { useRowError } from './listError.ts'
import PickupForm from './PickupForm.tsx'
import RowDetails from './RowDetails.tsx'

type Step = { label: string; status: PackageStatusData['status'] }

const startPreparing: Step = { label: 'Start preparing', status: 'preparing' }
const markAsReady: Step = { label: 'Mark as ready', status: 'ready' }

// What the donator can do next, for a package that waits for its recipient
const nextSteps: Partial<Record<PackageStatus, Step[]>> = {
  reserved: [startPreparing, markAsReady],
  preparing: [markAsReady],
  ready: [],
}

type PackageRowProps = {
  item: Package
  isActive: boolean
  // Puts the keyboard on the tab, when this row has left the list with it
  onLeave: () => void
}

// One of the donator's own packages, with what can be done with it
function PackageRow({ item, isActive, onLeave }: PackageRowProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isAsking, setIsAsking] = useState(false)
  // The reservation whose pickup form is open, so that the form does not stay open for the
  // next one.
  const [confirmingId, setConfirmingId] = useState<string>()
  const buttons = useRef<HTMLDivElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const confirmButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)

  const steps = nextSteps[item.status]
  const reservationId = steps && item.reservation?.id
  const recipientName = getRecipientName(item)
  const deliveryText = getDeliveryText(item)
  // A package In delivery has left the business.
  const canCancel = isActive && item.status !== 'inDelivery'
  const isConfirming =
    reservationId !== undefined && reservationId === confirmingId

  const setStatus = useSetPackageStatus(item.id)
  useKeepFocus(setStatus.isPending)
  const confirmPickup = useConfirmPickup(reservationId ?? '')
  const cancelPackage = useCancelPackage(item.id)
  const actionError =
    cancelPackage.error?.message ??
    setStatus.error?.message ??
    // An error about the code is shown under its field.
    (getFieldErrors(confirmPickup.error).length === 0
      ? confirmPickup.error?.message
      : undefined)
  // For when something else is started
  const clearErrors = () => {
    cancelPackage.reset()
    setStatus.reset()
    confirmPickup.reset()
  }
  const errorMessage = useRowError(actionError, clearErrors)

  // An action can take the pressed button off the page, alone or with the whole row. The
  // keyboard then goes to the first button that is left, or to the tab.
  const hasActed = useRef(false)
  const keepKeyboard = useEffectEvent((isRowGone: boolean) => {
    // The open question also goes when the package was collected in the meantime.
    const isQuestionGone = isAsking && !canCancel && !isRowGone
    if (
      (hasActed.current || isQuestionGone) &&
      document.activeElement === document.body
    ) {
      if (isRowGone) onLeave()
      else focusButton()
    }
    if (!isRowGone) hasActed.current = false
  })
  useEffect(() => keepKeyboard(false), [item.status, reservationId])
  useEffect(() => () => keepKeyboard(true), [])

  function focusButton(button?: HTMLElement | null) {
    const target =
      button ?? buttons.current?.querySelector<HTMLElement>('a, button')
    target?.focus({ preventScroll: true })
  }

  // Closing something puts the keyboard back on the button that opened it.
  const closeEditing = () => {
    flushSync(() => setIsEditing(false))
    focusButton(editButton.current)
  }
  const closeConfirming = () => {
    flushSync(() => setConfirmingId(undefined))
    focusButton(confirmButton.current)
  }
  const keep = () => {
    flushSync(() => setIsAsking(false))
    cancelPackage.reset()
    focusButton(cancelButton.current)
  }

  const titleForScreenReaders = <span className="sr-only"> {item.title}</span>

  return (
    <li className="border-t border-ps-800 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
        <RowDetails
          title={item.title}
          status={
            isPastDeadline(item) ? 'Deadline passed' : statusLabels[item.status]
          }
          extra={
            <>
              {recipientName && <p>Reserved by {recipientName}</p>}
              {deliveryText && <p>{deliveryText}</p>}
            </>
          }
        >
          {categoryLabels[item.category]} · {formatPrice(item)} ·{' '}
          {formatDeadline(item.pickupUntil)}
        </RowDetails>

        {isAsking && canCancel ? (
          <CancelQuestion
            question={
              steps && recipientName
                ? `Cancel this package? ${recipientName} has reserved it.`
                : 'Cancel this package?'
            }
            label={`Cancel ${item.title}`}
            isPending={cancelPackage.isPending}
            onConfirm={() => {
              hasActed.current = true
              cancelPackage.mutate()
            }}
            onKeep={keep}
          />
        ) : (
          <div ref={buttons} className="flex flex-wrap gap-3">
            {steps?.map(({ label, status }) => (
              <Button
                key={status}
                variant="ghost"
                size="small"
                disabled={
                  setStatus.isPending && setStatus.variables.status === status
                }
                onClick={() => {
                  clearErrors()
                  hasActed.current = true
                  setStatus.mutate({ status })
                }}
              >
                {label}
                {titleForScreenReaders}
              </Button>
            ))}
            {reservationId && (
              <Button
                ref={confirmButton}
                variant="ghost"
                size="small"
                aria-expanded={isConfirming}
                onClick={() => {
                  clearErrors()
                  setConfirmingId(isConfirming ? undefined : reservationId)
                }}
              >
                Confirm pickup{titleForScreenReaders}
              </Button>
            )}
            <Button to={`/packages/${item.id}`} variant="ghost" size="small">
              View{titleForScreenReaders}
            </Button>
            {!item.sponsored && item.status === 'announced' && (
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
            {canCancel && (
              <Button
                ref={cancelButton}
                variant="ghost"
                size="small"
                onClick={() => {
                  clearErrors()
                  setConfirmingId(undefined)
                  setIsAsking(true)
                }}
              >
                Cancel{titleForScreenReaders}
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
      {isConfirming && (
        <PickupForm
          packageTitle={item.title}
          recipientName={recipientName}
          volunteerName={getVolunteerName(item)}
          mutation={confirmPickup}
          onSubmit={() => {
            hasActed.current = true
          }}
          onClose={closeConfirming}
        />
      )}
      {isEditing && <EditPackageForm item={item} onClose={closeEditing} />}
    </li>
  )
}

export default PackageRow
