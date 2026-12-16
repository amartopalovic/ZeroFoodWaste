import { zodResolver } from '@hookform/resolvers/zod'
import { getProfileSchema, type ProfileData } from '@zfw/shared'
import type { FieldValues, Resolver } from 'react-hook-form'
import type { User } from '../../hooks/useAuth.ts'

// The shared rules for the fields this user may edit. They check only the fields a form
// holds, so every section can use them for its own part.
export function getProfileResolver<Values extends FieldValues>(user: User) {
  return zodResolver(getProfileSchema(user) as never) as unknown as Resolver<
    Values,
    unknown,
    ProfileData
  >
}
