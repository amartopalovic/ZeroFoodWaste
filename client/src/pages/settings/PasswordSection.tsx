import { zodResolver } from '@hookform/resolvers/zod'
import { passwordChangeSchema } from '@zfw/shared'
import FormSection from '../../components/ui/FormSection.tsx'
import PasswordField from '../../components/ui/PasswordField.tsx'
import { useChangePassword } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'

const emptyValues = { currentPassword: '', newPassword: '' }

function PasswordSection() {
  const { register, errors, sectionProps } = useSubmitForm({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: emptyValues,
    mutation: useChangePassword(),
    getNextValues: () => emptyValues,
  })

  return (
    <FormSection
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
    </FormSection>
  )
}

export default PasswordSection
