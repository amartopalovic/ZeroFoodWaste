import { zodResolver } from '@hookform/resolvers/zod'
import { passwordChangeSchema } from '@zfw/shared'
import PasswordField from '../../components/ui/PasswordField.tsx'
import { useChangePassword } from '../../hooks/useSettings.ts'
import SettingsSection from './SettingsSection.tsx'
import { useSettingsForm } from './useSettingsForm.ts'

const emptyValues = { currentPassword: '', newPassword: '' }

function PasswordSection() {
  const { register, errors, sectionProps } = useSettingsForm({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: emptyValues,
    mutation: useChangePassword(),
    getNextValues: () => emptyValues,
  })

  return (
    <SettingsSection
      title="Password"
      button="Change password"
      successMessage="Your password is changed."
      {...sectionProps}
    >
      <PasswordField
        {...register('currentPassword')}
        label="Current password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
      />
      <PasswordField
        {...register('newPassword')}
        label="New password"
        hint="At least 8 characters, with a number and a capital letter"
        autoComplete="new-password"
        error={errors.newPassword?.message}
      />
    </SettingsSection>
  )
}

export default PasswordSection
