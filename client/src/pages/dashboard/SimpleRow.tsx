import Button from '../../components/ui/Button.tsx'
import PickupCode from '../../components/ui/PickupCode.tsx'
import type { Package } from '../../hooks/usePackages.ts'
import {
  formatDate,
  formatDeadline,
  formatPrice,
} from '../../utils/packageText.ts'
import RowDetails from './RowDetails.tsx'

type SimpleRowProps = {
  item: Package
  status: string
  // Only while it can be used
  pickupCode?: string
  isActive: boolean
  // When the package was reserved
  createdAt: string
}

// A recipient's reservation or a volunteer's delivery. Everything that can be done with it
// is on the package's page.
function SimpleRow({
  item,
  status,
  pickupCode,
  isActive,
  createdAt,
}: SimpleRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-7 gap-y-4 border-t border-ps-800 py-5 first:border-t-0">
      <RowDetails
        title={item.title}
        status={status}
        extra={
          pickupCode && (
            <p>
              Pickup code:{' '}
              <PickupCode code={pickupCode} className="ml-1 text-[28px]" />
            </p>
          )
        }
      >
        {item.businessName} · {formatPrice(item)} ·{' '}
        {isActive ? formatDeadline(item.pickupUntil) : formatDate(createdAt)}
      </RowDetails>
      <Button to={`/packages/${item.id}`} variant="ghost" size="small">
        View<span className="sr-only"> {item.title}</span>
      </Button>
    </li>
  )
}

export default SimpleRow
