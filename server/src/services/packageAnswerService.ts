import type { PackageDocument } from '../models/Package.ts'
import { Reservation } from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { toPackageAnswer } from '../utils/toPackageAnswer.ts'
import { toReservationAnswer } from '../utils/toReservationAnswer.ts'

// Builds the answer for packages as this user may see them. A package that is reserved or
// picked up gets "reservation", but only for those who may know about it:
// - the recipient who reserved it gets their reservation with the pickup code
// - the owner and the admin get the recipient's name, and the id to confirm the pickup with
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
  | { id: string; recipientName: string | undefined }

// By the id of the package
async function loadReservations(
  viewer: UserDocument,
  items: PackageDocument[],
): Promise<Map<string, ReservationAnswer>> {
  const ofThesePackages = {
    package: { $in: items.map((item) => item._id) },
    status: { $ne: 'cancelled' as const },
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
    return new Map(
      own.map((reservation) => [
        reservation.package.toString(),
        toReservationAnswer(reservation, reservation.donator?.phone),
      ]),
    )
  }

  if (viewer.role === 'donator' || viewer.role === 'admin') {
    const received = await Reservation.find({
      ...ofThesePackages,
      ...(viewer.role === 'donator' && { donator: viewer._id }),
    }).populate<{ recipient: Pick<UserDocument, 'name'> | null }>(
      'recipient',
      'name',
    )
    return new Map(
      received.map(({ id, package: packageId, recipient }) => [
        packageId.toString(),
        // Without a name when the recipient has deleted their account
        { id: id as string, recipientName: recipient?.name },
      ]),
    )
  }

  return new Map()
}
