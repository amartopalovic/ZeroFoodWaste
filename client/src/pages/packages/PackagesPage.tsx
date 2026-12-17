import { lazy, useState } from 'react'
import Button from '../../components/ui/Button.tsx'
import LoadError from '../../components/ui/LoadError.tsx'
import MapFrame from '../../components/ui/MapFrame.tsx'
import MapUnavailable from '../../components/ui/MapUnavailable.tsx'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { useOpenDeliveries } from '../../hooks/useDeliveries.ts'
import { useAvailablePackages } from '../../hooks/usePackages.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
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

function PackagesPage() {
  usePageTitle('Packages')
  const { user } = useCurrentUser()
  const { data, error, isFetching, refetch } = useAvailablePackages()
  const isVolunteer = user?.role === 'volunteer'
  const requests = useOpenDeliveries(isVolunteer).data ?? []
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
      {user?.role === 'recipient' && <ReservationStrip />}
      {isVolunteer && <DeliveryStrip />}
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
              onRetry={() => refetch()}
            />
          </div>
        )}
        {/* Always on the page, so that screen readers announce the text when it appears. */}
        <p role="status" className="mt-6 text-[18px] text-ps-100">
          {message}
        </p>
        <CardList>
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
