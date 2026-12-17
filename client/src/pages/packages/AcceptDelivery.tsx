import { Link } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { type Delivery, useAcceptDelivery } from '../../hooks/useDeliveries.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { getVolunteerPayment } from '../../utils/packageText.ts'

type AcceptDeliveryProps = {
  // Missing when the package is not an open request, or no longer
  request?: Delivery
  // The delivery that the volunteer already has
  active?: Delivery
  onPress: () => void
}

// Where a volunteer accepts the delivery of this package. It stays on the page without a
// request, so that the server's refusal can still be read when someone else was faster.
function AcceptDelivery({ request, active, onPress }: AcceptDeliveryProps) {
  const accept = useAcceptDelivery()
  useKeepFocus(accept.isPending)

  if (!request) return <FormError message={accept.error?.message} />

  const { id, package: item } = request
  return (
    <section
      aria-label="Delivery request"
      className="grid w-full max-w-[640px] gap-5 rounded-lg border border-ps-700 bg-ps-900 p-6"
    >
      {item.priceType === 'symbolic' && <p>{getVolunteerPayment(item)}</p>}
      {active ? (
        <p>
          You already have an active delivery.{' '}
          <Link to={`/packages/${active.package.id}`} className={linkStyle}>
            View your delivery
          </Link>
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <Button
            disabled={accept.isPending}
            onClick={() => {
              onPress()
              accept.mutate(id)
            }}
          >
            Accept delivery
          </Button>
          <FormError message={accept.error?.message} />
        </div>
      )}
    </section>
  )
}

export default AcceptDelivery
