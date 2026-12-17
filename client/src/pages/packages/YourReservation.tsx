import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import PickupCode from '../../components/ui/PickupCode.tsx'
import type { Package } from '../../hooks/usePackages.ts'
import {
  canCollect,
  type Reservation,
  useCancelReservation,
} from '../../hooks/useReservations.ts'
import {
  formatPrice,
  getDeliveryPayment,
  toPhoneLink,
} from '../../utils/packageText.ts'

type YourReservationProps = {
  item: Package
  reservation: Reservation
  // When the recipient confirms cancelling
  onPress: () => void
}

// What the recipient who reserved this package needs to get it
function YourReservation({ item, reservation, onPress }: YourReservationProps) {
  const { id, method, status, volunteer, pickupCode, businessPhone } =
    reservation
  if (status === 'pickedUp' || status === 'delivered') {
    return (
      <p className="text-[20px] font-semibold">
        {status === 'pickedUp'
          ? 'You collected this package.'
          : 'Your package was delivered.'}
      </p>
    )
  }

  const isDelivery = method === 'delivery'
  const isPriced = item.priceType === 'symbolic'
  let title = 'Your pickup code'
  if (volunteer) {
    title =
      status === 'inDelivery'
        ? `${volunteer.name} is on the way with your package.`
        : `${volunteer.name} will deliver it.`
  }

  return (
    <section
      aria-labelledby="your-reservation"
      className="w-full max-w-[640px] rounded-lg border border-ps-700 bg-ps-900 p-6"
    >
      {/* Screen readers announce it when a volunteer accepts or gives up. */}
      <h2
        id="your-reservation"
        aria-live="polite"
        className="text-[28px] leading-[1.1] font-extrabold font-stretch-90% wrap-anywhere not-last:mb-5"
      >
        {title}
      </h2>
      {canCollect(reservation) && pickupCode && (
        <>
          <p className="my-5 leading-none">
            <PickupCode
              code={pickupCode}
              className="block text-[clamp(72px,9vw,112px)]"
            />
          </p>
          <p>
            {isDelivery
              ? 'Waiting for a volunteer. If nobody accepts, you can collect it yourself with this code.'
              : 'Show this code at the counter.'}
          </p>
        </>
      )}
      {isPriced && (
        <p>
          {isDelivery
            ? getDeliveryPayment(item)
            : `Pay ${formatPrice(item)} in cash when you collect it.`}
        </p>
      )}
      {volunteer?.phone && (
        <PhoneLine label="Call the volunteer:" phone={volunteer.phone} />
      )}
      {businessPhone && (
        <PhoneLine label="Call the business:" phone={businessPhone} />
      )}
      {status !== 'inDelivery' && (
        <div className="mt-6">
          {status === 'ready' ? (
            <p className="text-ps-200">
              It's ready, so it can no longer be cancelled.
            </p>
          ) : (
            <CancelReservation id={id} onPress={onPress} />
          )}
        </div>
      )}
    </section>
  )
}

function PhoneLine({ label, phone }: { label: string; phone: string }) {
  return (
    <p className="mt-4">
      {label}{' '}
      <a href={toPhoneLink(phone)} className={linkStyle}>
        {phone}
      </a>
    </p>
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
