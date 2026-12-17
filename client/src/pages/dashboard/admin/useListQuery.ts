import { useState } from 'react'
import type { ListQuery } from '../../../hooks/useAdmin.ts'

// The search, the filter and the page of a list. A new search or filter starts at page 1.
export function useListQuery<Filter extends string>() {
  const [query, setQuery] = useState<ListQuery<Filter>>({
    search: '',
    filter: 'all',
    page: 1,
  })

  // The search arrives a moment after typing, so a change always builds on the newest query.
  const changeQuery = (change: Partial<ListQuery<Filter>>) =>
    setQuery((old) => {
      if (change.search === old.search) return old
      const next = { ...old, page: 1, ...change }
      const isSame = next.filter === old.filter && next.page === old.page
      return isSame && next.search === old.search ? old : next
    })

  return [query, changeQuery] as const
}
