type FieldErrorProps = {
  // The field names this id in aria-describedby.
  id: string
  message?: string
}

// The message under a field. Screen readers announce it as soon as it appears.
function FieldError({ id, message }: FieldErrorProps) {
  if (!message) return null

  return (
    <p
      id={id}
      role="alert"
      className="mt-2 text-[15px] leading-snug text-danger"
    >
      {message}
    </p>
  )
}

export default FieldError
