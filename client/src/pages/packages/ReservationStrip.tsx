import { Link } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import { useMyReservations } from '../../hooks/useReservations.ts'

// Reminds a recipient of the package that waits for them. Nothing without one.
function ReservationStrip() {
  const { data } = useMyReservations()
  const active = data?.find(
    (reservation) =>
      reservation.status !== 'cancelled' &&
      reservation.package.status !== 'pickedUp',
  )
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
        Show pickup code
      </Link>
    </section>
  )
}

export default ReservationStrip
