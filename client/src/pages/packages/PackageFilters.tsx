import { PACKAGE_CATEGORIES, type PackageCategory } from '@zfw/shared'
import Switch from '../../components/ui/Switch.tsx'
import { categoryLabels } from '../../utils/packageText.ts'

export type Filters = {
  category: PackageCategory | 'all'
  freeOnly: boolean
}

type PackageFiltersProps = {
  filters: Filters
  onChange: (filters: Filters) => void
}

const choices = [
  { value: 'all' as const, label: 'All' },
  ...PACKAGE_CATEGORIES.map((value) => ({
    value,
    label: categoryLabels[value],
  })),
]

function PackageFilters({ filters, onChange }: PackageFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed">
      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        {choices.map(({ value, label }) => {
          const isChosen = filters.category === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChange({ ...filters, category: value })}
              className={`rounded-lg border px-3.5 py-2 ${isChosen ? 'border-ps-500 bg-ps-500 text-ps-950' : 'border-ps-700 hover:border-ps-300'}`}
            >
              {label}
            </button>
          )
        })}
      </div>
      <Switch
        label="Free only"
        isOn={filters.freeOnly}
        onChange={(freeOnly) => onChange({ ...filters, freeOnly })}
      />
    </div>
  )
}

export default PackageFilters
