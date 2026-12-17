import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import {
  isActiveReservation,
  useMyReservations,
} from '../../hooks/useReservations.ts'
import ReservationRow from './ReservationRow.tsx'
import TabbedListSection from './TabbedListSection.tsx'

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
      isActive={isActiveReservation}
      Row={ReservationRow}
    />
  )
}

export default YourReservationsSection
