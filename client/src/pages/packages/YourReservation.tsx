import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'
import FormError from '../../components/ui/FormError.tsx'
import type { Package } from '../../hooks/usePackages.ts'
import {
  type Reservation,
  useCancelReservation,
} from '../../hooks/useReservations.ts'
import { formatPrice, toPhoneLink } from '../../utils/packageText.ts'
import { linkStyle } from './linkStyle.ts'

type YourReservationProps = {
  item: Package
  reservation: Reservation
  // When the recipient confirms cancelling
  onPress: () => void
}

// What the recipient who reserved this package needs to collect it
function YourReservation({ item, reservation, onPress }: YourReservationProps) {
  const { id, pickupCode = '', businessPhone } = reservation
  if (item.status === 'pickedUp') {
    return (
      <p className="text-[20px] font-semibold">You collected this package.</p>
    )
  }

  return (
    <section
      aria-labelledby="pickup-code"
      className="w-full max-w-[640px] rounded-lg border border-ps-700 bg-ps-900 p-6"
    >
      <h2
        id="pickup-code"
        className="text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
      >
        Your pickup code
      </h2>
      <p className="my-5 text-[clamp(72px,9vw,112px)] leading-none font-black tracking-[0.08em] text-ps-400 tabular-nums">
        <span aria-hidden="true">{pickupCode}</span>
        {/* The commas make screen readers read digits, not one number. */}
        <span className="sr-only">{[...pickupCode].join(', ')}</span>
      </p>
      <p>Show this code at the counter.</p>
      {item.priceType === 'symbolic' && (
        <p>Pay {formatPrice(item)} in cash when you collect it.</p>
      )}
      {businessPhone && (
        <p className="mt-4">
          Call the business:{' '}
          <a href={toPhoneLink(businessPhone)} className={linkStyle}>
            {businessPhone}
          </a>
        </p>
      )}
      <div className="mt-6">
        {item.status === 'ready' ? (
          <p className="text-ps-200">
            It's ready, so it can no longer be cancelled.
          </p>
        ) : (
          <CancelReservation id={id} onPress={onPress} />
        )}
      </div>
    </section>
  )
}

type CancelReservationProps = {
  id: string
  onPress: () => void
}

function CancelReservation({ id, onPress }: CancelReservationProps) {
  const [isAsking, setIsAsking] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const cancelReservation = useCancelReservation(id)

  // Puts the keyboard back on the button that opened the question.
  const keep = () => {
    flushSync(() => setIsAsking(false))
    cancelReservation.reset()
    button.current?.focus()
  }

  const cancel = () => {
    onPress()
    cancelReservation.mutate()
  }

  return (
    <>
      {isAsking ? (
        <CancelQuestion
          question="Cancel your reservation?"
          label="Cancel reservation"
          isPending={cancelReservation.isPending}
          onConfirm={cancel}
          onKeep={keep}
        />
      ) : (
        <Button
          ref={button}
          variant="ghost"
          size="small"
          onClick={() => setIsAsking(true)}
        >
          Cancel reservation
        </Button>
      )}
      {cancelReservation.error && (
        <div className="mt-4">
          <FormError message={cancelReservation.error.message} />
        </div>
      )}
    </>
  )
}

export default YourReservation
