import { DELIVERY_CREDIT, contributionSchema, type Receipt } from '@zfw/shared'
import { Donation } from '../models/Donation.ts'
import { Package } from '../models/Package.ts'
import { Reservation } from '../models/Reservation.ts'
import type { UserDocument } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { getDuplicateFields } from '../utils/duplicateKey.ts'
import { payments } from './paymentProvider.ts'

export async function contribute(user: UserDocument, body: unknown) {
  const order = contributionSchema.parse(body)
  // The admin may still give to the volunteer fund.
  if (order.kind === 'meal' && user.role === 'admin') {
    throw new AppError(403, 'The admin cannot sponsor a package.')
  }
  const donor = user._id
  const authorize = async () => ({
    donor,
    amount: order.amount,
    ...(await payments.authorize({
      customerId: donor.toString(),
      amount: order.amount,
      currency: 'BAM',
    })),
  })
  if (order.kind === 'fund') {
    return Donation.create({
      ...(await authorize()),
      title: 'Volunteer fund',
      balance: order.amount,
    })
  }
  const filter = {
    _id: order.packageId,
    status: 'announced' as const,
    priceType: 'symbolic' as const,
    price: order.amount / 100,
    sponsorship: null,
  }
  const item = await Package.findOne({
    ...filter,
    pickupUntil: { $gt: new Date() },
  })
  const unavailable = () =>
    new AppError(
      409,
      'The package has changed or is no longer available. No payment was taken.',
    )
  if (!item) throw unavailable()
  const receipt = await Donation.create({
    ...(await authorize()),
    packageId: item._id,
    title: item.title + ' · ' + item.businessName,
  })
  // Only the winning checkout changes the price. A reservation or edit may win instead.
  const result = await Package.updateOne(
    { ...filter, updatedAt: item.updatedAt, pickupUntil: { $gt: new Date() } },
    { price: 0, priceType: 'free', sponsorship: receipt._id },
  )
  if (!result.modifiedCount) {
    await Donation.deleteOne({ _id: receipt._id })
    throw unavailable()
  }
  return receipt
}

export async function summary(user: UserDocument) {
  const verified = user.role === 'volunteer' && user.verification === 'verified'
  const records = await Donation.find(
    user.role === 'admin' ? {} : { donor: user._id },
  ).sort({ createdAt: -1 })
  const packages = await Package.find({
    sponsorship: { $in: records.map((r) => r._id) },
  }).select('status sponsorship')
  const states = new Map(packages.map((p) => [String(p.sponsorship), p.status]))
  const receipts: Receipt[] = records.map((r) => {
    const state = states.get(String(r._id))
    const status = !r.packageId
      ? 'Contributed'
      : r.collected ||
          state === 'pickedUp' ||
          state === 'inDelivery' ||
          state === 'delivered'
        ? 'Collected'
        : !state || state === 'cancelled' || state === 'expired'
          ? 'Refunded'
          : 'Sponsored'
    return {
      id: String(r._id),
      title: r.title,
      amount: r.amount,
      date: r.createdAt.toISOString(),
      status,
    }
  })
  const [fund] = await Donation.aggregate([
    { $group: { _id: null, total: { $sum: '$balance' } } },
  ])
  const deliveries = verified
    ? await Reservation.find({
        volunteer: user._id,
        status: 'delivered',
      }).select('_id')
    : []
  const claimed = await Donation.distinct('claims', {
    claims: { $in: deliveries.map((d) => d._id) },
  })
  const used = new Set(claimed.map(String))
  const eligible = deliveries
    .map((d) => String(d._id))
    .filter((id) => !used.has(id))
  return {
    receipts,
    available: fund?.total ?? 0,
    credits: (deliveries.length - eligible.length) * DELIVERY_CREDIT,
    eligible,
  }
}

export async function claim(user: UserDocument, id: string) {
  if (
    !/^[a-f0-9]{24}$/.test(id) ||
    !(await Reservation.exists({
      _id: id,
      volunteer: user._id,
      status: 'delivered',
    }))
  )
    throw new AppError(403, 'Choose one of your completed deliveries.')
  const conflict = () =>
    new AppError(
      409,
      'This delivery has already been credited or the fund is empty.',
    )
  try {
    const paid = await Donation.findOneAndUpdate(
      { balance: { $gte: DELIVERY_CREDIT }, claims: { $ne: id } },
      { $inc: { balance: -DELIVERY_CREDIT }, $push: { claims: id } },
    )
    if (!paid) throw conflict()
  } catch (error) {
    if (getDuplicateFields(error)) throw conflict()
    throw error
  }
}
