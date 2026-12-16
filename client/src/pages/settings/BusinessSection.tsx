import { useController } from 'react-hook-form'
import FormSection from '../../components/ui/FormSection.tsx'
import PinPicker from '../../components/ui/PinPicker.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { getProfileResolver } from './profileResolver.ts'

const getValues = (user: User) => ({
  businessName: user.businessName ?? '',
  closingTime: user.closingTime ?? '',
  address: user.address ?? '',
  pickupPin: user.pickupPin,
})

function BusinessSection({ user }: { user: User }) {
  const { register, control, errors, sectionProps } = useSubmitForm({
    resolver: getProfileResolver<ReturnType<typeof getValues>>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })
  const { field: pin } = useController({ control, name: 'pickupPin' })

  return (
    <FormSection
      title="Business"
      button="Save"
      successMessage="Saved."
      {...sectionProps}
    >
      <TextField
        {...register('businessName')}
        label="Business name"
        autoComplete="organization"
        error={errors.businessName?.message}
      />
      <TextField
        {...register('closingTime')}
        label="Closing time"
        type="time"
        error={errors.closingTime?.message}
      />
      <TextField
        {...register('address')}
        label="Address"
        hint="Optional. Shown next to your pin on the map."
        autoComplete="street-address"
        error={errors.address?.message}
      />
      <PinPicker
        label="Pickup location"
        value={pin.value}
        onChange={pin.onChange}
        error={errors.pickupPin?.message}
      />
    </FormSection>
  )
}

export default BusinessSection
