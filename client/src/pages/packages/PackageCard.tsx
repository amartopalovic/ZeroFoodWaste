import { directions } from '../../utils/distance.ts'
import { categoryLabels, formatDeadline } from '../../utils/packageText.ts'
import Card from './Card.tsx'
import type { PackageGroup } from './groupPackages.ts'
import YoursTag from './YoursTag.tsx'

type PackageCardProps = {
  group: PackageGroup
  distance?: number
  isYours: boolean
}

function PackageCard({
  group: { item, count },
  distance,
  isYours,
}: PackageCardProps) {
  return (
    <Card item={item} tag={isYours && <YoursTag />}>
      <p>{categoryLabels[item.category]}</p>
      <p>{formatDeadline(item.pickupUntil)}</p>
      <p>{count} available</p>
      {distance !== undefined && (
        <strong className="text-ps-300">
          {distance < 1
            ? Math.round(distance * 1000) + ' m'
            : distance.toFixed(1) + ' km'}{' '}
          away
        </strong>
      )}
      <a
        className="w-fit underline underline-offset-4 hover:text-ps-300"
        href={directions(item.pickupPin)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Google Maps directions ↗
      </a>
    </Card>
  )
}

export default PackageCard
