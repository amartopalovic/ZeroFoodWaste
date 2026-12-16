type FormErrorProps = {
  message?: string
}

// The box above a form, for an error that does not belong to one field.
function FormError({ message }: FormErrorProps) {
  if (!message) return null

  return (
    <p
      role="alert"
      className="rounded-lg border border-ps-700 bg-ps-900 px-4 py-3 text-[16px] leading-snug text-danger"
    >
      {message}
    </p>
  )
}

export default FormError
