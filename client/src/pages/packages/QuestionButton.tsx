import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Button from '../../components/ui/Button.tsx'
import CancelQuestion from '../../components/ui/CancelQuestion.tsx'

type QuestionButtonProps = {
  // The text on the button
  label: string
  isMain?: boolean
  question: string
  confirmText?: string
  keepText?: string
  isPending: boolean
  onConfirm: () => void
  onKeep: () => void
}

// A button that asks before it does something
function QuestionButton({
  label,
  isMain = false,
  isPending,
  onKeep,
  ...question
}: QuestionButtonProps) {
  const [isAsking, setIsAsking] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  // Puts the keyboard back on the button that opened the question.
  const keep = () => {
    flushSync(() => setIsAsking(false))
    onKeep()
    button.current?.focus()
  }

  return isAsking ? (
    <CancelQuestion
      {...question}
      label={label}
      isHarmless={isMain}
      isPending={isPending}
      onKeep={keep}
    />
  ) : (
    <Button
      ref={button}
      variant={isMain ? 'primary' : 'ghost'}
      size={isMain ? 'regular' : 'small'}
      onClick={() => setIsAsking(true)}
    >
      {label}
    </Button>
  )
}

export default QuestionButton
