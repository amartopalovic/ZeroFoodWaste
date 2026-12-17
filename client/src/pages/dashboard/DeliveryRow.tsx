import type { Delivery } from '../../hooks/useDeliveries.ts'
import { statusLabels } from '../../utils/packageText.ts'
import SimpleRow from './SimpleRow.tsx'

type DeliveryRowProps = {
  item: Delivery
  isActive: boolean
}

// One of the volunteer's own deliveries. It goes by the status of the delivery, because the
// package may be announced again for others.
function DeliveryRow({ item: delivery, isActive }: DeliveryRowProps) {
  return (
    <SimpleRow
      item={delivery.package}
      status={statusLabels[delivery.status]}
      pickupCode={delivery.pickupCode}
      isActive={isActive}
      createdAt={delivery.createdAt}
    />
  )
}

export default DeliveryRow
