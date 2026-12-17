type ChoiceButtonsProps<Value> = {
  // Names the group for screen readers
  label: string
  choices: { value: Value; label: string }[]
  chosen: Value
  onChoose: (value: Value) => void
}

// A row of buttons of which one is always chosen, to filter a list
function ChoiceButtons<Value extends string>({
  label,
  choices,
  chosen,
  onChoose,
}: ChoiceButtonsProps<Value>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap gap-2 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed"
    >
      {choices.map(({ value, label }) => {
        const isChosen = chosen === value
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isChosen}
            onClick={() => onChoose(value)}
            className={`rounded-lg border px-3.5 py-2 ${isChosen ? 'border-ps-500 bg-ps-500 text-ps-950' : 'border-ps-700 hover:border-ps-300'}`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default ChoiceButtons
