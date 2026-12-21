import { type FocusEvent, lazy, useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import LoadError from '../../components/ui/LoadError.tsx'
import MapFrame from '../../components/ui/MapFrame.tsx'
import MapUnavailable from '../../components/ui/MapUnavailable.tsx'
import StatusBar from '../../components/ui/StatusBar.tsx'
import { type User, useCurrentUser } from '../../hooks/useAuth.ts'
import {
  type Delivery,
  useMyDeliveries,
  useOpenDeliveries,
} from '../../hooks/useDeliveries.ts'
import {
  getDeliveryText,
  getRecipientName,
  type Package,
  usePackage,
} from '../../hooks/usePackages.ts'
import { usePageTitle } from '../../hooks/usePageTitle.ts'
import { useRetryFocus } from '../../hooks/useRetryFocus.ts'
import { isActiveReservation } from '../../hooks/useReservations.ts'
import { ApiError } from '../../utils/api.ts'
import { directions } from '../../utils/distance.ts'
import {
  categoryLabels,
  formatDeadline,
  formatPrice,
  isPastDeadline,
  type ProgressStatus,
  statusLabels,
} from '../../utils/packageText.ts'
import AcceptDelivery from './AcceptDelivery.tsx'
import ReserveChoice from './ReserveChoice.tsx'
import YourDelivery from './YourDelivery.tsx'
import YourReservation from './YourReservation.tsx'
import YoursTag from './YoursTag.tsx'

const PickupMap = lazy(() =>
  import('./PickupMap.tsx').catch(() => ({ default: MapUnavailable })),
)
const DeliveryMap = lazy(() =>
  import('./DeliveryMap.tsx').catch(() => ({ default: MapUnavailable })),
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
  const isVolunteer = user?.role === 'volunteer'
  // Without the verification, a volunteer gets no requests, and of their own deliveries
  // only a package they already collected, so that they can deliver it (18).
  const isVerified = isVolunteer && user.verification === 'verified'
  const packageQuery = usePackage(id)
  const openQuery = useOpenDeliveries(isVerified)
  const myQuery = useMyDeliveries(isVolunteer)
  const item = packageQuery.data
  // A volunteer's page depends on their deliveries, so it waits for them as well.
  const isLoaded =
    item && (!isVolunteer || ((!isVerified || openQuery.data) && myQuery.data))
  const failed = [packageQuery, openQuery, myQuery].filter(({ error }) => error)
  const error = failed[0]?.error
  const isUnknown =
    packageQuery.error instanceof ApiError && packageQuery.error.status === 404
  usePageTitle(isUnknown ? undefined : item?.title)
  // What was loaded starts with the package's title.
  const content = useRef<HTMLDivElement>(null)
  const retryFocus = useRetryFocus(
    [packageQuery, openQuery, myQuery].some(({ isFetching }) => isFetching),
    error !== undefined,
    () => content.current?.querySelector('h1'),
  )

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
        <div ref={content} className="grid gap-12">
          {error && (
            <LoadError
              message={error.message}
              isRetrying={failed.some(({ isFetching }) => isFetching)}
              onRetry={retryFocus.retry(() =>
                failed.forEach(({ refetch }) => refetch()),
              )}
              buttonRef={retryFocus.button}
            />
          )}
          {!isLoaded && !error && (
            <p role="status" className="text-ps-100">
              Loading package…
            </p>
          )}
          {isLoaded && user && (
            // The key gives another package its own map, centered on its own pin.
            <PackageDetails
              key={item.id}
              item={item}
              user={user}
              requests={isVerified ? openQuery.data : undefined}
              deliveries={isVolunteer ? myQuery.data : undefined}
            />
          )}
        </div>
      )}
    </div>
  )
}

type PackageDetailsProps = {
  item: Package
  user: User
  // Only for a volunteer: the open requests and their own deliveries
  requests?: Delivery[]
  deliveries?: Delivery[]
}

