import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { useMyDeliveries } from '../../hooks/useDeliveries.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import DeliveryRow from './DeliveryRow.tsx'
import TabbedListSection from './TabbedListSection.tsx'

// A volunteer who is not verified gets only a package they already collected, so that
// they can deliver it (18). For them the section is there only while they have one, or
// when it cannot be loaded.
function YourDeliveriesSection({ isVerified }: { isVerified: boolean }) {
  const query = useMyDeliveries(true)
  const hasNothing = query.error === null && !query.data?.length
  if (!isVerified && hasNothing) return null

  return (
    <TabbedListSection
      title="Your deliveries"
      query={query}
      loadingText="Loading deliveries…"
      emptyActive={
        <>
          You have no active delivery.{' '}
          <Link to="/packages" className={linkStyle}>
            Find a delivery request
          </Link>
        </>
      }
      emptyFinished="Nothing here yet."
      isActive={isActiveReservation}
      Row={DeliveryRow}
    />
  )
}

export default YourDeliveriesSection
