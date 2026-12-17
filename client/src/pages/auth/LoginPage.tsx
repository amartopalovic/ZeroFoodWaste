import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '@zfw/shared'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import FormError from '../../components/ui/FormError.tsx'
import { linkStyle } from '../../components/ui/linkStyle.ts'
import PasswordField from '../../components/ui/PasswordField.tsx'
import TextField from '../../components/ui/TextField.tsx'
import { useCurrentUser, useLogIn } from '../../hooks/useAuth.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import {
  getReturnAddress,
  withReturnAddress,
} from '../../utils/returnAddress.ts'
import AuthMessage from './AuthMessage.tsx'
import AuthPage from './AuthPage.tsx'

function LoginPage() {
  const [searchParams] = useSearchParams()

  return (
    <AuthPage
      name="Log in"
      title="Log in"
      other={{ question: 'No account yet?', label: 'Sign up', to: '/signup' }}
    >
      <LoginForm />
      <p className="mt-8 text-[16px]">
        <Link
          to={withReturnAddress(
            '/forgot-password',
            getReturnAddress(searchParams),
          )}
          className={linkStyle}
        >
          Forgot your password?
        </Link>
      </p>
    </AuthPage>
  )
}

function LoginForm() {
  const logIn = useLogIn()
  useKeepFocus(logIn.isPending)
  const { blockedMessage } = useCurrentUser()
  const passedMessage = usePassedMessage()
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
      {/* Only until the user tries to log in */}
      {passedMessage && logIn.isIdle && !blockedMessage && (
        <AuthMessage message={passedMessage} />
      )}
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

// The message from the page that led here, such as after a password reset. The browser would
// keep it for a reload, so it is removed there and only this page still has it.
function usePassedMessage() {
  const { state, ...location } = useLocation()
  const navigate = useNavigate()
  const [message] = useState<string | undefined>(state?.message)

  useEffect(() => {
    if (state) navigate(location, { replace: true })
  })
  return message
}

export default LoginPage
