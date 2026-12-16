import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '@zfw/shared'
import { useForm } from 'react-hook-form'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import PasswordField from '../../components/ui/PasswordField.tsx'
import TextField from '../../components/ui/TextField.tsx'
import { useCurrentUser, useLogIn } from '../../hooks/useAuth.ts'
import AuthPage from './AuthPage.tsx'

function LoginPage() {
  return (
    <AuthPage
      name="Log in"
      title="Log in"
      other={{ question: 'No account yet?', label: 'Sign up', to: '/signup' }}
    >
      <LoginForm />
    </AuthPage>
  )
}

function LoginForm() {
  const logIn = useLogIn()
  const { blockedMessage } = useCurrentUser()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  return (
    <form
      noValidate
      onSubmit={handleSubmit((data) => logIn.mutate(data))}
      className="grid gap-6"
    >
      <FormError message={logIn.error?.message ?? blockedMessage} />
      <TextField
        {...register('email')}
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
      />
      <PasswordField
        {...register('password')}
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
      />
      <Button type="submit" disabled={logIn.isPending}>
        Log in
      </Button>
    </form>
  )
}

export default LoginPage
