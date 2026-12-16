import { zodResolver } from '@hookform/resolvers/zod'
import { accountDeletionSchema } from '@zfw/shared'
import FormSection from '../../components/ui/FormSection.tsx'
import PasswordField from '../../components/ui/PasswordField.tsx'
import { useDeleteAccount } from '../../hooks/useSettings.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'

const emptyValues = { password: '' }

function DeleteAccountSection() {
  const { register, errors, sectionProps } = useSubmitForm({
    resolver: zodResolver(accountDeletionSchema),
    defaultValues: emptyValues,
    mutation: useDeleteAccount(),
    getNextValues: () => emptyValues,
  })

  return (
    <FormSection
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
    </FormSection>
  )
}

export default DeleteAccountSection
