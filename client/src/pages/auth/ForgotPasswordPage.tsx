import { zodResolver } from '@hookform/resolvers/zod'
import { forgotPasswordSchema } from '@zfw/shared'
import { useForm } from 'react-hook-form'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import TextField from '../../components/ui/TextField.tsx'
import { useForgotPassword } from '../../hooks/useAuth.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import AuthMessage from './AuthMessage.tsx'
import AuthPage from './AuthPage.tsx'

function ForgotPasswordPage() {
  return (
    <AuthPage
      name="Forgot your password?"
      title="Forgot your password?"
      other={{ label: 'Back to log in', to: '/login' }}
    >
      <ForgotPasswordForm />
    </AuthPage>
  )
}

function ForgotPasswordForm() {
  const forgotPassword = useForgotPassword()
  useKeepFocus(forgotPassword.isPending)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  if (forgotPassword.data) {
    return <AuthMessage message={forgotPassword.data.message} />
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit((data) => forgotPassword.mutate(data))}
      className="grid gap-6"
    >
      <p className="text-[18px] leading-normal text-ps-100">
        Enter your email and we will send you a link to set a new password.
      </p>
      <FormError message={forgotPassword.error?.message} />
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
      />
      <Button type="submit" disabled={forgotPassword.isPending}>
        Send reset link
      </Button>
    </form>
  )
}

export default ForgotPasswordPage
