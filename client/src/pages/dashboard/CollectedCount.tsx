import { useMyReservations } from '../../hooks/useReservations.ts'

// How many packages the recipient has got, also by delivery. The line keeps its height while
// loading, so that the page does not jump.
function CollectedCount() {
  const { data } = useMyReservations()
  const collected = data?.filter(
    ({ status }) => status === 'pickedUp' || status === 'delivered',
  )

  return (
    <p className="-mt-5 mb-10 min-h-lh text-[18px] leading-normal text-ps-100">
      {collected && `Packages collected: ${collected.length}`}
    </p>
  )
}

export default CollectedCount
