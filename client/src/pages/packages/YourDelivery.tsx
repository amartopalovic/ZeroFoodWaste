import FormError from '../../components/ui/FormError.tsx'
import QuestionButton from '../../components/ui/QuestionButton.tsx'
import {
  type Delivery,
  useGiveUpDelivery,
  useSetDelivered,
} from '../../hooks/useDeliveries.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import { getVolunteerPayment } from '../../utils/packageText.ts'
import BigPickupCode from './BigPickupCode.tsx'
import DetailsBox from './DetailsBox.tsx'
import PhoneLine from './PhoneLine.tsx'

type YourDeliveryProps = {
  delivery: Delivery
  // Called when the volunteer confirms that they give it up or have delivered it
  onPress: () => void
}

// What the volunteer who accepted this delivery needs to collect and deliver the package
function YourDelivery({ delivery, onPress }: YourDeliveryProps) {
  const giveUp = useGiveUpDelivery()
  const setDelivered = useSetDelivered()

  const { id, status, package: item, recipient, pickupCode } = delivery
  if (status === 'delivered') {
    return (
      <p className="text-[20px] font-semibold">You delivered this package.</p>
    )
  }
  // An expired one. The page itself says that the deadline has passed.
  if (!isActiveReservation(delivery)) return null

  const isCollected = status === 'inDelivery'
  const payment = item.priceType === 'symbolic' && (
    <p className={isCollected ? 'mt-4' : ''}>{getVolunteerPayment(item)}</p>
  )
  const place = [recipient?.name, delivery.deliveryAddress]
    .filter(Boolean)
    .join(', ')
  const contact = (
    <>
      {place && (
        <p className={`wrap-anywhere ${isCollected ? '' : 'mt-4'}`}>
          Deliver to: {place}
        </p>
      )}
      <PhoneLine label="Call the recipient:" phone={recipient?.phone} />
    </>
  )

  // The error stays readable when the package was collected while the volunteer gave it up.
  const error = giveUp.error ?? setDelivered.error
  const reset = () => {
    giveUp.reset()
    setDelivered.reset()
  }

  return (
    <DetailsBox
      title={
        isCollected
          ? // A name such as Amar T. already ends the sentence.
            `Bring the package to ${recipient?.name ?? 'the recipient'}.`.replace(
              /\.\.$/,
              '.',
            )
          : 'Your pickup code'
      }
    >
      {isCollected ? (
        <>
          {contact}
          {payment}
        </>
      ) : (
        <>
          {pickupCode && <BigPickupCode code={pickupCode} />}
          <p>Show this code at the counter.</p>
          {payment}
          {contact}
          <PhoneLine
            label="Call the business:"
            phone={delivery.businessPhone}
          />
        </>
      )}
      <div className="mt-6">
        {isCollected ? (
          <QuestionButton
            key="delivered"
            label="Mark as delivered"
            isMain
            question="Did you hand over the package?"
            confirmText="Yes, delivered"
            keepText="Not yet"
            isPending={setDelivered.isPending}
            onConfirm={() => {
              onPress()
              reset()
              setDelivered.mutate(id)
            }}
            onKeep={reset}
          />
        ) : (
          <QuestionButton
            key="give-up"
            label="Give up delivery"
            question="Give up this delivery?"
            confirmText="Yes, give up"
            isPending={giveUp.isPending}
            onConfirm={() => {
              onPress()
              giveUp.mutate(id)
            }}
            onKeep={reset}
          />
        )}
      </div>
      {error && (
        <div className="mt-4">
          <FormError message={error.message} />
        </div>
      )}
    </DetailsBox>
  )
}

export default YourDelivery
