import { lazy } from 'react'
import { Link, useParams } from 'react-router'
import LoadError from '../../components/ui/LoadError.tsx'
import MapFrame from '../../components/ui/MapFrame.tsx'
import MapUnavailable from '../../components/ui/MapUnavailable.tsx'
import StatusBar from '../../components/ui/StatusBar.tsx'
import { useCurrentUser } from '../../hooks/useAuth.ts'
import { type Package, usePackage } from '../../hooks/usePackages.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { ApiError } from '../../utils/api.ts'
import {
  categoryLabels,
  formatDeadline,
  formatPrice,
  type ProgressStatus,
  statusLabels,
} from '../../utils/packageText.ts'
import YoursTag from './YoursTag.tsx'

const PickupMap = lazy(() =>
  import('./PickupMap.tsx').catch(() => ({ default: MapUnavailable })),
)

const pickupSteps: ProgressStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'pickedUp',
]

const linkStyle = 'font-semibold underline underline-offset-4 hover:text-ps-200'

function PackagePage() {
  const { id = '' } = useParams()
  const { user } = useCurrentUser()
  const { data: item, error, isFetching, refetch } = usePackage(id)
  const isUnknown = error instanceof ApiError && error.status === 404
  usePageTitle(isUnknown ? undefined : item?.title)

  return (
    <div className="mx-auto max-w-[1280px] px-4 pt-[clamp(32px,3vw,48px)] pb-24 text-[18px] leading-normal">
      <p className="mb-8 text-[16px]">
        <Link to="/packages" className={linkStyle}>
          Back to packages
        </Link>
      </p>

      {isUnknown ? (
        <h1 className="text-[28px] leading-[1.1] font-extrabold font-stretch-90%">
          This package does not exist.
        </h1>
      ) : (
        <div className="grid gap-12">
          {error && (
            <LoadError
              message={error.message}
              isRetrying={isFetching}
              onRetry={() => refetch()}
            />
          )}
          {!item && !error && (
            <p role="status" className="text-ps-100">
              Loading package…
            </p>
          )}
          {item && (
            // The key gives another package its own map, centered on its own pin.
            <PackageDetails
              key={item.id}
              item={item}
              isYours={item.donatorId === user?.id}
            />
          )}
        </div>
      )}
    </div>
  )
}

type PackageDetailsProps = {
  item: Package
  isYours: boolean
}

function PackageDetails({ item, isYours }: PackageDetailsProps) {
  const { status } = item

  return (
    <>
      <div className="wrap-anywhere">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="text-[clamp(36px,4vw,56px)] leading-none font-black font-stretch-85%">
            {item.title}
          </h1>
          {isYours && <YoursTag />}
        </div>
        <p className="mt-5 text-[20px] leading-snug font-semibold">
          {item.businessName}
        </p>
        {item.address && <p className="text-ps-200">{item.address}</p>}
        {item.description && (
          <p className="mt-5 max-w-[56ch] text-ps-100">{item.description}</p>
        )}
        <p className="mt-5 text-ps-100">{categoryLabels[item.category]}</p>
        <p className="text-ps-100">{formatDeadline(item.pickupUntil)}</p>
        <p className="mt-2 text-[24px] font-extrabold font-stretch-90% text-ps-400">
          {formatPrice(item)}
        </p>
        {isYours && (
          <p className="mt-5 text-[16px]">
            <Link to="/dashboard" className={linkStyle}>
              Manage in your dashboard
            </Link>
          </p>
        )}
      </div>

      <section aria-label="Status">
        {status === 'cancelled' ? (
          <StatusMessage text="This package was cancelled." />
        ) : status === 'expired' || isPastDeadline(item) ? (
          <StatusMessage text="The pickup deadline has passed." />
        ) : (
          <>
            {/* Tells screen readers when the package moves on to another step. */}
            <p role="status" className="sr-only">
              Current step: {statusLabels[status]}
            </p>
            <StatusBar steps={pickupSteps} current={status} />
          </>
        )}
      </section>

      <section aria-labelledby="pickup-place">
        <h2
          id="pickup-place"
          className="mb-5 text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
        >
          Pickup place
        </h2>
        <MapFrame className="h-72 max-w-[640px]">
          <PickupMap pin={item.pickupPin} />
        </MapFrame>
      </section>
    </>
  )
}

function StatusMessage({ text }: { text: string }) {
  return (
    <p
      role="status"
      className="w-fit rounded-lg border border-ps-700 bg-ps-900 px-4 py-3"
    >
      {text}
    </p>
  )
}

// An announced package that nobody reserved in time. The server marks it as expired later.
function isPastDeadline({ status, pickupUntil }: Package) {
  return status === 'announced' && new Date(pickupUntil) <= new Date()
}

export default PackagePage
