import { z } from 'zod'

export const PACKAGE_CATEGORIES = [
  'bakery',
  'meals',
  'groceries',
  'other',
] as const

export type PackageCategory = (typeof PACKAGE_CATEGORIES)[number]

export const PACKAGE_STATUSES = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'pickedUp',
  'inDelivery',
  'delivered',
  'cancelled',
  'expired',
] as const

export type PackageStatus = (typeof PACKAGE_STATUSES)[number]

export const PRICE_TYPES = ['free', 'symbolic'] as const

export type PriceType = (typeof PRICE_TYPES)[number]

const DAY_IN_MS = 24 * 60 * 60 * 1000

const descriptionMessage = 'The description can have at most 300 characters.'
const priceTypeMessage = 'Choose free or symbolic.'
const countMessage = 'Enter a number of packages from 1 to 20.'

// What a donator writes about a package, apart from the price.
const detailsSchema = z.object({
  title: z
    .string('Enter a title.')
    .trim()
    .min(3, 'The title must have at least 3 characters.')
    .max(80, 'The title can have at most 80 characters.'),
  description: z
    .string(descriptionMessage)
    .trim()
    .max(300, descriptionMessage)
    .optional(),
  category: z.enum(PACKAGE_CATEGORIES, 'Choose a category.'),
  // Travels as text with the time zone, such as 2026-12-16T20:00:00.000Z.
  pickupUntil: z.iso
    .datetime({ offset: true, error: 'Enter a pickup deadline.' })
    .transform((text) => new Date(text))
    .refine(
      (date) => date.getTime() > Date.now(),
      'The pickup deadline must be in the future.',
    )
    .refine(
      (date) => date.getTime() <= Date.now() + DAY_IN_MS,
      'The pickup deadline can be at most 24 hours ahead.',
    ),
})

const priceSchema = z
  .number('Enter a price.')
  .gt(0, 'The price must be more than 0 KM.')
  .max(10, 'The price can be at most 10 KM.')
  .refine(
    (price) => Number(price.toFixed(2)) === price,
    'The price can have at most two decimals.',
  )

const freeFields = { priceType: z.literal('free') }
const symbolicFields = { priceType: z.literal('symbolic'), price: priceSchema }

// A free package always has price 0, whatever price was sent with it.
function withPrice<Data extends { priceType: PriceType; price?: number }>(
  data: Data,
) {
  return { ...data, price: data.price ?? 0 }
}

const postDetailsSchema = detailsSchema.extend({
  count: z
    .number(countMessage)
    .int(countMessage)
    .min(1, countMessage)
    .max(20, countMessage),
})

// Posting: one or several identical packages
export const packagePostSchema = z
  .discriminatedUnion(
    'priceType',
    [
      postDetailsSchema.extend(freeFields),
      postDetailsSchema.extend(symbolicFields),
    ],
    priceTypeMessage,
  )
  .transform(withPrice)

export type PackagePostData = z.infer<typeof packagePostSchema>

const editDetailsSchema = detailsSchema.partial()

// Editing: a field that is not sent stays as it is, and an empty description removes the
// saved one. The price and its type belong together, so they are always sent together.
export const packageEditSchema = z
  .discriminatedUnion(
    'priceType',
    [
      editDetailsSchema.extend(freeFields),
      editDetailsSchema.extend(symbolicFields),
      editDetailsSchema.extend({
        priceType: z.undefined().optional(),
        price: z
          .undefined('Send the price together with free or symbolic.')
          .optional(),
      }),
    ],
    priceTypeMessage,
  )
  .transform((data) => (data.priceType ? withPrice(data) : data))

export type PackageEditData = z.infer<typeof packageEditSchema>

// A meal that a donator saves to announce again. It keeps only the time of the pickup
// deadline, such as 21:00, and the form finds the next one when it is used (22).
const templateDetailsSchema = postDetailsSchema.extend({
  pickupUntil: z.iso.time({ precision: -1, error: 'Enter a pickup time.' }),
})

export const mealTemplateSchema = z
  .discriminatedUnion(
    'priceType',
    [
      templateDetailsSchema.extend(freeFields),
      templateDetailsSchema.extend(symbolicFields),
    ],
    priceTypeMessage,
  )
  .transform(withPrice)

export type MealTemplate = z.infer<typeof mealTemplateSchema>
