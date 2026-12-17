import type { PackageStatus, Role, Statistics } from '@zfw/shared'
import { Package } from '../models/Package.ts'
import { User } from '../models/User.ts'

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

export async function getStatistics(): Promise<Statistics> {
  const start = new Date(Date.now() - SEVEN_DAYS_MS)
  const countSince = (field: '$createdAt' | '$updatedAt') => ({
    $sum: { $cond: [{ $gte: [field, start] }, 1, 0] },
  })

  const [roles, statuses] = await Promise.all([
    User.aggregate<{ _id: Role; total: number; signedUp: number }>([
      {
        $group: {
          _id: '$role',
          total: { $sum: 1 },
          signedUp: countSince('$createdAt'),
        },
      },
    ]),
    Package.aggregate<{
      _id: PackageStatus
      total: number
      posted: number
      changed: number
    }>([
      {
        $group: {
          _id: '$status',
          total: { $sum: 1 },
          posted: countSince('$createdAt'),
          changed: countSince('$updatedAt'),
        },
      },
    ]),
  ])

  const usersWith = (role: Role) => {
    const group = roles.find(({ _id }) => _id === role)
    return { total: group?.total ?? 0, last7Days: group?.signedUp ?? 0 }
  }
  // A finished package was last changed when it reached its status.
  const packagesThatAre = (status: PackageStatus) => {
    const group = statuses.find(({ _id }) => _id === status)
    return { total: group?.total ?? 0, last7Days: group?.changed ?? 0 }
  }
  const sum = (field: 'total' | 'posted') =>
    statuses.reduce((count, group) => count + group[field], 0)

  return {
    users: {
      donator: usersWith('donator'),
      recipient: usersWith('recipient'),
      volunteer: usersWith('volunteer'),
    },
    packages: {
      posted: { total: sum('total'), last7Days: sum('posted') },
      collected: packagesThatAre('pickedUp'),
      delivered: packagesThatAre('delivered'),
      expired: packagesThatAre('expired'),
      cancelled: packagesThatAre('cancelled'),
    },
  }
}
