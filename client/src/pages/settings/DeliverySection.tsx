import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { getProfileResolver } from './profileResolver.ts'
import SettingsSection from './SettingsSection.tsx'
import { useSettingsForm } from './useSettingsForm.ts'

type DeliveryValues = { organizationName?: string; deliveryAddress: string }

// A citizen's form does not hold an organization name, so it is neither checked nor sent.
const getValues = (user: User): DeliveryValues => ({
  ...(user.recipientType === 'organization' && {
    organizationName: user.organizationName ?? '',
  }),
  deliveryAddress: user.deliveryAddress ?? '',
})

function DeliverySection({ user }: { user: User }) {
  const { register, errors, sectionProps } = useSettingsForm({
    resolver: getProfileResolver<DeliveryValues>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })

  return (
    <SettingsSection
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
    </SettingsSection>
  )
}

export default DeliverySection
