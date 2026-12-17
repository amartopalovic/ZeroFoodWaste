import {
  canCollect,
  isActiveReservation,
  useMyReservations,
} from '../../hooks/useReservations.ts'
import Strip from './Strip.tsx'

// Reminds a recipient of the package that is not theirs yet. Nothing without one.
function ReservationStrip() {
  const { data } = useMyReservations()
  const active = data?.find(isActiveReservation)
  if (!active) return null

  const { id, title, businessName } = active.package
  return (
    <Strip
      label="Your reservation"
      text={`You have a reserved package: ${title}, ${businessName}.`}
      link={canCollect(active) ? 'Show pickup code' : 'View package'}
      to={`/packages/${id}`}
    />
  )
}

export default ReservationStrip
