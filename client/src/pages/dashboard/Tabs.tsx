import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useId,
  useImperativeHandle,
  useRef,
} from 'react'

// Puts the keyboard on the chosen tab
export type TabsHandle = { focus: () => void }

type TabsProps = {
  // Names the tabs for screen readers
  label: string
  tabs: string[]
  // The index of the tab that is shown
  chosen: number
  onChoose: (index: number) => void
  ref?: Ref<TabsHandle>
  // What the chosen tab shows
  children: ReactNode
}

// Tabs, with the part of the page that they switch
function Tabs({ label, tabs, chosen, onChoose, ref, children }: TabsProps) {
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([])
  const id = useId()

  useImperativeHandle(
    ref,
    () => ({ focus: () => tabButtons.current[chosen]?.focus() }),
    [chosen],
  )

  // As usual for tabs: the arrow keys choose, and the Tab key leads on to the content.
  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowLeft: (chosen + tabs.length - 1) % tabs.length,
      ArrowRight: (chosen + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChoose(next)
    tabButtons.current[next]?.focus()
  }

  return (
    <>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex gap-2 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {tabs.map((name, index) => {
          const isChosen = index === chosen
          return (
            <button
              key={name}
              ref={(button) => {
                tabButtons.current[index] = button
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-selected={isChosen}
              aria-controls={`${id}-panel`}
              tabIndex={isChosen ? 0 : -1}
              onClick={() => onChoose(index)}
              className={`rounded-lg border px-3.5 py-2 ${isChosen ? 'border-ps-500 bg-ps-500 text-ps-950' : 'border-ps-700 hover:border-ps-300'}`}
            >
              {name}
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
        {children}
      </div>
    </>
  )
}

export default Tabs
