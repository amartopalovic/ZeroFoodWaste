import type { ReservationStatus } from '@zfw/shared'
import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { useMyReservations } from '../../hooks/useReservations.ts'
import ReservationRow from './ReservationRow.tsx'
import TabbedListSection from './TabbedListSection.tsx'

// A reservation in any other status is finished.
const ACTIVE_STATUSES: ReservationStatus[] = ['reserved', 'preparing', 'ready']

function YourReservationsSection() {
  return (
    <TabbedListSection
      title="Your reservations"
      query={useMyReservations()}
      loadingText="Loading reservations…"
      emptyActive={
        <>
          You have no active reservation.{' '}
          <Link to="/packages" className={linkStyle}>
            Find a package
          </Link>
        </>
      }
      emptyFinished="Nothing here yet."
      isActive={({ status }) => ACTIVE_STATUSES.includes(status)}
      Row={ReservationRow}
    />
  )
}

export default YourReservationsSection
