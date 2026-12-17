import { PACKAGE_CATEGORIES, type PackageCategory } from '@zfw/shared'
import ChoiceButtons from '../../components/ui/ChoiceButtons.tsx'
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

const choices: { value: Filters['category']; label: string }[] = [
  { value: 'all', label: 'All' },
  ...PACKAGE_CATEGORIES.map((value) => ({
    value,
    label: categoryLabels[value],
  })),
]

function PackageFilters({ filters, onChange }: PackageFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-7 gap-y-4 text-[15px] leading-[normal] font-semibold font-stretch-semi-condensed">
      <ChoiceButtons
        label="Category"
        choices={choices}
        chosen={filters.category}
        onChoose={(category) => onChange({ ...filters, category })}
      />
      <Switch
        label="Free only"
        isOn={filters.freeOnly}
        onChange={(freeOnly) => onChange({ ...filters, freeOnly })}
      />
    </div>
  )
}

export default PackageFilters