function PackageDetails({
  item: loadedItem,
  user,
  requests = [],
  deliveries = [],
}: PackageDetailsProps) {
  // Only a verified volunteer can accept a request (18).
  const isVerified =
    user.role === 'volunteer' && user.verification === 'verified'
  const isOfThisPackage = (delivery: Delivery) =>
    delivery.package.id === loadedItem.id
  const request = requests.find(isOfThisPackage)
  const ownDeliveries = deliveries.filter(isOfThisPackage)
  const ownDelivery = ownDeliveries.find(({ status }) => status !== 'cancelled')
  const delivery = ownDelivery ?? request
  // A delivery brings its package along, so that the box and the status bar always agree.
  const item = delivery?.package ?? loadedItem
  const { status, reservation } = item
  const activeDelivery = deliveries.find(isActiveReservation)
  const isYours = item.donatorId === user.id
  const isRecipient = user.role === 'recipient'
  // Only the recipient's own reservation has a status of its own.
  const ownReservation =
    reservation && 'status' in reservation ? reservation : undefined
  const recipientName = getRecipientName(item)
  const deliveryText = getDeliveryText(item)
  const isAvailable = status === 'announced' && !isPastDeadline(item)
  // A delivery that the recipient collected in person ends like any other pickup.
  const steps =
    delivery || (reservation?.method === 'delivery' && status !== 'pickedUp')
      ? deliverySteps
      : pickupSteps
  const canFollow =
    isAvailable ||
    isYours ||
    user.role === 'admin' ||
    ownReservation ||
    delivery

  // Reserving, accepting, cancelling and the changes made by others take buttons off the page.
  // If the keyboard was on one, it continues at what has taken the button's place, and a
  // screen reader with it.
  const changingPart = useRef<HTMLDivElement>(null)
  const hasKeyboard = useRef(false)
  const onPress = () => {
    hasKeyboard.current = true
  }
  const onBlur = ({ target }: FocusEvent) => {
    // Not when only the window was left, or when the button was disabled for its request.
    if (document.activeElement !== target && !target.matches(':disabled')) {
      hasKeyboard.current = false
    }
  }
  useEffect(() => {
    if (hasKeyboard.current && document.activeElement === document.body) {
      changingPart.current?.focus({ preventScroll: true })
    }
    hasKeyboard.current =
      changingPart.current?.contains(document.activeElement) ?? false
  }, [
    status,
    ownReservation?.id,
    request?.id,
    ownDelivery?.status,
    activeDelivery?.id,
  ])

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
        <a
          className={linkStyle}
          href={directions(item.pickupPin)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Google Maps directions ↗
        </a>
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
        onFocus={onPress}
        onBlur={onBlur}
        className="grid gap-12"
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

        {isVerified && !ownDelivery && (
          <AcceptDelivery
            request={request}
            active={activeDelivery}
            onPress={onPress}
          />
        )}
        {ownDelivery && (
          <YourDelivery delivery={ownDelivery} onPress={onPress} />
        )}

        <section aria-label="Status">
          {status === 'cancelled' ? (
            <StatusMessage text="This package was cancelled." />
          ) : status === 'expired' ? (
            <StatusMessage text="The pickup deadline has passed." />
          ) : ownDeliveries.length > 0 && !delivery ? (
            // The recipient cancelled, and others can reserve the package again.
            <StatusMessage text="This delivery was cancelled." />
          ) : isPastDeadline(item) ? (
            <StatusMessage text="The pickup deadline has passed." />
          ) : !canFollow ? (
            <StatusMessage text="This package is no longer available." />
          ) : (
            <>
              {/* Tells screen readers when the package moves on to another step. */}
              <p role="status" className="sr-only">
                Current step: {statusLabels[status]}
              </p>
              {(recipientName || deliveryText) && (
                <div className="mb-6 wrap-anywhere">
                  {recipientName && <p>Reserved by {recipientName}</p>}
                  {deliveryText && <p>{deliveryText}</p>}
                </div>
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
          {delivery?.deliveryPin
            ? 'Pickup and delivery places'
            : 'Pickup place'}
        </h2>
        <MapFrame className="h-72 max-w-[640px]">
          {delivery?.deliveryPin ? (
            <DeliveryMap
              pickupPin={item.pickupPin}
              deliveryPin={delivery.deliveryPin}
            />
          ) : (
            <PickupMap pin={item.pickupPin} />
          )}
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
