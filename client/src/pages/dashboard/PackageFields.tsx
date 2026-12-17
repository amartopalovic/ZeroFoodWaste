import { PACKAGE_CATEGORIES } from '@zfw/shared'
import { useEffect, useReducer } from 'react'
import {
  type Control,
  type FieldErrors,
  type UseFormRegister,
  useWatch,
} from 'react-hook-form'
import ChoiceCards from '../../components/ui/ChoiceCards.tsx'
import TextField from '../../components/ui/TextField.tsx'
import { categoryLabels } from '../../utils/packageText.ts'
import { getDeadline, getTime, type PackageFormValues } from './packageForm.ts'

const categoryChoices = PACKAGE_CATEGORIES.map((value) => ({
  value,
  title: categoryLabels[value],
}))

const priceChoices = [
  { value: 'free', title: 'Free' },
  { value: 'symbolic', title: 'Symbolic price' },
]

// Data is what the form sends, which differs between announcing and editing.
type PackageFieldsProps<Data> = {
  register: UseFormRegister<PackageFormValues>
  control: Control<PackageFormValues, unknown, Data>
  errors: FieldErrors<PackageFormValues>
  // When a time that was not touched keeps this deadline, also one that has passed
  savedDeadline?: string
}

// The fields that announcing and editing a package have in common
function PackageFields<Data>({
  register,
  control,
  errors,
  savedDeadline,
}: PackageFieldsProps<Data>) {
  const [priceType, time] = useWatch({
    control,
    name: ['priceType', 'pickupUntil'],
  })

  return (
    <>
      <TextField
        {...register('title')}
        label="Title"
        error={errors.title?.message}
      />
      <ChoiceCards
        {...register('category')}
        question="Category"
        choices={categoryChoices}
        className="grid-cols-2"
        error={errors.category?.message}
      />
      <TextField
        {...register('description')}
        label="Description"
        hint="Optional. The contents stay a surprise."
        rows={3}
        error={errors.description?.message}
      />
      <ChoiceCards
        {...register('priceType')}
        question="Price"
        choices={priceChoices}
        className="grid-cols-2"
        error={errors.priceType?.message}
      />
      {priceType === 'symbolic' && (
        <TextField
          {...register('price')}
          label="Price in KM"
          hint="At most 10 KM"
          inputMode="decimal"
          autoComplete="off"
          error={errors.price?.message}
        />
      )}
      <TextField
        {...register('pickupUntil')}
        label="Pick up until"
        type="time"
        action={<DeadlineDay time={time} savedDeadline={savedDeadline} />}
        error={errors.pickupUntil?.message}
      />
    </>
  )
}

const CHECK_INTERVAL_MS = 5_000

// "today" or "tomorrow", next to the chosen time. It also changes by itself when that time
// passes while the form is open. Nothing for a saved deadline that is on neither day.
function DeadlineDay({
  time,
  savedDeadline,
}: {
  time: string
  savedDeadline?: string
}) {
  const [, checkAgain] = useReducer((count: number) => count + 1, 0)
  useEffect(() => {
    const timer = setInterval(checkAgain, CHECK_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  const next = getDeadline(time)
  const isOtherDay =
    savedDeadline !== undefined &&
    time === getTime(savedDeadline) &&
    next?.date.toDateString() !== new Date(savedDeadline).toDateString()

  return (
    <span aria-live="polite" className="pr-2 text-[16px] text-ps-200">
      {!isOtherDay && next?.day}
    </span>
  )
}

export default PackageFields
