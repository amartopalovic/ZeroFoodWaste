import { zodResolver } from '@hookform/resolvers/zod'
import { pickupCodeSchema } from '@zfw/shared'
import { useId } from 'react'
import Button from '../../components/ui/Button.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { useConfirmPickup } from '../../hooks/useReservations.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'

const resolver = zodResolver(pickupCodeSchema)
const emptyValues = { pickupCode: '' }

type PickupFormProps = {
  packageTitle: string
  recipientName?: string
  // Once one has accepted the delivery
  volunteerName?: string
  // Belongs to the row, which shows an error that is not about the code: the form may be
  // gone by then.
  mutation: ReturnType<typeof useConfirmPickup>
  onSubmit: () => void
  onClose: () => void
}

// Where the donator types the code that the recipient or the volunteer shows at the counter
function PickupForm({
  packageTitle,
  recipientName,
  volunteerName,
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
  // After a failed send the keyboard stays on Confirm. A wrong code takes it to the field.
  useKeepFocus(sectionProps.isPending)

  const noteId = useId()
  const note =
    volunteerName &&
    recipientName &&
    // A name such as Amar T. already ends the sentence.
    `${volunteerName} collects this package for ${recipientName}.`.replace(
      /\.\.$/,
      '.',
    )

  return (
    <form
      noValidate
      onSubmit={(event) => {
        onSubmit()
        return sectionProps.onSubmit(event)
      }}
      aria-label={`Confirm pickup of ${packageTitle}`}
      aria-describedby={note ? noteId : undefined}
      className="mt-6 grid max-w-[608px] gap-6"
    >
      {note && (
        <p id={noteId} className="text-[16px] leading-snug wrap-anywhere">
          {note}
        </p>
      )}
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
