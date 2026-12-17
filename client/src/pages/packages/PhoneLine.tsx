import { linkStyle } from '../../components/ui/linkStyle.ts'
import { toPhoneLink } from '../../utils/packageText.ts'

type PhoneLineProps = {
  label: string
  // Not everyone has one. Then there is no line.
  phone?: string
}

function PhoneLine({ label, phone }: PhoneLineProps) {
  if (!phone) return null

  return (
    <p className="mt-4">
      {label}{' '}
      <a href={toPhoneLink(phone)} className={linkStyle}>
        {phone}
      </a>
    </p>
  )
}

export default PhoneLine
