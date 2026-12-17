import { PACKAGE_STATUSES, type PackageStatus } from '@zfw/shared'
import { useEffect, useRef } from 'react'
import { usePackageList } from '../../../hooks/useAdmin.ts'
import { statusLabels } from '../../../utils/packageText.ts'
import AdminPackageRow from './AdminPackageRow.tsx'
import PagedList, { type PagedListHandle } from './PagedList.tsx'
import { useListQuery } from './useListQuery.ts'

const statusChoices: { value: PackageStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  ...PACKAGE_STATUSES.map((value) => ({ value, label: statusLabels[value] })),
]

function PackagesTab() {
  const [query, changeQuery] = useListQuery<PackageStatus>()
  const list = useRef<PagedListHandle>(null)
  const kept = useRef(new Set<string>())
  const result = usePackageList(query, kept)
  const { data, isFetching, isPlaceholderData } = result

  // A new search, filter or page starts without them.
  useEffect(() => kept.current.clear(), [query])

  // After the last page was emptied, the answer is the page before it.
  if (data && !isFetching && !isPlaceholderData && data.page !== query.page) {
    changeQuery({ page: data.page })
  }

  return (
    <PagedList
      title="Packages"
      one="package"
      many="packages"
      searchLabel="Search by title or business"
      filterLabel="Status"
      choices={statusChoices}
      query={query}
      onQuery={changeQuery}
      result={result}
      ref={list}
    >
      {data?.packages.map((item, index) => (
        <AdminPackageRow
          key={item.id}
          item={item}
          onKeep={() => kept.current.add(item.id)}
          onRemoved={() => kept.current.delete(item.id)}
          onLeave={() => list.current?.focusRow(index)}
        />
      ))}
    </PagedList>
  )
}

export default PackagesTab
