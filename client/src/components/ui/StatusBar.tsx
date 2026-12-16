import { type ProgressStatus, statusLabels } from '../../utils/packageText.ts'

type StatusBarProps = {
  // In their order, so that a package with delivery can have more steps
  steps: ProgressStatus[]
  current: ProgressStatus
}

const circles = {
  finished: 'border-ps-200 bg-ps-200 text-ps-950',
  current:
    'border-ps-500 bg-ps-500 text-ps-950 outline-2 outline-offset-2 outline-ps-500',
  upcoming: 'border-ps-700 text-ps-200',
}

const labels = {
  finished: 'text-ps-100',
  current: 'font-bold text-ps-400',
  upcoming: 'text-ps-200',
}

// How far a package is: numbered steps joined by a line, in a row or stacked on narrow
// screens.
function StatusBar({ steps, current }: StatusBarProps) {
  const currentIndex = steps.indexOf(current)

  return (
    <ol className="flex text-[16px] leading-snug max-desktop:flex-col">
      {steps.map((step, index) => {
        const state =
          index < currentIndex
            ? 'finished'
            : index === currentIndex
              ? 'current'
              : 'upcoming'
        return (
          <li
            key={step}
            aria-current={state === 'current' ? 'step' : undefined}
            className="relative flex flex-1 flex-col gap-3 last:flex-none max-desktop:min-h-16 max-desktop:flex-row max-desktop:gap-4 max-desktop:last:min-h-0"
          >
            {/* The line to the next step */}
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`absolute top-[17px] right-0 left-9 h-0.5 max-desktop:top-9 max-desktop:right-auto max-desktop:bottom-0 max-desktop:left-[17px] max-desktop:h-auto max-desktop:w-0.5 ${state === 'finished' ? 'bg-ps-200' : 'bg-ps-700'}`}
              />
            )}
            <span
              className={`relative flex size-9 shrink-0 items-center justify-center rounded-full border font-bold ${circles[state]}`}
            >
              {index + 1}
            </span>
            <span className={`pr-3 max-desktop:pt-1.5 ${labels[state]}`}>
              {statusLabels[step]}
              {state === 'finished' && (
                <span className="sr-only">, finished</span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export default StatusBar
