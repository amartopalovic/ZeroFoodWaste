import FormSection from '../../components/ui/FormSection.tsx'
import TextField from '../../components/ui/TextField.tsx'
import type { User } from '../../hooks/useAuth.ts'
import { useUpdateProfile } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { getProfileResolver } from './profileResolver.ts'

const getValues = (user: User) => ({
  name: user.name,
  phone: user.phone ?? '',
})

function ProfileSection({ user }: { user: User }) {
  const { register, errors, sectionProps } = useSubmitForm({
    resolver: getProfileResolver<ReturnType<typeof getValues>>(user),
    defaultValues: getValues(user),
    mutation: useUpdateProfile(),
    getNextValues: getValues,
  })

  return (
    <FormSection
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
    </FormSection>
  )
}

export default ProfileSection
