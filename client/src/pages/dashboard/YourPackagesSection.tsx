import type { PackageStatus } from '@zfw/shared'
import { type KeyboardEvent, useId, useRef, useState } from 'react'
import LoadError from '../../components/ui/LoadError.tsx'
import PageSection from '../../components/ui/PageSection.tsx'
import { useMyPackages } from '../../hooks/usePackages.ts'
import PackageRow from './PackageRow.tsx'

// A package in any other status is finished.
const ACTIVE_STATUSES: PackageStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'inDelivery',
]

const tabs = [
  { label: 'Active', emptyText: 'You have no active packages.' },
  { label: 'Finished', emptyText: 'Nothing here yet.' },
]

function YourPackagesSection() {
  const { data, error, isFetching, refetch } = useMyPackages()
  const [chosen, setChosen] = useState(0)
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const isActiveTab = chosen === 0

  const packages = data?.filter(
    ({ status }) => ACTIVE_STATUSES.includes(status) === isActiveTab,
  )

  // As usual for tabs: the arrow keys choose, and the Tab key leads on to the list.
  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowLeft: (chosen + tabs.length - 1) % tabs.length,
      ArrowRight: (chosen + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setChosen(next)
    tabButtons.current[next]?.focus()
  }

  let message = ''
  if (!packages) {
    if (!error) message = 'Loading packages…'
  } else if (packages.length === 0) {
    message = tabs[chosen].emptyText
  }

  return (
    <PageSection title="Your packages">
      <div
        role="tablist"
        aria-label="Your packages"
        onKeyDown={onKeyDown}
        className="flex gap-2 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {tabs.map(({ label }, index) => {
          const isChosen = index === chosen
          return (
            <button
              key={label}
              ref={(button) => {
                tabButtons.current[index] = button
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={isChosen}
              aria-controls={`${id}-panel`}
              tabIndex={isChosen ? 0 : -1}
              onClick={() => setChosen(index)}
              className={`rounded-lg border px-3.5 py-2 ${isChosen ? 'border-ps-500 bg-ps-500 text-ps-950' : 'border-ps-700 hover:border-ps-300'}`}
            >
              {label}
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${chosen}`}
        className="mt-4"
      >
        {error && (
          <div className="py-2">
            <LoadError
              message={error.message}
              isRetrying={isFetching}
              onRetry={() => refetch()}
            />
          </div>
        )}
        {/* Always on the page, so that screen readers announce the text when it appears. */}
        <p role="status" className="text-[18px] text-ps-100">
          {message}
        </p>
        <ul>
          {packages?.map((item) => (
            <PackageRow
              key={item.id}
              item={item}
              isActive={isActiveTab}
              onCancelled={() => tabButtons.current[chosen]?.focus()}
            />
          ))}
        </ul>
      </div>
    </PageSection>
  )
}

export default YourPackagesSection
