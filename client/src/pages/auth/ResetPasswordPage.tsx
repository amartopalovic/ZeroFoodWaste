import { zodResolver } from '@hookform/resolvers/zod'
import { resetPasswordSchema } from '@zfw/shared'
import { Link, useParams } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import PasswordField from '../../components/ui/PasswordField.tsx'
import { useResetPassword } from '../../hooks/useAuth.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { useSubmitForm } from '../../hooks/useSubmitForm.ts'
import { ApiError } from '../../utils/api.ts'
import AuthMessage from './AuthMessage.tsx'
import AuthPage from './AuthPage.tsx'

// Opened from the link in the email, which ends with the token.
function ResetPasswordPage() {
  const { token = '' } = useParams()

  return (
    <AuthPage name="Set a new password" title="Set a new password">
      <ResetPasswordForm key={token} token={token} />
    </AuthPage>
  )
}

function ResetPasswordForm({ token }: { token: string }) {
  const resetPassword = useResetPassword()
  useKeepFocus(resetPassword.isPending)
  const {
    register,
    errors,
    sectionProps: { onSubmit, isPending, errorMessage },
  } = useSubmitForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: '' },
    mutation: resetPassword,
    getNextValues: () => ({ token, password: '' }),
  })

  if (errorMessage && isInvalidLink(resetPassword.error)) {
    return (
      <AuthMessage message={errorMessage} isError>
        <p>
          <Link to="/forgot-password" className={linkStyle}>
            Ask for a new link
          </Link>
        </p>
      </AuthMessage>
    )
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6">
      <FormError message={errorMessage} />
      <PasswordField
        {...register('password')}
        label="New password"
        hint="At least 8 characters, with a number and a capital letter"
        autoComplete="new-password"
        error={errors.password?.message}
      />
      <Button type="submit" disabled={isPending}>
        Change password
      </Button>
    </form>
  )
}

// The server refuses the link and a weak password with the same status. Only an error about
// the password names a field, and that one is shown under it.
function isInvalidLink(error: Error | null) {
  return error instanceof ApiError && error.status === 400
}

export default ResetPasswordPage
