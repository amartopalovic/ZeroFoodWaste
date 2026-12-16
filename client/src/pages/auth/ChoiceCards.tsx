import { type ComponentProps, useId } from 'react'
import FieldError from '../../components/ui/FieldError.tsx'

type Choice = {
  value: string
  title: string
  text?: string
}

type ChoiceCardsProps = ComponentProps<'input'> & {
  question: string
  choices: Choice[]
  error?: string
  // The layout of the cards
  className?: string
}

// One choice shown as cards. These are radio buttons, so the arrow keys work by themselves
// and React Hook Form's register() can be spread on it.
function ChoiceCards({
  question,
  choices,
  error,
  className = '',
  ...props
}: ChoiceCardsProps) {
  const id = useId()
  const questionId = `${id}-question`
  const errorId = `${id}-error`

  return (
    <fieldset
      role="radiogroup"
      aria-labelledby={questionId}
      aria-invalid={error !== undefined}
      aria-describedby={error ? errorId : undefined}
      className="min-w-0"
    >
      <legend
        id={questionId}
        className="mb-3 text-[16px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {question}
      </legend>
      <div className={`grid gap-3 ${className}`}>
        {choices.map(({ value, title, text }) => (
          <label
            key={value}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3.5 outline-offset-4 outline-ps-200 has-checked:border-ps-500 has-checked:bg-ps-900 has-focus-visible:outline-2 ${error ? 'border-danger' : 'border-ps-700 hover:border-ps-300'}`}
          >
            <input
              {...props}
              type="radio"
              value={value}
              className="size-5 shrink-0 cursor-pointer appearance-none rounded-full border border-ps-300 outline-none checked:border-6 checked:border-ps-500"
            />
            <span>
              <span className="block text-[18px] leading-[1.2] font-extrabold font-stretch-90%">
                {title}
              </span>
              {text && (
                <span className="mt-1 block text-[16px] leading-snug text-ps-100">
                  {text}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  )
}

export default ChoiceCards
