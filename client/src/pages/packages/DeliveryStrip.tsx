import { useMyDeliveries } from '../../hooks/useDeliveries.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import Strip from './Strip.tsx'

// Reminds a volunteer of the delivery they accepted. Nothing without one.
function DeliveryStrip() {
  const { data } = useMyDeliveries(true)
  const active = data?.find(isActiveReservation)
  if (!active) return null

  const { id, title, businessName } = active.package
  return (
    <Strip
      label="Your delivery"
      text={`You have an active delivery: ${title}, ${businessName}.`}
      link="View delivery"
      to={`/packages/${id}`}
    />
  )
}

export default DeliveryStrip
