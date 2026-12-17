import { zodResolver } from '@hookform/resolvers/zod'
import { pickupCodeSchema } from '@zfw/shared'
import Button from '../../components/ui/Button.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { useConfirmPickup } from '../../hooks/useReservations.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'

const resolver = zodResolver(pickupCodeSchema)
const emptyValues = { pickupCode: '' }

type PickupFormProps = {
  packageTitle: string
  // Belongs to the row, which shows an error that is not about the code: the form may be
  // gone by then.
  mutation: ReturnType<typeof useConfirmPickup>
  onSubmit: () => void
  onClose: () => void
}

// Where the donator types the code that the recipient tells at the counter
function PickupForm({
  packageTitle,
  mutation,
  onSubmit,
  onClose,
}: PickupFormProps) {
  const { register, errors, sectionProps } = useSubmitForm({
    resolver,
    defaultValues: emptyValues,
    mutation,
    getNextValues: () => emptyValues,
  })

  return (
    <form
      noValidate
      onSubmit={(event) => {
        onSubmit()
        return sectionProps.onSubmit(event)
      }}
      aria-label={`Confirm pickup of ${packageTitle}`}
      className="mt-6 grid max-w-[608px] gap-6"
    >
      <TextField
        {...register('pickupCode')}
        label="Pickup code"
        inputMode="numeric"
        autoComplete="off"
        autoFocus
        error={errors.pickupCode?.message}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={sectionProps.isPending}>
          Confirm
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
    </form>
  )
}

export default PickupForm
