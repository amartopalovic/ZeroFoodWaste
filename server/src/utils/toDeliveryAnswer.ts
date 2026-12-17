import type { PackageDocument } from '../models/Package.ts'
import {
  ACTIVE_RESERVATION_STATUSES,
  type ReservationDocument,
  WAITING_RESERVATION_STATUSES,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { toPin } from './point.ts'
import { toPackageAnswer } from './toPackageAnswer.ts'

type DeliveryFields = Pick<
  ReservationDocument,
  'id' | 'status' | 'createdAt' | 'deliveryPin'
> & { package: PackageDocument }

type OwnDeliveryFields = DeliveryFields &
  Pick<ReservationDocument, 'deliveryAddress' | 'pickupCode'> & {
    // Missing when the account was deleted
    recipient: Pick<UserDocument, 'name' | 'phone'> | null
    donator: Pick<UserDocument, 'phone'> | null
  }

// What is left of a delivery after it has ended
function toEndedDeliveryAnswer(delivery: DeliveryFields) {
  return {
    id: delivery.id as string,
    status: delivery.status,
    createdAt: delivery.createdAt,
    package: toPackageAnswer(delivery.package),
  }
}

// An open request as every volunteer may see it. The pin is all they learn about the
// recipient.
export function toOpenDeliveryAnswer(delivery: DeliveryFields) {
  return {
    ...toEndedDeliveryAnswer(delivery),
    deliveryPin: toPin(delivery.deliveryPin),
  }
}

// A delivery as only the volunteer who accepted it may see it
export function toOwnDeliveryAnswer(delivery: OwnDeliveryFields) {
  const isIn = (statuses: string[]) => statuses.includes(delivery.status)
  if (!isIn(ACTIVE_RESERVATION_STATUSES)) return toEndedDeliveryAnswer(delivery)

  const { recipient, donator } = delivery
  return {
    ...toOpenDeliveryAnswer(delivery),
    deliveryAddress: delivery.deliveryAddress ?? undefined,
    recipient: recipient
      ? { name: recipient.name, phone: recipient.phone ?? undefined }
      : undefined,
    businessPhone: donator?.phone ?? undefined,
    // The volunteer shows it at the counter, and has no use for it after that.
    pickupCode: isIn(WAITING_RESERVATION_STATUSES)
      ? delivery.pickupCode
      : undefined,
  }
}
