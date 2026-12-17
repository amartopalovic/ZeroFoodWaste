type PickupCodeProps = {
  code: string
  // Sets the size
  className: string
}

// The four digits that a recipient shows at the counter
function PickupCode({ code, className }: PickupCodeProps) {
  return (
    <span
      className={`leading-none font-black tracking-[0.08em] text-ps-400 tabular-nums ${className}`}
    >
      <span aria-hidden="true">{code}</span>
      {/* The commas make screen readers read digits, not one number. */}
      <span className="sr-only">{[...code].join(', ')}</span>
    </span>
  )
}

export default PickupCode
