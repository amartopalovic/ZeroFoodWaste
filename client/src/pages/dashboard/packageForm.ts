import { zodResolver } from '@hookform/resolvers/zod'
import {
  type PackageCategory,
  type PackageEditData,
  packageEditSchema,
  type PackagePostData,
  packagePostSchema,
  type PriceType,
} from '@zfw/shared'
import type { Resolver, ResolverOptions } from 'react-hook-form'
import type { User } from '../../hooks/useAuth.ts'
import type { Package } from '../../hooks/usePackages.ts'

// What the fields hold. A text field always holds text, also for a number.
export type PackageFormValues = {
  title: string
  category: PackageCategory | null
  description: string
  priceType: PriceType | null
  price: string
  // A time such as 21:00. The date follows from it.
  pickupUntil: string
  // Only when posting
  count?: string
}

export function getStartValues(user: User): PackageFormValues {
  return {
    title: '',
    category: null,
    description: '',
    priceType: null,
    price: '',
    pickupUntil: user.closingTime ?? '',
    count: '1',
  }
}

export function getEditValues(item: Package): PackageFormValues {
  const deadline = new Date(item.pickupUntil)
  const hours = String(deadline.getHours()).padStart(2, '0')
  const minutes = String(deadline.getMinutes()).padStart(2, '0')

  return {
    title: item.title,
    category: item.category,
    description: item.description ?? '',
    priceType: item.priceType,
    price: item.priceType === 'symbolic' ? item.price.toFixed(2) : '',
    pickupUntil: `${hours}:${minutes}`,
  }
}

// The next moment with this time: today when it is still ahead, otherwise tomorrow.
export function getDeadline(time: string) {
  if (!time) return undefined
  const [hours, minutes] = time.split(':').map(Number)
  const now = new Date()
  const deadline = new Date(now)
  deadline.setHours(hours, minutes, 0, 0)
  const isToday = deadline > now
  if (!isToday) deadline.setDate(deadline.getDate() + 1)
  return { date: deadline, day: isToday ? 'today' : 'tomorrow' }
}

// Accepts 2,50 as well as 2.50. The shared rules refuse NaN as "not a number".
function parsePrice(text: string) {
  const price = text.trim().replace(',', '.')
  return /^-?[\d.]+$/.test(price) ? Number(price) : NaN
}

// The fields in the form the server expects
function toRequestData({ count, ...values }: PackageFormValues) {
  return {
    ...values,
    price: parsePrice(values.price),
    pickupUntil: getDeadline(values.pickupUntil)?.date.toISOString(),
    ...(count !== undefined && { count: count ? Number(count) : undefined }),
  }
}

type PackageResolver<Data> = Resolver<PackageFormValues, unknown, Data>

function createResolver<Data>(schema: unknown): PackageResolver<Data> {
  const checkRules = zodResolver(schema as never) as unknown as (
    data: object,
    context: unknown,
    options: ResolverOptions<PackageFormValues>,
  ) => ReturnType<PackageResolver<Data>>

  return async (values, context, options) => {
    const data = toRequestData(values)
    const result = await checkRules(data, context, options)
    if (!('priceType' in result.errors)) return result

    // While free or symbolic is not chosen, the shared rules report only that. The other
    // fields are then checked as for a free package, so that all errors show at once.
    const others = await checkRules(
      { ...data, priceType: 'free' },
      context,
      options,
    )
    return { values: {}, errors: { ...others.errors, ...result.errors } }
  }
}

export const postResolver = createResolver<PackagePostData>(packagePostSchema)
export const editResolver = createResolver<PackageEditData>(packageEditSchema)
