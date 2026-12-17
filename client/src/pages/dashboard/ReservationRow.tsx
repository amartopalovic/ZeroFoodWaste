import {
  canCollect,
  type ReservationWithPackage,
} from '../../hooks/useReservations.ts'
import { statusLabels } from '../../utils/packageText.ts'
import SimpleRow from './SimpleRow.tsx'

const cancelledLabels = {
  recipient: 'Cancelled by you',
  donator: 'Cancelled by the business',
  admin: 'Cancelled by the admin',
}

// Goes by the status of the reservation. The package may be announced again for others.
function getStatusLabel({ status, cancelledBy }: ReservationWithPackage) {
  if (status === 'pickedUp') return 'Collected'
  if (status === 'cancelled' && cancelledBy) return cancelledLabels[cancelledBy]
  return statusLabels[status]
}

type ReservationRowProps = {
  item: ReservationWithPackage
  isActive: boolean
}

// One of the recipient's own reservations
function ReservationRow({ item: reservation, isActive }: ReservationRowProps) {
  return (
    <SimpleRow
      item={reservation.package}
      status={getStatusLabel(reservation)}
      pickupCode={canCollect(reservation) ? reservation.pickupCode : undefined}
      isActive={isActive}
      createdAt={reservation.createdAt}
    />
  )
}

export default ReservationRow
