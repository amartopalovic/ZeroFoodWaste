import type { NotificationSwitch, NotificationType } from '@zfw/shared'
import { isObjectIdOrHexString, type Types } from 'mongoose'
import { Donation } from '../models/Donation.ts'
import {
  Notification,
  type NotificationDocument,
} from '../models/Notification.ts'
import { Package, type PackageDocument } from '../models/Package.ts'
import type { ReservationDocument } from '../models/Reservation.ts'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'

const LIST_LENGTH = 50

// The user's newest notifications, and how many are unread in all
export async function listNotificationsOf(user: UserDocument) {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: user._id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(LIST_LENGTH),
    Notification.countDocuments({ user: user._id, read: false }),
  ])
  return { notifications, unreadCount }
}

// Someone else's notification counts as one that does not exist.
export async function markAsRead(
  user: UserDocument,
  id: string,
): Promise<NotificationDocument> {
  const notification = isObjectIdOrHexString(id)
    ? await Notification.findOneAndUpdate(
        { _id: id, user: user._id },
        { read: true },
        { returnDocument: 'after' },
      )
    : null
  if (!notification) {
    throw new AppError(404, 'This notification does not exist.')
  }
  return notification
}

export async function markAllAsRead(user: UserDocument) {
  await Notification.updateMany({ user: user._id, read: false }, { read: true })
}

// Someone else's notification counts as one that does not exist.
export async function deleteNotification(user: UserDocument, id: string) {
  const { deletedCount } = isObjectIdOrHexString(id)
    ? await Notification.deleteOne({ _id: id, user: user._id })
    : { deletedCount: 0 }
  if (deletedCount === 0) {
    throw new AppError(404, 'This notification does not exist.')
  }
}

// Every one, when the user asks for it or deletes their account
export async function deleteNotificationsOf(user: UserDocument) {
  await Notification.deleteMany({ user: user._id })
}

// The other services call the functions below after their change has succeeded. These never
// throw: what cannot be written is logged, and the change stays.

export function notifyReserved(reservation: ReservationDocument) {
  return notify(reservation, async ({ title, businessName }) => {
    const recipientName = await getName(reservation.recipient)
    const notices: Notice[] = [
      {
        to: { _id: reservation.donator },
        group: 'packageReservations',
        type: 'packageReserved',
        message: sentence(`${recipientName} reserved ${title}`),
      },
    ]
    if (reservation.method === 'delivery') {
      notices.push({
        to: { role: 'volunteer' },
        group: 'deliveryRequests',
        type: 'deliveryRequested',
        message: sentence(
          `New delivery request: ${title} from ${businessName}`,
        ),
      })
    }
    return notices
  })
}

export function notifyPreparing(reservation: ReservationDocument) {
  return notify(reservation, ({ title, businessName }) => [
    {
      to: { _id: reservation.recipient },
      group: 'reservationUpdates',
      type: 'packagePreparing',
      message: sentence(`${businessName} is preparing ${title}`),
    },
  ])
}

export function notifyReady(reservation: ReservationDocument) {
  return notify(reservation, ({ title, businessName }) => {
    const notice = {
      type: 'packageReady' as const,
      message: sentence(`${title} is ready for pickup at ${businessName}`),
    }
    return [
      {
        ...notice,
        to: { _id: reservation.recipient },
        group: 'reservationUpdates',
      },
      ...toVolunteerOf(reservation, {
        ...notice,
        group: 'acceptedDeliveries',
      }),
    ]
  })
}

// When the donator or the admin has cancelled the package itself
export function notifyPackageCancelled(reservation: ReservationDocument) {
  return notify(reservation, (item) => [
    {
      to: { _id: reservation.recipient },
      group: 'reservationUpdates',
      type: 'packageCancelled',
      message: sentence(
        reservation.cancelledBy === 'admin'
          ? `${item.title} was cancelled by the admin`
          : `${item.businessName} cancelled ${item.title}`,
      ),
    },
    ...toCancelledVolunteer(reservation, item),
  ])
}

// When only the reservation was cancelled, by the recipient or because the admin blocked them
export function notifyReservationCancelled(reservation: ReservationDocument) {
  return notify(reservation, async (item) => [
    {
      to: { _id: reservation.donator },
      group: 'packageReservations',
      type: 'reservationCancelled',
      message: await describeCancelledReservation(reservation, item),
    },
    ...toCancelledVolunteer(reservation, item),
  ])
}

export function notifyExpired(reservation: ReservationDocument) {
  return notify(reservation, (item) => [
    {
      to: { _id: reservation.recipient },
      group: 'reservationUpdates',
      type: 'packageExpired',
      message: `Your reservation of ${item.title} expired because it was not collected in time.`,
    },
    {
      to: { _id: reservation.donator },
      group: 'packageReservations',
      type: 'packageExpired',
      message: `${item.title} expired. It was not collected in time.`,
    },
    ...toCancelledVolunteer(reservation, item),
  ])
}

const toCancelledVolunteer = (
  reservation: ReservationDocument,
  { title }: PackageDocument,
) =>
  toVolunteerOf(reservation, {
    group: 'acceptedDeliveries',
    type: 'deliveryCancelled',
    message: `The delivery of ${title} was cancelled.`,
  })

