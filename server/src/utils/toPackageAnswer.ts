import type { PackageDocument } from '../models/Package.ts'
import { toPin } from './point.ts'

// The one shape in which a package is sent to the client. Fields that are not set are left
// out.
export function toPackageAnswer(item: PackageDocument) {
  return {
    id: item.id as string,
    donatorId: item.donator.toString(),
    title: item.title,
    description: item.description,
    category: item.category,
    sponsored: item.sponsorship ? true : undefined,
    priceType: item.priceType,
    price: item.price,
    pickupUntil: item.pickupUntil,
    status: item.status,
    businessName: item.businessName,
    address: item.address,
    pickupPin: toPin(item.pickupPin),
    createdAt: item.createdAt,
  }
}
