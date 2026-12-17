import {
  ACTIVE_RESERVATION_STATUSES,
  type ReservationDocument,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'

type ReservationFields = Pick<
  ReservationDocument,
  | 'id'
  | 'method'
  | 'status'
  | 'statusHistory'
  | 'pickupCode'
  | 'cancelledBy'
  | 'createdAt'
>

// The accounts that belong to a reservation. One is missing when it was deleted.
type People = {
  donator: Pick<UserDocument, 'phone'> | null
  volunteer?: Pick<UserDocument, 'name' | 'phone'> | null
}

// A reservation as only the recipient who made it may see it. A cancelled one has no use for
// the pickup code and the business's phone number any more, and the volunteer's phone number
// is only for arranging the handover.
export function toReservationAnswer(
  reservation: ReservationFields,
  { donator, volunteer }: People,
) {
  const isCancelled = reservation.status === 'cancelled'
  const isActive = ACTIVE_RESERVATION_STATUSES.some(
    (status) => status === reservation.status,
  )

  return {
    id: reservation.id as string,
    method: reservation.method,
    status: reservation.status,
    statusHistory: reservation.statusHistory.map(({ status, at }) => ({
      status,
      at,
    })),
    pickupCode: isCancelled ? undefined : reservation.pickupCode,
    businessPhone: isCancelled ? undefined : (donator?.phone ?? undefined),
    volunteer: volunteer
      ? {
          name: volunteer.name,
          phone: isActive ? (volunteer.phone ?? undefined) : undefined,
        }
      : undefined,
    cancelledBy: reservation.cancelledBy ?? undefined,
    createdAt: reservation.createdAt,
  }
}
