import { type ComponentProps, useState } from 'react'
import TextField from './TextField.tsx'

type PasswordFieldProps = Omit<
  ComponentProps<typeof TextField>,
  'type' | 'action'
>

// A text field that hides what is typed, with a control to show it.
function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      action={
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="rounded-md px-2 py-1.5 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed text-ps-200 hover:text-ps-50"
        >
          {isVisible ? 'Hide' : 'Show'}
          <span className="sr-only"> password</span>
        </button>
      }
    />
  )
}

export default PasswordField
