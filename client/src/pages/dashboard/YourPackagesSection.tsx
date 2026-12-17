import type { PackageStatus } from '@zfw/shared'
import { useMyPackages } from '../../hooks/usePackages.ts'
import PackageRow from './PackageRow.tsx'
import TabbedListSection from './TabbedListSection.tsx'

// A package in any other status is finished.
const ACTIVE_STATUSES: PackageStatus[] = [
  'announced',
  'reserved',
  'preparing',
  'ready',
  'inDelivery',
]

function YourPackagesSection() {
  return (
    <TabbedListSection
      title="Your packages"
      query={useMyPackages()}
      loadingText="Loading packages…"
      emptyActive="You have no active packages."
      emptyFinished="Nothing here yet."
      isActive={({ status }) => ACTIVE_STATUSES.includes(status)}
      Row={PackageRow}
    />
  )
}

export default YourPackagesSection
