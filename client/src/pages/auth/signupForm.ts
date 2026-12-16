import { zodResolver } from '@hookform/resolvers/zod'
import { RECIPIENT_TYPES, type SignupData, signupSchema } from '@zfw/shared'
import type { Resolver } from 'react-hook-form'

type SignupRole = SignupData['role']

// Everything the form can hold. The shared rules keep only what belongs to the chosen role.
export type SignupFormValues = {
  role: SignupRole | null
  recipientType: (typeof RECIPIENT_TYPES)[number] | null
  name: string
  email: string
  password: string
  businessName: string
  organizationName: string
}

const SIGNUP_ROLES: SignupRole[] = ['donator', 'recipient', 'volunteer']

// The empty form, with the choice from a role link such as /signup?role=donator.
export function getDefaultValues(params: URLSearchParams): SignupFormValues {
  const role = SIGNUP_ROLES.find((item) => item === params.get('role')) ?? null
  const recipientType =
    role === 'recipient'
      ? RECIPIENT_TYPES.find((item) => item === params.get('type'))
      : undefined

  return {
    role,
    recipientType: recipientType ?? null,
    name: '',
    email: '',
    password: '',
    businessName: '',
    organizationName: '',
  }
}

type SignupResolver = Resolver<SignupFormValues, unknown, SignupData>

const checkRules = zodResolver(signupSchema) as unknown as SignupResolver

// While the role or the recipient type is not chosen, the shared rules report only that.
// The fields that every role has are then checked as well, as for a volunteer, so that the
// form shows all its errors at once.
export const signupResolver: SignupResolver = async (
  values,
  context,
  options,
) => {
  const result = await checkRules(values, context, options)
  if (!('role' in result.errors) && !('recipientType' in result.errors)) {
    return result
  }

  const common = await checkRules(
    { ...values, role: 'volunteer' },
    context,
    options,
  )
  return { values: {}, errors: { ...common.errors, ...result.errors } }
}
