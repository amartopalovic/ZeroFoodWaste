import {
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from 'react'
import LoadError from '../../components/ui/LoadError.tsx'
import PageSection from '../../components/ui/PageSection.tsx'

const tabs = ['Active', 'Finished']

type TabbedListSectionProps<Item> = {
  title: string
  query: {
    data: Item[] | undefined
    error: Error | null
    isFetching: boolean
    refetch: () => void
  }
  loadingText: string
  emptyActive: ReactNode
  emptyFinished: ReactNode
  isActive: (item: Item) => boolean
  // Shows one item. It calls onLeave when it leaves the list while the keyboard is in it.
  Row: ComponentType<{ item: Item; isActive: boolean; onLeave: () => void }>
}

// A part of the dashboard with two tabs: what is active, and what is finished
function TabbedListSection<Item extends { id: string }>({
  title,
  query: { data, error, isFetching, refetch },
  loadingText,
  emptyActive,
  emptyFinished,
  isActive,
  Row,
}: TabbedListSectionProps<Item>) {
  const [chosen, setChosen] = useState(0)
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()
  const isActiveTab = chosen === 0

  const items = data?.filter((item) => isActive(item) === isActiveTab)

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

  let message: ReactNode = ''
  if (!items) {
    if (!error) message = loadingText
  } else if (items.length === 0) {
    message = isActiveTab ? emptyActive : emptyFinished
  }

  return (
    <PageSection title={title}>
      <div
        role="tablist"
        aria-label={title}
        onKeyDown={onKeyDown}
        className="flex gap-2 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {tabs.map((label, index) => {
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
          {items?.map((item) => (
            <Row
              key={item.id}
              item={item}
              isActive={isActiveTab}
              onLeave={() => tabButtons.current[chosen]?.focus()}
            />
          ))}
        </ul>
      </div>
    </PageSection>
  )
}

export default TabbedListSection
