import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { getProfileResolver } from './profileResolver.ts'
import SettingsSection from './SettingsSection.tsx'
import { useSettingsForm } from './useSettingsForm.ts'

const getValues = (user: User) => ({
  name: user.name,
  phone: user.phone ?? '',
})

function ProfileSection({ user }: { user: User }) {
  const { register, errors, sectionProps } = useSettingsForm({
    resolver: getProfileResolver<ReturnType<typeof getValues>>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })

  return (
    <SettingsSection
      title="Profile"
      button="Save"
      successMessage="Saved."
      {...sectionProps}
    >
      <TextField
        {...register('name')}
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
      />
      <TextField
        {...register('phone')}
        label="Phone"
        hint="Optional"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
      />
      <TextField
        label="Email"
        hint="Your email cannot be changed."
        type="email"
        value={user.email}
        readOnly
      />
    </SettingsSection>
  )
}

export default ProfileSection
