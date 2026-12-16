import { type ReactNode, useId } from 'react'

type PageSectionProps = {
  title: string
  children: ReactNode
}

// One titled part of the Settings page or the dashboard
function PageSection({ title, children }: PageSectionProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="border-t border-ps-800 pt-10 pb-12"
    >
      <h2
        id={titleId}
        className="mb-6 text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

export default PageSection
