import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'

type StripProps = {
  // Names the strip for screen readers
  label: string
  text: string
  link: string
  to: string
}

// A reminder at the top of the main page, with a link
function Strip({ label, text, link, to }: StripProps) {
  return (
    <section
      aria-label={label}
      className="mb-10 flex flex-wrap items-center justify-between gap-x-7 gap-y-2 rounded-lg border border-ps-500 bg-ps-900 px-5 py-4 text-[18px] leading-snug"
    >
      <p className="min-w-0 wrap-anywhere">{text}</p>
      <Link to={to} className={linkStyle}>
        {link}
      </Link>
    </section>
  )
}

export default Strip
