import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { getProfileResolver } from './profileResolver.ts'
import SettingsSection from './SettingsSection.tsx'
import { useSettingsForm } from './useSettingsForm.ts'

const getValues = (user: User) => ({
  businessName: user.businessName ?? '',
  closingTime: user.closingTime ?? '',
  address: user.address ?? '',
})

function BusinessSection({ user }: { user: User }) {
  const { register, errors, sectionProps } = useSettingsForm({
    resolver: getProfileResolver<ReturnType<typeof getValues>>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })

  return (
    <SettingsSection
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
    </SettingsSection>
  )
}

export default BusinessSection
