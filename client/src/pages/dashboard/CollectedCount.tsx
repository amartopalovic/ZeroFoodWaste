import { useMyReservations } from '../../hooks/useReservations.ts'
import CountLine from './CountLine.tsx'

// How many packages the recipient has got, also by delivery
function CollectedCount() {
  const { data } = useMyReservations()
  const collected = data?.filter(
    ({ status }) => status === 'pickedUp' || status === 'delivered',
  )

  return <CountLine label="Packages collected" count={collected?.length} />
}

export default CollectedCount
