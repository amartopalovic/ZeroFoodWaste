import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { LoginData, RecipientType, Role, SignupData } from '@zfw/shared'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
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

type CurrentUser = {
  user: User | null
  // The server's message when the account is blocked. The user then counts as logged out.
  blockedMessage?: string
}

const currentUserKey = ['currentUser']

async function loadCurrentUser(): Promise<CurrentUser> {
  try {
    return await api<UserAnswer>('/auth/me')
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 401) return { user: null }
      if (error.status === 403) {
        return { user: null, blockedMessage: error.message }
      }
    }
    throw error
  }
}

// The user is null when nobody is logged in. While isPending is true, the app does not know
// yet whether someone is.
export function useCurrentUser() {
  const { data, isPending } = useQuery({
    queryKey: currentUserKey,
    queryFn: loadCurrentUser,
    retry: false,
  })

  return {
    user: data?.user ?? null,
    blockedMessage: data?.blockedMessage,
    isPending,
  }
}

// Replaces the current user and forgets everything that was loaded for the previous one.
function changeCurrentUser(queryClient: QueryClient, user: User | null) {
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] !== currentUserKey[0],
  })
  queryClient.setQueryData<CurrentUser>(currentUserKey, { user })
}

// Logging in and signing up both answer with the user, who is logged in from then on.
function useAuthMutation<Data>(path: string) {
  const queryClient = useQueryClient()

  return useMutation<User, Error, Data>({
    mutationFn: async (data) =>
      (await api<UserAnswer>(path, { method: 'POST', body: data })).user,
    onSuccess: async (user) => {
      // A check that started before the login must not overwrite the user with null.
      await queryClient.cancelQueries()
      changeCurrentUser(queryClient, user)
    },
    // The request holds the password, so it is not kept after the form is gone.
    gcTime: 0,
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
  const navigate = useNavigate()

  return useMutation<void, Error>({
    mutationFn: async () => {
      try {
        await api('/auth/logout', { method: 'POST' })
      } catch (error) {
        // The login had already expired, or the account is blocked: logged out as well.
        const isLoggedOut =
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403)
        if (!isLoggedOut) throw error
      }
    },
    onSuccess: async () => {
      await queryClient.cancelQueries()
      // The homepage comes first. Otherwise a protected page would notice that the user is
      // gone and lead to the login page.
      flushSync(() => navigate('/'))
      changeCurrentUser(queryClient, null)
    },
  })
}
