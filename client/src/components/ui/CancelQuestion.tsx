import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import Button from './Button.tsx'

type CancelQuestionProps = {
  question: string
  // Names the group for screen readers
  label: string
  confirmText?: string
  keepText?: string
  // For confirming something good, instead of ending something
  isHarmless?: boolean
  isPending: boolean
  onConfirm: () => void
  onKeep: () => void
}

// Takes the place of a button that was pressed, such as Cancel, and asks first. The keyboard
// starts on the answer that changes nothing.
function CancelQuestion({
  question,
  label,
  confirmText = 'Yes, cancel',
  keepText = 'Keep it',
  isHarmless = false,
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
        variant={isHarmless ? 'primary' : 'danger'}
        size="small"
        disabled={isPending}
        onClick={onConfirm}
      >
        {confirmText}
      </Button>
      <Button variant="ghost" size="small" autoFocus onClick={onKeep}>
        {keepText}
      </Button>
    </div>
  )
}

export default CancelQuestion
