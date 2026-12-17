import type { ReactNode } from 'react'
import Button from '../../components/ui/Button.tsx'
import type { Package } from '../../hooks/usePackages.ts'
import { formatPrice } from '../../utils/packageText.ts'

type CardProps = {
  item: Package
  // Next to the title
  tag?: ReactNode
  // The lines between the business and the price
  children: ReactNode
}

// One package in a list of the main page, with a button to its own page
function Card({ item, tag, children }: CardProps) {
  return (
    <li className="flex min-w-0 flex-col rounded-lg border border-ps-800 bg-ps-900 p-5 text-[16px] leading-snug wrap-anywhere">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[22px] leading-[1.2] font-extrabold font-stretch-90%">
          {item.title}
        </h3>
        {tag}
      </div>
      <p className="mt-1.5 font-semibold">{item.businessName}</p>
      {item.address && <p className="mt-1 text-ps-200">{item.address}</p>}
      <div className="mt-4 grid gap-1 text-ps-100">{children}</div>
      {/* At the bottom, so that the cards of one row line up. */}
      <div className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className="text-[20px] font-extrabold font-stretch-90% text-ps-400">
          {formatPrice(item)}
        </p>
        <Button to={`/packages/${item.id}`} variant="ghost" size="small">
          View<span className="sr-only"> {item.title}</span>
        </Button>
      </div>
    </li>
  )
}

export default Card
