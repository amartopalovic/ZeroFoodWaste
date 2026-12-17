import type { ReservationMethod } from '@zfw/shared'
import { Link } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import type { Package } from '../../hooks/usePackages.ts'
import { useReserve } from '../../hooks/useReservations.ts'
import { getDeliveryPayment } from '../../utils/packageText.ts'

type ReserveChoiceProps = {
  item: Package
  // Delivery needs the recipient's pin from Settings.
  hasDeliveryPin: boolean
  onPress: () => void
}

// Reserves the package with one click, to collect it or to have it delivered
function ReserveChoice({ item, hasDeliveryPin, onPress }: ReserveChoiceProps) {
  const reserve = useReserve(item.id)
  useKeepFocus(reserve.isPending)

  const choose = (method: ReservationMethod) => {
    onPress()
    reserve.mutate({ method })
  }

  return (
    <div role="group" aria-labelledby="reserve">
      <p id="reserve" className="mb-4 font-semibold">
        Reserve this package:
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={reserve.isPending} onClick={() => choose('collect')}>
          I'll collect it
        </Button>
        {hasDeliveryPin ? (
          <Button
            variant="ghost"
            disabled={reserve.isPending}
            onClick={() => choose('delivery')}
          >
            I need delivery
          </Button>
        ) : (
          <p className="text-[16px] text-ps-100">
            Set your delivery location in Settings to ask for delivery.{' '}
            <Link to="/settings" className={linkStyle}>
              Open Settings
            </Link>
          </p>
        )}
        <FormError message={reserve.error?.message} />
      </div>
      {hasDeliveryPin && item.priceType === 'symbolic' && (
        <p className="mt-4 text-[16px] text-ps-100">
          {getDeliveryPayment(item)}
        </p>
      )}
    </div>
  )
}

export default ReserveChoice
