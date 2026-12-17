import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import Button from './Button.tsx'

type CancelQuestionProps = {
  question: string
  // Names the group for screen readers
  label: string
  isPending: boolean
  onConfirm: () => void
  onKeep: () => void
}

// Takes the place of a cancel button that was pressed. The keyboard starts on "Keep it".
function CancelQuestion({
  question,
  label,
  isPending,
  onConfirm,
  onKeep,
}: CancelQuestionProps) {
  useKeepFocus(isPending)

  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-3"
    >
      <p className="text-[16px] font-semibold wrap-anywhere">{question}</p>
      <Button
        variant="danger"
        size="small"
        disabled={isPending}
        onClick={onConfirm}
      >
        Yes, cancel
      </Button>
      <Button variant="ghost" size="small" autoFocus onClick={onKeep}>
        Keep it
      </Button>
    </div>
  )
}

export default CancelQuestion
