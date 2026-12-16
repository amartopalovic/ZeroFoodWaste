import { type ComponentProps, type ReactNode, useId } from 'react'
import FieldError from './FieldError.tsx'

type TextFieldProps = ComponentProps<'input'> & {
  label: string
  hint?: string
  error?: string
  // A small control at the end of the field, such as Show / Hide for a password.
  action?: ReactNode
  // For a longer text: the number of lines the field shows
  rows?: number
}

// Takes the same props as an input, so React Hook Form's register() can be spread on it.
function TextField({
  label,
  hint,
  error,
  action,
  rows,
  type = 'text',
  className = '',
  ...props
}: TextFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const border = error
    ? 'border-danger'
    : props.readOnly
      ? 'border-ps-900'
      : 'border-ps-700 hover:border-ps-300'
  const describedBy = [hint && hintId, error && errorId]
    .filter(Boolean)
    .join(' ')
  const shared = {
    id,
    'aria-invalid': error !== undefined,
    'aria-describedby': describedBy || undefined,
    className: `block w-full rounded-lg border px-4 py-3 text-[16px] leading-[normal] scheme-dark ${props.readOnly ? 'text-ps-200' : 'bg-ps-900'} ${border} ${action ? 'pr-24' : ''}`,
  }

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-2 block text-[16px] leading-[normal] font-semibold font-stretch-semi-condensed"
      >
        {label}
      </label>
      <div className="relative">
        {rows ? (
          <textarea
            {...(props as ComponentProps<'textarea'>)}
            {...shared}
            rows={rows}
          />
        ) : (
          <input {...props} {...shared} type={type} />
        )}
        {action && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2">
            {action}
          </div>
        )}
      </div>
      {hint && (
        <p id={hintId} className="mt-2 text-[15px] leading-snug text-ps-200">
          {hint}
        </p>
      )}
      <FieldError id={errorId} message={error} />
    </div>
  )
}

export default TextField
