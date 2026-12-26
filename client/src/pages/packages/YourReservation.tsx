import FormError from '../../components/ui/FormError.tsx'
import QuestionButton from '../../components/ui/QuestionButton.tsx'
import type { Package } from '../../hooks/usePackages.ts'
import {
  canCollect,
  type Reservation,
  useCancelReservation,
} from '../../hooks/useReservations.ts'
import { formatPrice, getDeliveryPayment } from '../../utils/packageText.ts'
import BigPickupCode from './BigPickupCode.tsx'
import DetailsBox from './DetailsBox.tsx'
import PhoneLine from './PhoneLine.tsx'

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
    <DetailsBox title={title}>
      {canCollect(reservation) && pickupCode && (
        <>
          <BigPickupCode code={pickupCode} />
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
      <PhoneLine label="Call the volunteer:" phone={volunteer?.phone} />
      <PhoneLine label="Call the business:" phone={businessPhone} />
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
    </DetailsBox>
  )
}

type CancelReservationProps = {
  id: string
  onPress: () => void
}

function CancelReservation({ id, onPress }: CancelReservationProps) {
  const cancelReservation = useCancelReservation(id)

  return (
    <>
      <QuestionButton
        label="Cancel reservation"
        question="Cancel your reservation?"
        isPending={cancelReservation.isPending}
        onConfirm={() => {
          onPress()
          cancelReservation.mutate()
        }}
        onKeep={cancelReservation.reset}
      />
      {cancelReservation.error && (
        <div className="mt-4">
          <FormError message={cancelReservation.error.message} />
        </div>
      )}
    </>
  )
}

export default YourReservation
