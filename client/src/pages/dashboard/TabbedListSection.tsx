import { type ComponentType, type ReactNode, useRef, useState } from 'react'
import LoadError from '../../components/ui/LoadError.tsx'
import PageSection from '../../components/ui/PageSection.tsx'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { getListStart } from '../../utils/focus.ts'
import { ListErrorContext } from './listError.ts'
import Tabs, { type TabsHandle } from './Tabs.tsx'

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
  const tabsRef = useRef<TabsHandle>(null)
  const isActiveTab = chosen === 0
  const messageRef = useRef<HTMLParagraphElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const retryFocus = useRetryFocus(isFetching, error !== null, () =>
    getListStart(messageRef.current, listRef.current),
  )

  const items = data?.filter((item) => isActive(item) === isActiveTab)

  let message: ReactNode = ''
  if (!items) {
    if (!error) message = loadingText
  } else if (items.length === 0) {
    message = isActiveTab ? emptyActive : emptyFinished
  }

  return (
    <PageSection title={title}>
      <Tabs
        label={title}
        tabs={tabs}
        chosen={chosen}
        onChoose={setChosen}
        ref={tabsRef}
      >
        {error && (
          <div className="py-2">
            <LoadError
              message={error.message}
              isRetrying={isFetching}
              onRetry={retryFocus.retry(refetch)}
              buttonRef={retryFocus.button}
            />
          </div>
        )}
        {/* Always on the page, so that screen readers announce the text when it appears. */}
        <p ref={messageRef} role="status" className="text-[18px] text-ps-100">
          {message}
        </p>
        <ListErrorContext value={error?.message}>
          <ul ref={listRef}>
            {items?.map((item) => (
              <Row
                key={item.id}
                item={item}
                isActive={isActiveTab}
                onLeave={() => tabsRef.current?.focus()}
              />
            ))}
          </ul>
        </ListErrorContext>
      </Tabs>
    </PageSection>
  )
}

export default TabbedListSection
