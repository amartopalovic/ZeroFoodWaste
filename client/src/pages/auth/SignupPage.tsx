import { useForm, useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import Button from '../../components/ui/Button.tsx'
import ChoiceCards from '../../components/ui/ChoiceCards.tsx'
import FormError from '../../components/ui/FormError.tsx'
import PasswordField from '../../components/ui/PasswordField.tsx'
import TextField from '../../components/ui/TextField.tsx'
import { useSignUp } from '../../hooks/useAuth.ts'
import { useKeepFocus } from '../../hooks/useKeepFocus.ts'
import { ApiError } from '../../utils/api.ts'
import AuthPage from './AuthPage.tsx'
import { getDefaultValues, signupResolver } from './signupForm.ts'

const roleChoices = [
  {
    value: 'donator',
    title: 'I have surplus food',
    text: 'For bakeries, restaurants and shops',
  },
  {
    value: 'recipient',
    title: 'I need food',
    text: 'For citizens and humanitarian organizations',
  },
  { value: 'volunteer', title: 'I want to deliver', text: 'For volunteers' },
]

const recipientTypeChoices = [
  { value: 'citizen', title: 'Citizen' },
  { value: 'organization', title: 'Organization' },
]

function SignupPage() {
  return (
    <AuthPage
      name="Sign up"
      title="Create your account"
      other={{
        question: 'Already have an account?',
        label: 'Log in',
        to: '/login',
      }}
    >
      <SignupForm />
    </AuthPage>
  )
}

function SignupForm() {
  const [searchParams] = useSearchParams()
  const signUp = useSignUp()
  useKeepFocus(signUp.isPending)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: signupResolver,
    defaultValues: getDefaultValues(searchParams),
  })
  const [role, recipientType] = useWatch({
    control,
    name: ['role', 'recipientType'],
  })

  const onSubmit = handleSubmit((data) =>
    signUp.mutate(data, {
      onError: (error) => {
        // The only conflict at signup is an email that already has an account.
        if (isEmailTaken(error)) {
          setError('email', { message: error.message }, { shouldFocus: true })
        }
      },
    }),
  )

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6">
      <FormError
        message={isEmailTaken(signUp.error) ? undefined : signUp.error?.message}
      />
      <ChoiceCards
        {...register('role')}
        question="What brings you here?"
        choices={roleChoices}
        error={errors.role?.message}
      />
      {role === 'recipient' && (
        <ChoiceCards
          {...register('recipientType')}
          question="Who are you signing up as?"
          choices={recipientTypeChoices}
          className="grid-cols-2"
          error={errors.recipientType?.message}
        />
      )}
      <TextField
        {...register('name')}
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
      />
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
        hint="At least 8 characters, with a number and a capital letter"
        autoComplete="new-password"
        error={errors.password?.message}
      />
      {role === 'donator' && (
        <TextField
          {...register('businessName')}
          label="Business name"
          autoComplete="organization"
          error={errors.businessName?.message}
        />
      )}
      {role === 'recipient' && recipientType === 'organization' && (
        <TextField
          {...register('organizationName')}
          label="Organization name"
          autoComplete="organization"
          error={errors.organizationName?.message}
        />
      )}
      <Button type="submit" disabled={signUp.isPending}>
        Create account
      </Button>
    </form>
  )
}

function isEmailTaken(error: Error | null) {
  return error instanceof ApiError && error.status === 409
}

export default SignupPage