async function describeCancelledReservation(
  { recipient, cancelledBy }: ReservationDocument,
  { title, status }: PackageDocument,
) {
  const text = sentence(
    cancelledBy === 'admin'
      ? `The reservation of ${title} was cancelled by the admin`
      : `${await getName(recipient)} cancelled their reservation of ${title}`,
  )
  // After its deadline the package has expired, and nobody can reserve it again.
  return status === 'expired' ? text : `${text} It is available again.`
}

export function notifyAccepted(
  reservation: ReservationDocument,
  volunteer: UserDocument,
) {
  return notify(reservation, async ({ title }) => {
    const recipientName = await getName(reservation.recipient)
    return [
      {
        to: { _id: reservation.donator },
        group: 'packageDeliveries',
        type: 'deliveryAccepted',
        message: sentence(
          `${volunteer.name} will collect ${title} for ${recipientName}`,
        ),
      },
      {
        to: { _id: reservation.recipient },
        group: 'deliveryUpdates',
        type: 'deliveryAccepted',
        message: sentence(`${volunteer.name} will deliver ${title}`),
      },
    ]
  })
}

export function notifyNoVolunteer(reservation: ReservationDocument) {
  return notify(reservation, ({ title }) => [
    {
      to: { _id: reservation.recipient },
      group: 'deliveryUpdates',
      type: 'collectYourself',
      message: `No volunteer has accepted the delivery of ${title} yet. You can collect it yourself with your pickup code.`,
    },
  ])
}

export function notifyGivenUp(
  reservation: ReservationDocument,
  volunteer: UserDocument,
) {
  return notify(reservation, ({ title }) => [
    {
      to: { _id: reservation.recipient },
      group: 'deliveryUpdates',
      type: 'deliveryGivenUp',
      message: `${sentence(`${volunteer.name} can no longer deliver ${title}`)} You have a new pickup code.`,
    },
  ])
}

export function notifyOnItsWay(reservation: ReservationDocument) {
  return notify(reservation, async ({ title }) => {
    const volunteerName = await getName(reservation.volunteer)
    return [
      {
        to: { _id: reservation.recipient },
        group: 'deliveryUpdates',
        type: 'packageOnItsWay',
        message: sentence(`${volunteerName} is on the way with ${title}`),
      },
    ]
  })
}

export function notifyDelivered(reservation: ReservationDocument) {
  return notify(reservation, async ({ title }) => {
    const recipientName = await getName(reservation.recipient)
    return [
      {
        to: { _id: reservation.donator },
        group: 'packageDeliveries',
        type: 'packageDelivered',
        message: sentence(`${title} was delivered to ${recipientName}`),
      },
    ]
  })
}

// When a sponsored package has been collected, by its recipient or by a volunteer
export async function notifySponsor(item: PackageDocument) {
  if (!item.sponsorship) return
  try {
    const receipt = await Donation.findById(item.sponsorship)
    if (!receipt) return
    await write(item, {
      to: { _id: receipt.donor },
      group: 'sponsoredPackages',
      type: 'sponsoredPickup',
      message: sentence(`Your sponsored package was collected: ${item.title}`),
    })
  } catch (error) {
    logFailure(error)
  }
}

type Notice = {
  // One user, or every volunteer
  to: { _id: Types.ObjectId } | { role: 'volunteer' }
  // The switch that turns it off
  group: NotificationSwitch
  type: NotificationType
  message: string
}

async function notify(
  reservation: ReservationDocument,
  describe: (item: PackageDocument) => Notice[] | Promise<Notice[]>,
) {
  try {
    const item = await Package.findById(reservation.package).orFail()
    const notices = await describe(item)
    // One that fails does not stop the others.
    await Promise.all(
      notices.map((notice) => write(item, notice).catch(logFailure)),
    )
  } catch (error) {
    logFailure(error)
  }
}

function logFailure(error: unknown) {
  console.error('A notification could not be written:', error)
}

async function write(
  item: PackageDocument,
  { to, group, type, message }: Notice,
) {
  // A deleted account is not found, a blocked user is told nothing, and a switch that is
  // missing is on. The admin has no switches and is told nothing (13); a notice to every
  // volunteer replaces this condition on the role with its own.
  const users = await User.find({
    role: { $ne: 'admin' },
    ...to,
    ...('role' in to && { verification: 'verified' }),
    blocked: { $ne: true },
    [`notificationPreferences.${group}`]: { $ne: false },
  }).select('_id')
  await Notification.insertMany(
    users.map(({ _id }) => ({ user: _id, type, message, package: item._id })),
  )
}

// Nothing while no volunteer has accepted
function toVolunteerOf(
  { volunteer }: ReservationDocument,
  notice: Omit<Notice, 'to'>,
): Notice[] {
  return volunteer ? [{ ...notice, to: { _id: volunteer } }] : []
}

async function getName(id: Types.ObjectId | null | undefined) {
  const { name } = await User.findById(id).select('name').orFail()
  return name
}

// No second full stop after a name such as "Amar T."
function sentence(text: string) {
  return text.endsWith('.') ? text : `${text}.`
}
