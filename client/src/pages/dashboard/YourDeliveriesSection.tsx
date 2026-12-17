import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { useMyDeliveries } from '../../hooks/useDeliveries.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import DeliveryRow from './DeliveryRow.tsx'
import TabbedListSection from './TabbedListSection.tsx'

function YourDeliveriesSection() {
  return (
    <TabbedListSection
      title="Your deliveries"
      query={useMyDeliveries(true)}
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
