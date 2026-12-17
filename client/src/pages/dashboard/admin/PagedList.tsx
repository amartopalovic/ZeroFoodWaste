import { type ReactNode, type Ref, useImperativeHandle, useRef } from 'react'
import ChoiceButtons from '../../../components/ui/ChoiceButtons.tsx'
import LoadError from '../../../components/ui/LoadError.tsx'
import type { ListQuery, Pages } from '../../../hooks/useAdmin.ts'
import { useRetryFocus } from '../../../hooks/useRetryFocus.ts'
import { getListStart } from '../../../utils/focus.ts'
import { ListErrorContext } from '../listError.ts'
import Paging from './Paging.tsx'
import SearchField from './SearchField.tsx'

// Puts the keyboard on the row with this index, or on the last one when there are fewer
export type PagedListHandle = { focusRow: (index: number) => void }

type PagedListProps<Filter extends string> = {
  title: string
  // What the list holds, such as "user" and "users"
  one: string
  many: string
  searchLabel: string
  // Names the filter buttons for screen readers
  filterLabel: string
  choices: { value: Filter | 'all'; label: string }[]
  query: ListQuery<Filter>
  onQuery: (change: Partial<ListQuery<Filter>>) => void
  result: {
    data: Pages | undefined
    error: Error | null
    isFetching: boolean
    refetch: () => void
  }
  ref?: Ref<PagedListHandle>
  // The rows
  children: ReactNode
}

// A list of the admin, with a search, a filter and pages
function PagedList<Filter extends string>({
  title,
  one,
  many,
  searchLabel,
  filterLabel,
  choices,
  query,
  onQuery,
  result: { data, error, isFetching, refetch },
  ref,
  children,
}: PagedListProps<Filter>) {
  const container = useRef<HTMLDivElement>(null)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const retryFocus = useRetryFocus(isFetching, error !== null, () =>
    getListStart(messageRef.current, listRef.current),
  )

  useImperativeHandle(
    ref,
    () => ({
      focusRow: (index) => {
        const rows = container.current?.querySelectorAll('li') ?? []
        const row = rows[Math.min(index, rows.length - 1)]
        const target =
          row?.querySelector<HTMLElement>('a, button') ??
          // In an empty list, the chosen filter
          container.current?.querySelector<HTMLElement>('[aria-pressed=true]')
        target?.focus()
      },
    }),
    [],
  )

  let message = ''
  if (!data) {
    if (!error) message = `Loading ${many}…`
  } else if (data.total === 0) {
    message = `No ${many} match.`
  }

  return (
    <div ref={container} className="pt-4">
      <h2 className="sr-only">{title}</h2>
      <div className="mb-6 grid gap-5">
        <SearchField
          label={searchLabel}
          onSearch={(search) => onQuery({ search })}
        />
        <ChoiceButtons
          label={filterLabel}
          choices={choices}
          chosen={query.filter}
          onChoose={(filter) => onQuery({ filter })}
        />
      </div>

      {error && (
        <LoadError
          message={error.message}
          isRetrying={isFetching}
          onRetry={retryFocus.retry(refetch)}
          buttonRef={retryFocus.button}
        />
      )}
      {/* Always on the page, so that screen readers announce the text when it appears. */}
      <p ref={messageRef} role="status" className="text-[18px] text-ps-100">
        {message}
      </p>
      <ListErrorContext value={error?.message}>
        <ul ref={listRef}>{children}</ul>
      </ListErrorContext>
      {data && data.total > 0 && (
        <Paging
          pages={data}
          one={one}
          many={many}
          onChoose={(page) => onQuery({ page })}
        />
      )}
    </div>
  )
}

export default PagedList
