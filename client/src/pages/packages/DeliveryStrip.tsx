import { useMyDeliveries } from '../../hooks/useDeliveries.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import Strip from './Strip.tsx'

// Reminds a volunteer of the delivery they accepted. Nothing without one, and nothing before
// the list of packages shows. It stays on the page meanwhile, so that a failed answer is not
// asked for again each time the list shows.
function DeliveryStrip({ isListShown }: { isListShown: boolean }) {
  const { data } = useMyDeliveries(true)
  const active = data?.find(isActiveReservation)
  if (!active || !isListShown) return null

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
