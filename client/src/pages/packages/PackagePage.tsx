import { lazy, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import LoadError from '../../components/ui/LoadError.tsx'
import MapFrame from '../../components/ui/MapFrame.tsx'
import MapUnavailable from '../../components/ui/MapUnavailable.tsx'
import StatusBar from '../../components/ui/StatusBar.tsx'
import { type User, useCurrentUser } from '../../hooks/useAuth.ts'
import {
  getRecipientName,
  type Package,
  usePackage,
} from '../../hooks/usePackages.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { ApiError } from '../../utils/api.ts'
import {
  categoryLabels,
  formatDeadline,
  formatPrice,
  isPastDeadline,
  type ProgressStatus,
  statusLabels,
} from '../../utils/packageText.ts'
import ReserveChoice from './ReserveChoice.tsx'
import YourReservation from './YourReservation.tsx'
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
const deliverySteps: ProgressStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'inDelivery',
  'delivered',
]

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
          {item && user && (
            // The key gives another package its own map, centered on its own pin.
            <PackageDetails key={item.id} item={item} user={user} />
          )}
        </div>
      )}
    </div>
  )
}

type PackageDetailsProps = {
  item: Package
  user: User
}

function PackageDetails({ item, user }: PackageDetailsProps) {
  const { status, reservation } = item
  const isYours = item.donatorId === user.id
  const isRecipient = user.role === 'recipient'
  // Only the recipient's own reservation has a status of its own.
  const ownReservation =
    reservation && 'status' in reservation ? reservation : undefined
  const recipientName = getRecipientName(item)
  const isAvailable = status === 'announced' && !isPastDeadline(item)
  // A delivery that the recipient collected in person ends like any other pickup.
  const steps =
    reservation?.method === 'delivery' && status !== 'pickedUp'
      ? deliverySteps
      : pickupSteps
  const canFollow =
    isAvailable || isYours || user.role === 'admin' || ownReservation

  // Reserving and cancelling take the pressed button off the page. The keyboard, and with it
  // a screen reader, then continues at what has taken its place.
  const changingPart = useRef<HTMLDivElement>(null)
  const hasPressed = useRef(false)
  const onPress = () => {
    hasPressed.current = true
  }
  useEffect(() => {
    if (hasPressed.current && document.activeElement === document.body) {
      changingPart.current?.focus({ preventScroll: true })
    }
    hasPressed.current = false
  }, [status, ownReservation?.id])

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
          <p className="mt-5 max-w-[56ch] whitespace-pre-line text-ps-100">
            {item.description}
          </p>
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

      <div
        ref={changingPart}
        tabIndex={-1}
        className="grid gap-12 outline-none"
      >
        {isRecipient && isAvailable && (
          <ReserveChoice
            item={item}
            hasDeliveryPin={user.deliveryPin !== undefined}
            onPress={onPress}
          />
        )}
        {ownReservation && (
          <YourReservation
            item={item}
            reservation={ownReservation}
            onPress={onPress}
          />
        )}

        <section aria-label="Status">
          {status === 'cancelled' ? (
            <StatusMessage text="This package was cancelled." />
          ) : status === 'expired' || isPastDeadline(item) ? (
            <StatusMessage text="The pickup deadline has passed." />
          ) : !canFollow ? (
            <StatusMessage text="This package is no longer available." />
          ) : (
            <>
              {/* Tells screen readers when the package moves on to another step. */}
              <p role="status" className="sr-only">
                Current step: {statusLabels[status]}
              </p>
              {recipientName && (
                <p className="mb-6 wrap-anywhere">
                  Reserved by {recipientName}
                </p>
              )}
              <StatusBar steps={steps} current={status} />
            </>
          )}
        </section>
      </div>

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

export default PackagePage
