import { type ReactNode, useId } from 'react'

type DetailsBoxProps = {
  title: string
  children: ReactNode
}

// The box on the package's page for the recipient or the volunteer who gets the package
function DetailsBox({ title, children }: DetailsBoxProps) {
  const id = useId()

  return (
    <section
      aria-labelledby={id}
      className="w-full max-w-[640px] rounded-lg border border-ps-700 bg-ps-900 p-6"
    >
      {/* Screen readers announce it when it changes, for example after a volunteer accepts. */}
      <h2
        id={id}
        aria-live="polite"
        className="text-[28px] leading-[1.1] font-extrabold font-stretch-90% wrap-anywhere not-last:mb-5"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

export default DetailsBox
