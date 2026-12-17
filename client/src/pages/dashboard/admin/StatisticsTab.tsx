import type { Statistics } from '@zfw/shared'
import LoadError from '../../../components/ui/LoadError.tsx'
import { useStatistics } from '../../../hooks/useAdmin.ts'

const userLabels: Record<keyof Statistics['users'], string> = {
  donator: 'Donators',
  recipient: 'Recipients',
  volunteer: 'Volunteers',
}

const packageLabels: Record<keyof Statistics['packages'], string> = {
  posted: 'Posted',
  collected: 'Collected',
  delivered: 'Delivered',
  expired: 'Expired',
  cancelled: 'Cancelled',
}

function StatisticsTab() {
  const { data, error, isFetching, refetch } = useStatistics()

  return (
    <div className="pt-4">
      {error && (
        <div className="mb-8">
          <LoadError
            message={error.message}
            isRetrying={isFetching}
            onRetry={() => refetch()}
          />
        </div>
      )}
      {/* Always on the page, so that screen readers announce the text when it appears. */}
      <p role="status" className="text-[18px] text-ps-100">
        {!data && !error && 'Loading statistics…'}
      </p>
      {data && (
        <div className="grid items-start gap-x-16 gap-y-12 desktop:grid-cols-2">
          <CountTable title="Users" labels={userLabels} counts={data.users} />
          <CountTable
            title="Packages"
            labels={packageLabels}
            counts={data.packages}
          />
        </div>
      )}
    </div>
  )
}

type CountTableProps<Name extends string> = {
  title: string
  // The rows, in this order
  labels: Record<Name, string>
  counts: Record<Name, { total: number; last7Days: number }>
}

function CountTable<Name extends string>({
  title,
  labels,
  counts,
}: CountTableProps<Name>) {
  const names = Object.keys(labels) as Name[]

  return (
    <table className="w-full text-[18px] leading-snug">
      <caption className="mb-4 text-left">
        <h2 className="text-[28px] leading-[1.1] font-extrabold font-stretch-90%">
          {title}
        </h2>
      </caption>
      <thead className="text-[16px] text-ps-200">
        <tr>
          {/* Above the names of the rows there is nothing to say. */}
          <td />
          <th scope="col" className="py-2 pl-4 text-right font-semibold">
            Total
          </th>
          <th scope="col" className="py-2 pl-4 text-right font-semibold">
            Last 7 days
          </th>
        </tr>
      </thead>
      <tbody>
        {names.map((name) => (
          <tr key={name} className="border-t border-ps-800">
            <th scope="row" className="py-3 text-left font-normal text-ps-100">
              {labels[name]}
            </th>
            <td className="py-3 pl-4 text-right font-semibold tabular-nums">
              {counts[name].total}
            </td>
            <td className="py-3 pl-4 text-right font-semibold tabular-nums">
              {counts[name].last7Days}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default StatisticsTab
