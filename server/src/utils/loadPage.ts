import type { HydratedDocument, Model, QueryFilter } from 'mongoose'

const PAGE_SIZE = 20

// One page of the documents that match, newest first
export async function loadPage<Fields>(
  model: Model<Fields>,
  filter: QueryFilter<Fields>,
  page: number,
) {
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE),
    model.countDocuments(filter),
  ])
  // An empty list still has one page.
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  return {
    items: items as HydratedDocument<Fields>[],
    pages: { page, pageCount, total },
  }
}
