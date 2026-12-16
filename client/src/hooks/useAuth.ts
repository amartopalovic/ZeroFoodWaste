import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { LoginData, RecipientType, Role, SignupData } from '@zfw/shared'
import { api, ApiError } from '../utils/api.ts'

export type User = {
  id: string
  name: string
  email: string
  role: Role
  businessName?: string
  recipientType?: RecipientType
  organizationName?: string
}

type UserAnswer = { user: User }

const currentUserKey = ['currentUser']

// The data is the user, or null when nobody is logged in.
export function useCurrentUser() {
  return useQuery({
    queryKey: currentUserKey,
    queryFn: async () => {
      try {
        return (await api<UserAnswer>('/auth/me')).user
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    retry: false,
  })
}

// Logging in and signing up both answer with the user, who is logged in from then on.
function useAuthMutation<Data>(path: string) {
  const queryClient = useQueryClient()

  return useMutation<User, Error, Data>({
    mutationFn: async (data) =>
      (await api<UserAnswer>(path, { method: 'POST', body: data })).user,
    onSuccess: async (user) => {
      // A check that started before the login must not overwrite the user with null.
      await queryClient.cancelQueries({ queryKey: currentUserKey })
      queryClient.setQueryData(currentUserKey, user)
    },
  })
}

export function useLogIn() {
  return useAuthMutation<LoginData>('/auth/login')
}

export function useSignUp() {
  return useAuthMutation<SignupData>('/auth/signup')
}

export function useLogOut() {
  const queryClient = useQueryClient()

  return useMutation<void, Error>({
    mutationFn: () => api('/auth/logout', { method: 'POST' }),
    // Also after an error, for example when the login had already expired.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: currentUserKey }),
  })
}
