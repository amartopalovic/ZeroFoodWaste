import { useId } from 'react'

type SwitchProps = {
  label: string
  hint?: string
  isOn: boolean
  onChange: (isOn: boolean) => void
}

// Something that is on or off. The text takes its size from around it.
function Switch({ label, hint, isOn, onChange }: SwitchProps) {
  const hintId = useId()

  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-describedby={hint && hintId}
        onClick={() => onChange(!isOn)}
        className="group flex items-center gap-2.5 py-2 text-left"
      >
        <span className="flex h-6 w-11 shrink-0 items-center rounded-full border border-ps-300 px-[3px] group-aria-checked:border-ps-500 group-aria-checked:bg-ps-500">
          <span className="size-4 rounded-full bg-ps-300 transition-transform group-aria-checked:translate-x-5 group-aria-checked:bg-ps-950 motion-reduce:transition-none" />
        </span>
        {label}
      </button>
      {/* Below the label, not below the switch: 44px, and the gap of 10px */}
      {hint && (
        <p
          id={hintId}
          className="pl-[54px] text-[15px] leading-snug font-normal font-stretch-normal text-ps-200"
        >
          {hint}
        </p>
      )}
    </div>
  )
}

export default Switch
