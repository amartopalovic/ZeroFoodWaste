import type { ReservationDocument } from '../models/Reservation.ts'

type ReservationFields = Pick<
  ReservationDocument,
  'id' | 'status' | 'statusHistory' | 'pickupCode' | 'cancelledBy' | 'createdAt'
>

// A reservation as only the recipient who made it may see it. A cancelled one has no use for
// the pickup code and the phone number any more.
export function toReservationAnswer(
  reservation: ReservationFields,
  businessPhone?: string | null,
) {
  const isCancelled = reservation.status === 'cancelled'

  return {
    id: reservation.id as string,
    status: reservation.status,
    statusHistory: reservation.statusHistory.map(({ status, at }) => ({
      status,
      at,
    })),
    pickupCode: isCancelled ? undefined : reservation.pickupCode,
    businessPhone: isCancelled ? undefined : (businessPhone ?? undefined),
    cancelledBy: reservation.cancelledBy ?? undefined,
    createdAt: reservation.createdAt,
  }
}
