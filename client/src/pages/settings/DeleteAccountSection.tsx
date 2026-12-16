import { zodResolver } from '@hookform/resolvers/zod'
import { accountDeletionSchema } from '@zfw/shared'
import PasswordField from '../../components/ui/PasswordField.tsx'
import { useDeleteAccount } from '../../hooks/useSettings.ts'
import SettingsSection from './SettingsSection.tsx'
import { useSettingsForm } from './useSettingsForm.ts'

const emptyValues = { password: '' }

function DeleteAccountSection() {
  const { register, errors, sectionProps } = useSettingsForm({
    resolver: zodResolver(accountDeletionSchema),
    defaultValues: emptyValues,
    mutation: useDeleteAccount(),
    getNextValues: () => emptyValues,
  })

  return (
    <SettingsSection
      title="Delete account"
      button="Delete my account"
      buttonVariant="danger"
      {...sectionProps}
    >
      <p className="text-[18px] leading-normal text-ps-100">
        This permanently deletes your account. It cannot be undone.
      </p>
      <PasswordField
        {...register('password')}
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
      />
    </SettingsSection>
  )
}

export default DeleteAccountSection
