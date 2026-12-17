import { categoryLabels, formatDeadline } from '../../utils/packageText.ts'
import Card from './Card.tsx'
import type { PackageGroup } from './groupPackages.ts'
import YoursTag from './YoursTag.tsx'

type PackageCardProps = {
  group: PackageGroup
  isYours: boolean
}

function PackageCard({ group: { item, count }, isYours }: PackageCardProps) {
  return (
    <Card item={item} tag={isYours && <YoursTag />}>
      <p>{categoryLabels[item.category]}</p>
      <p>{formatDeadline(item.pickupUntil)}</p>
      <p>{count} available</p>
    </Card>
  )
}

export default PackageCard
