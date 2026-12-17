import { useMyDeliveries } from '../../hooks/useDeliveries.ts'
import CountLine from './CountLine.tsx'

// How many packages the volunteer has delivered
function DeliveredCount() {
  const { data } = useMyDeliveries(true)
  const delivered = data?.filter(({ status }) => status === 'delivered')

  return <CountLine label="Packages delivered" count={delivered?.length} />
}

export default DeliveredCount
