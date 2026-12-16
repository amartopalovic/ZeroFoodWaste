import type { Pin } from '@zfw/shared'
import { useController } from 'react-hook-form'
import FormSection from '../../components/ui/FormSection.tsx'
import PinPicker from '../../components/ui/PinPicker.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { getProfileResolver } from './profileResolver.ts'

type DeliveryValues = {
  organizationName?: string
  deliveryAddress: string
  deliveryPin?: Pin
}

// A citizen's form does not hold an organization name, so it is neither checked nor sent.
const getValues = (user: User): DeliveryValues => ({
  ...(user.recipientType === 'organization' && {
    organizationName: user.organizationName ?? '',
  }),
  deliveryAddress: user.deliveryAddress ?? '',
  deliveryPin: user.deliveryPin,
})

function DeliverySection({ user }: { user: User }) {
  const { register, control, errors, sectionProps } = useSubmitForm({
    resolver: getProfileResolver<DeliveryValues>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })
  const { field: pin } = useController({ control, name: 'deliveryPin' })

  return (
    <FormSection
      title="Delivery address"
      button="Save"
      successMessage="Saved."
      {...sectionProps}
    >
      {user.recipientType === 'organization' && (
        <TextField
          {...register('organizationName')}
          label="Organization name"
          autoComplete="organization"
          error={errors.organizationName?.message}
        />
      )}
      <TextField
        {...register('deliveryAddress')}
        label="Delivery address"
        hint="Optional. Helps the volunteer find you."
        autoComplete="street-address"
        error={errors.deliveryAddress?.message}
      />
      <PinPicker
        label="Delivery location"
        value={pin.value}
        onChange={pin.onChange}
        error={errors.deliveryPin?.message}
      />
    </FormSection>
  )
}

export default DeliverySection
