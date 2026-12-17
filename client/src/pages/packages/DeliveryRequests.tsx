import LoadError from '../../components/ui/LoadError.tsx'
import StatusTag from '../../components/ui/StatusTag.tsx'
import { useOpenDeliveries } from '../../hooks/useDeliveries.ts'
import { formatDeadline, statusLabels } from '../../utils/packageText.ts'
import Card from './Card.tsx'
import CardList from './CardList.tsx'

// The deliveries that nobody has accepted yet. Only for volunteers.
function DeliveryRequests() {
  const { data, error, isFetching, refetch } = useOpenDeliveries(true)

  let message = ''
  if (!data) {
    if (!error) message = 'Loading delivery requests…'
  } else if (data.length === 0) {
    message = 'No delivery requests right now.'
  }

  return (
    <section aria-labelledby="delivery-requests" className="mt-12">
      <h2
        id="delivery-requests"
        className="mb-6 text-[28px] leading-[1.1] font-extrabold font-stretch-90%"
      >
        Delivery requests
      </h2>
      {error && (
        <div className="mb-6">
          <LoadError
            message={error.message}
            isRetrying={isFetching}
            onRetry={() => refetch()}
          />
        </div>
      )}
      {/* Always on the page, so that screen readers announce the text when it appears. */}
      <p role="status" className="text-[18px] text-ps-100">
        {message}
      </p>
      <CardList>
        {data?.map(({ id, package: item }) => (
          <Card
            key={id}
            item={item}
            tag={<StatusTag status={statusLabels[item.status]} />}
          >
            <p>{formatDeadline(item.pickupUntil)}</p>
          </Card>
        ))}
      </CardList>
    </section>
  )
}

export default DeliveryRequests
