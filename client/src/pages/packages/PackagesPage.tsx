import { Link as DashboardLink } from 'react-router'
import { lazy, useRef, useState } from 'react'
import Button from '../../components/ui/Button.tsx'
import LoadError from '../../components/ui/LoadError.tsx'
import MapFrame from '../../components/ui/MapFrame.tsx'
import MapUnavailable from '../../components/ui/MapUnavailable.tsx'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import {
  useMyDeliveries,
  useOpenDeliveries,
} from '../../hooks/useDeliveries.ts'
import { useAvailablePackages } from '../../hooks/usePackages.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { useMyReservations } from '../../hooks/useReservations.ts'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { getListStart } from '../../utils/focus.ts'
import CardList from './CardList.tsx'
import DeliveryRequests from './DeliveryRequests.tsx'
import DeliveryStrip from './DeliveryStrip.tsx'
import { groupByBusiness, groupIdentical } from './groupPackages.ts'
import PackageCard from './PackageCard.tsx'
import PackageFilters, { type Filters } from './PackageFilters.tsx'
import ReservationStrip from './ReservationStrip.tsx'

const PackagesMap = lazy(() =>
  import('./PackagesMap.tsx').catch(() => ({ default: MapUnavailable })),
)

// Whether a request has had its first answer, data or an error
const hasAnswered = (query: {
  dataUpdatedAt: number
  errorUpdatedAt: number
}) => query.dataUpdatedAt > 0 || query.errorUpdatedAt > 0

function PackagesPage() {
  usePageTitle('Packages')
  const { user } = useCurrentUser()
  const available = useAvailablePackages()
  const { error, isFetching, refetch } = available
  const isRecipient = user?.role === 'recipient'
  const isVolunteer =
    user?.role === 'volunteer' && user.verification === 'verified'
  const requests = useOpenDeliveries(isVolunteer).data ?? []
  // The strip at the top and the list appear together, so that the strip does not push the
  // page down later. Only its first answer is waited for: when it fails, the page shows
  // without the strip, also while it is asked for again.
  const reservations = useMyReservations(isRecipient)
  const deliveries = useMyDeliveries(isVolunteer)
  const isStripPending =
    (isRecipient && !hasAnswered(reservations)) ||
    (isVolunteer && !hasAnswered(deliveries))
  const data = isStripPending ? undefined : available.data
  const isListShown = data !== undefined || error !== null
  const messageRef = useRef<HTMLParagraphElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const retryFocus = useRetryFocus(isFetching, error !== null, () =>
    getListStart(messageRef.current, listRef.current),
  )
  const [filters, setFilters] = useState<Filters>({
    category: 'all',
    freeOnly: false,
  })

  const packages = (data ?? []).filter(
    (item) =>
      (filters.category === 'all' || item.category === filters.category) &&
      (!filters.freeOnly || item.priceType === 'free'),
  )

  let message = ''
  if (!data) {
    if (!error) message = 'Loading packages…'
  } else if (data.length === 0) {
    message =
      'No packages are available right now. New ones usually appear before closing time.'
  } else if (packages.length === 0) {
    message = 'No packages match these filters.'
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(40px,5vw,88px)] pb-24">
      {user?.role === 'volunteer' && !isVolunteer && (
        <p className="mb-6 text-ps-100">
          Delivery requests require verification.{' '}
          <DashboardLink className="underline text-ps-300" to="/dashboard">
            Check your dashboard
          </DashboardLink>
        </p>
      )}
      {isRecipient && <ReservationStrip isListShown={isListShown} />}
      {isVolunteer && <DeliveryStrip isListShown={isListShown} />}
      <h1 className="mb-8 text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%">
        Packages
      </h1>
      <section aria-label="Map">
        <MapFrame className="h-[440px] max-desktop:h-80">
          <PackagesMap
            businesses={groupByBusiness(packages)}
            requests={requests}
            ownId={user?.id}
            filterKey={`${filters.category} ${filters.freeOnly}`}
          />
        </MapFrame>
      </section>

      {isVolunteer && <DeliveryRequests />}

      <section aria-labelledby="available-packages" className="mt-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-7 gap-y-4">
          <h2
            id="available-packages"
            className="text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
          >
            Available packages
          </h2>
          {user?.role === 'donator' && (
            <Button to="/dashboard">Announce a package</Button>
          )}
        </div>
        <PackageFilters filters={filters} onChange={setFilters} />

        {error && (
          <div className="mt-6">
            <LoadError
              message={error.message}
              isRetrying={isFetching}
              onRetry={retryFocus.retry(refetch)}
              buttonRef={retryFocus.button}
            />
          </div>
        )}
        {/* Always on the page, so that screen readers announce the text when it appears. */}
        <p
          ref={messageRef}
          role="status"
          className="mt-6 text-[18px] text-ps-100"
        >
          {message}
        </p>
        <CardList ref={listRef}>
          {groupIdentical(packages).map((group) => (
            <PackageCard
              key={group.item.id}
              group={group}
              isYours={group.item.donatorId === user?.id}
            />
          ))}
        </CardList>
      </section>
    </div>
  )
}

export default PackagesPage
