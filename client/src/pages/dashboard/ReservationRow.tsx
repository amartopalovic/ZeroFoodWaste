import Button from '../../components/ui/Button.tsx'
import PickupCode from '../../components/ui/PickupCode.tsx'
import {
  canCollect,
  type ReservationWithPackage,
} from '../../hooks/useReservations.ts'
import {
  formatDate,
  formatDeadline,
  formatPrice,
  statusLabels,
} from '../../utils/packageText.ts'
import RowDetails from './RowDetails.tsx'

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
  const { package: item, pickupCode, createdAt } = reservation

  return (
    <li className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4 border-t border-ps-800 py-5 first:border-t-0">
      <RowDetails
        title={item.title}
        status={getStatusLabel(reservation)}
        extra={
          canCollect(reservation) &&
          pickupCode && (
            <p>
              Pickup code:{' '}
              <PickupCode code={pickupCode} className="ml-1 text-[28px]" />
            </p>
          )
        }
      >
        {item.businessName} · {formatPrice(item)} ·{' '}
        {isActive ? formatDeadline(item.pickupUntil) : formatDate(createdAt)}
      </RowDetails>
      <Button to={`/packages/${item.id}`} variant="ghost" size="small">
        View<span className="sr-only"> {item.title}</span>
      </Button>
    </li>
  )
}

export default ReservationRow
