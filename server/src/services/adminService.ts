import { signupSchema } from '@zfw/shared'
import { User } from '../models/User.ts'
import { AppError } from '../utils/AppError.ts'
import { hashPassword } from './authService.ts'

const VARIABLE_NAMES = {
  name: 'ADMIN_NAME',
  email: 'ADMIN_EMAIL',
  password: 'ADMIN_PASSWORD',
} as const

type AdminField = keyof typeof VARIABLE_NAMES
type AdminDetails = Record<AdminField, string>

const FIELDS = Object.keys(VARIABLE_NAMES) as AdminField[]

// Checks the values from server/.env. The error names every variable with a problem,
// but never shows a value.
export function checkAdminDetails(
  values: Partial<Record<AdminField, string | undefined>>,
): AdminDetails {
  const missing = FIELDS.filter((field) => !values[field])
  if (missing.length > 0) {
    throw setupError(
      missing.map((field) => `${VARIABLE_NAMES[field]}: is missing`),
    )
  }

  // A volunteer signs up with exactly these three fields, so this applies the signup rules
  // to them. The role is not kept.
  const result = signupSchema.safeParse({ ...values, role: 'volunteer' })
  if (!result.success) {
    throw setupError(
      result.error.issues.map(
        (issue) =>
          `${VARIABLE_NAMES[issue.path[0] as AdminField]}: ${issue.message}`,
      ),
    )
  }

  const { name, email, password } = result.data
  return { name, email, password }
}

function setupError(problems: string[]) {
  return new AppError(
    400,
    [
      'The admin was not created. Check these variables in server/.env:',
      ...problems.map((problem) => `- ${problem}`),
    ].join('\n'),
  )
}

// Creates the admin, or changes nothing when the email already has an account.
export async function createAdmin({ name, email, password }: AdminDetails) {
  // The index that keeps emails unique must exist before the first user does.
  await User.init()

  const existingUser = await User.findOne({ email })
  if (existingUser) return { user: existingUser, created: false }

  const passwordHash = await hashPassword(password)
  const user = await User.create({ name, email, passwordHash, role: 'admin' })
  return { user, created: true }
}
