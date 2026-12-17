import type { ReservationMethod } from '@zfw/shared'
import type { PackageDocument } from '../models/Package.ts'
import {
  DROPPED_RESERVATION_STATUSES,
  Reservation,
} from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { toPackageAnswer } from '../utils/toPackageAnswer.ts'
import { toReservationAnswer } from '../utils/toReservationAnswer.ts'

// Builds the answer for packages as this user may see them. A package that is reserved or
// picked up gets "reservation", but only for those who may know about it:
// - the recipient who reserved it gets their reservation with the pickup code
// - the owner and the admin get the names of the recipient and the volunteer, and the id to
//   confirm the pickup with
// A volunteer sees their deliveries elsewhere (deliveryService).
// What a user may not see is not even loaded from the database.
export async function answerPackages(
  viewer: UserDocument,
  items: PackageDocument[],
) {
  const reservations = await loadReservations(viewer, items)
  return items.map((item) => ({
    ...toPackageAnswer(item),
    reservation: reservations.get(item.id),
  }))
}

export async function answerPackage(
  viewer: UserDocument,
  item: PackageDocument,
) {
  const [answer] = await answerPackages(viewer, [item])
  return answer
}

type ReservationAnswer =
  | ReturnType<typeof toReservationAnswer>
  | {
      id: string
      method: ReservationMethod
      recipientName: string | undefined
      volunteerName: string | undefined
    }

// By the id of the package
async function loadReservations(
  viewer: UserDocument,
  items: PackageDocument[],
): Promise<Map<string, ReservationAnswer>> {
  const ofThesePackages = {
    package: { $in: items.map((item) => item._id) },
    status: { $nin: DROPPED_RESERVATION_STATUSES },
  }

  if (viewer.role === 'recipient') {
    const own = await Reservation.find({
      ...ofThesePackages,
      recipient: viewer._id,
    })
      .select('+pickupCode')
      .populate<{ donator: Pick<UserDocument, 'phone'> | null }>(
        'donator',
        'phone',
      )
      .populate<{ volunteer: Pick<UserDocument, 'name' | 'phone'> | null }>(
        'volunteer',
        'name phone',
      )
    return new Map(
      own.map((reservation) => [
        reservation.package.toString(),
        toReservationAnswer(reservation, reservation),
      ]),
    )
  }

  if (viewer.role === 'donator' || viewer.role === 'admin') {
    const received = await Reservation.find({
      ...ofThesePackages,
      ...(viewer.role === 'donator' && { donator: viewer._id }),
    })
      .populate<{ recipient: Pick<UserDocument, 'name'> | null }>(
        'recipient',
        'name',
      )
      .populate<{ volunteer: Pick<UserDocument, 'name'> | null }>(
        'volunteer',
        'name',
      )
    return new Map(
      received.map(
        ({ id, method, package: packageId, recipient, volunteer }) => [
          packageId.toString(),
          // Without the name of someone who has deleted their account
          {
            id: id as string,
            method,
            recipientName: recipient?.name,
            volunteerName: volunteer?.name,
          },
        ],
      ),
    )
  }

  return new Map()
}
