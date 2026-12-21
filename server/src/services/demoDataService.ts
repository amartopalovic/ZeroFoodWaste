import { NOTIFICATION_SWITCHES } from '@zfw/shared'
import { Notification } from '../models/Notification.ts'
import { Package, type PackageDocument } from '../models/Package.ts'
import { Reservation } from '../models/Reservation.ts'
import { User, type UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import {
  availablePackages,
  collectedPackage,
  deliveredPackage,
  DEMO_EMAIL_ENDING,
  DEMO_PASSWORD,
  type DemoAccountName,
  demoAccounts,
  type DemoPackage,
  requestedPackage,
  reservedPackage,
} from '../utils/demoDetails.ts'
import { deletePackage } from './adminPackageService.ts'
import { hashPassword, signUp } from './authService.ts'
import {
  acceptDelivery,
  giveUpWaitingDeliveryOf,
  setDelivered,
} from './deliveryService.ts'
import { deleteNotificationsOf } from './notificationService.ts'
import { cancelPackage, OPEN_STATUSES, postPackages } from './packageService.ts'
import {
  cancelWaitingReservationsOf,
  confirmPickup,
  reservePackage,
} from './reservationService.ts'
import { removeAccount, updateProfile } from './userService.ts'

const MINUTE_MS = 60 * 1000

// Creates the demo accounts and packages. The accounts that exist stay, with their details set
// back, and everything else of the demo is replaced.
export async function createDemoData() {
  await createIndexes()
  const oldUsers = await findDemoUsers()
  const replacedPackages = await removeDemoPackages(oldUsers)
  for (const user of oldUsers) {
    // A recipient with an active reservation could not make the one of the demo.
    await cancelWaitingReservationsOf(user, 'recipient')
    await giveUpWaitingDeliveryOf(user)
    await deleteNotificationsOf(user)
  }

  const names = Object.keys(demoAccounts) as DemoAccountName[]
  const passwordHash = await hashPassword(DEMO_PASSWORD)
  const users = {} as Record<DemoAccountName, UserDocument>
  for (const name of names) users[name] = await saveAccount(name, passwordHash)
  const packages = await createPackages(users)

  const isOld = (user: UserDocument) =>
    oldUsers.some((old) => old._id.equals(user._id))
  const keptAccounts = names.filter((name) => isOld(users[name])).length
  return {
    emails: names.map((name) => users[name].email),
    createdAccounts: names.length - keptAccounts,
    keptAccounts,
    packages,
    replacedPackages,
  }
}

// Deletes everything that the demo has, and nothing else.
export async function removeDemoData() {
  await createIndexes()
  const users = await findDemoUsers()
  const packages = await removeDemoPackages(users)
  for (const user of users) await removeAccount(user)
  return { accounts: users.length, packages }
}

// They are created in the background as soon as there is a connection, and must be ready
// before the first document is saved and before the command disconnects.
async function createIndexes() {
  await Promise.all(
    [User, Package, Reservation, Notification].map((model) => model.init()),
  )
}

function findDemoUsers() {
  const ending = DEMO_EMAIL_ENDING.replaceAll('.', '\\.')
  return User.find({ email: new RegExp(`${ending}$`) }).sort({ email: 1 })
}

// The packages of the demo businesses, in any status, with their reservations. Anyone who
// was waiting for one is told that the business cancelled it, and is free to reserve again.
async function removeDemoPackages(users: UserDocument[]) {
  await refuseInDelivery(users)
  const packages = await Package.find({
    donator: { $in: users.map(({ _id }) => _id) },
  })
  for (const { _id, id, status, donator } of packages) {
    const owner = users.find((user) => user._id.equals(donator))
    if (owner && OPEN_STATUSES.includes(status)) await cancelPackage(owner, id)
    await deletePackage(_id)
  }
  return packages.length
}

// A demo account can be in the middle of a delivery of someone else's package. As when an
// account is deleted, that has to be finished first. Checked before anything is changed.
async function refuseInDelivery(users: UserDocument[]) {
  const ids = users.map(({ _id }) => _id)
  const delivery = await Reservation.findOne({
    status: 'inDelivery',
    donator: { $nin: ids },
    $or: [{ recipient: { $in: ids } }, { volunteer: { $in: ids } }],
  }).populate<{ package: PackageDocument | null }>('package')
  if (!delivery) return

  const user = users.find(
    ({ _id }) =>
      _id.equals(delivery.recipient) || _id.equals(delivery.volunteer),
  )
  throw new AppError(
    409,
    [
      'Nothing was changed: a package of a business outside the demo is in delivery.',
      `- package: ${delivery.package?.title}`,
      `- demo account: ${user?.email}`,
      'Run the command again after the volunteer has marked it as delivered.',
    ].join('\n'),
  )
}

async function saveAccount(name: DemoAccountName, passwordHash: string) {
  const { signup, profile } = demoAccounts[name]
  let user = await User.findOne({ email: signup.email })
  // Whatever was changed during a demo is set back.
  user?.set({
    recipientType: undefined,
    organizationName: undefined,
    businessName: undefined,
    closingTime: undefined,
    address: undefined,
    pickupPin: undefined,
    deliveryAddress: undefined,
    deliveryPin: undefined,
    ...signup,
    passwordHash,
    blocked: false,
  })
  user ??= await signUp({ ...signup, password: DEMO_PASSWORD })
  // Verified on every run, so that the demo delivery works (27). Nothing else sets this.
  if (signup.role === 'volunteer') user.set('verification', 'verified')

  const switches = NOTIFICATION_SWITCHES[signup.role]
  return updateProfile(user, {
    ...profile,
    notificationPreferences: Object.fromEntries(
      switches.map((name) => [name, true]),
    ),
  })
}

// Made with the same steps as on the site, so that the codes, the statuses and the
// notifications are the same as well. Answers how many there are.
async function createPackages(users: Record<DemoAccountName, UserDocument>) {
  const now = Date.now()
  const post = async (details: DemoPackage) => {
    const { business, price, minutes, count = 1, ...rest } = details
    const items = await postPackages(users[business], {
      ...rest,
      priceType: price === 0 ? 'free' : 'symbolic',
      price,
      pickupUntil: toDeadline(now, minutes),
      count,
    })
    return { items, donator: users[business] }
  }
  const reserve = async (
    details: DemoPackage,
    recipient: UserDocument,
    method: 'collect' | 'delivery',
  ) => {
    const { items, donator } = await post(details)
    const { id, pickupCode = '' } = await reservePackage(
      recipient,
      items[0].id,
      { method },
    )
    return { id, confirm: () => confirmPickup(donator, id, { pickupCode }) }
  }
  const { recipient1, recipient2, volunteer1 } = users

  // The finished ones come first, because a recipient can have only one active reservation.
  const collected = await reserve(collectedPackage, recipient1, 'collect')
  await collected.confirm()
  const delivered = await reserve(deliveredPackage, recipient2, 'delivery')
  await acceptDelivery(volunteer1, delivered.id)
  await delivered.confirm()
  await setDelivered(volunteer1, delivered.id)
  await reserve(reservedPackage, recipient1, 'collect')
  await reserve(requestedPackage, recipient2, 'delivery')

  for (const details of availablePackages) await post(details)
  return Package.countDocuments({
    donator: { $in: Object.values(users).map(({ _id }) => _id) },
  })
}

// Rounded up to a time such as 18:35
function toDeadline(now: number, minutes: number) {
  const step = 5 * MINUTE_MS
  return new Date(Math.ceil((now + minutes * MINUTE_MS) / step) * step)
}
