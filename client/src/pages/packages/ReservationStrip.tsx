import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import {
  canCollect,
  isActiveReservation,
  useMyReservations,
} from '../../hooks/useReservations.ts'

// Reminds a recipient of the package that is not theirs yet. Nothing without one.
function ReservationStrip() {
  const { data } = useMyReservations()
  const active = data?.find(isActiveReservation)
  if (!active) return null

  const { id, title, businessName } = active.package
  return (
    <section
      aria-label="Your reservation"
      className="mb-10 flex flex-wrap items-center justify-between gap-x-7 gap-y-2 rounded-lg border border-ps-500 bg-ps-900 px-5 py-4 text-[18px] leading-snug"
    >
      <p className="min-w-0 wrap-anywhere">
        You have a reserved package: {title}, {businessName}.
      </p>
      <Link to={`/packages/${id}`} className={linkStyle}>
        {canCollect(active) ? 'Show pickup code' : 'View package'}
      </Link>
    </section>
  )
}

export default ReservationStrip
