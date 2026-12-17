import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  ForgotPasswordData,
  LoginData,
  NotificationPreferences,
  Pin,
  RecipientType,
  ResetPasswordData,
  Role,
  SignupData,
} from '@zfw/shared'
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
  phone?: string
  closingTime?: string
  address?: string
  pickupPin?: Pin
  deliveryAddress?: string
  deliveryPin?: Pin
  // Both switches of the user's role. The admin has none.
  notificationPreferences?: NotificationPreferences
}

export type UserAnswer = { user: User }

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

// Both steps of a password reset answer with a message to show.
type MessageAnswer = { message: string }

export function useForgotPassword() {
  return useMutation<MessageAnswer, Error, ForgotPasswordData>({
    mutationFn: (data) =>
      api('/auth/forgot-password', { method: 'POST', body: data }),
    networkMode: 'always',
  })
}

// Leads to the login page, which shows the message. The address with the used link does not
// stay in the browser's history.
export function useResetPassword() {
  const navigate = useNavigate()

  return useMutation<MessageAnswer, Error, ResetPasswordData>({
    mutationFn: (data) =>
      api('/auth/reset-password', { method: 'POST', body: data }),
    onSuccess: ({ message }) =>
      navigate('/login', { replace: true, state: { message } }),
    networkMode: 'always',
    // As above: the request holds the password.
    gcTime: 0,
  })
}

// Shows the new details of the user who is logged in, without asking the server again.
export function useUpdateCurrentUser() {
  const queryClient = useQueryClient()

  return async (user: User) => {
    // A check that started before the change must not bring the old details back.
    await queryClient.cancelQueries({ queryKey: currentUserKey })
    queryClient.setQueryData<CurrentUser>(currentUserKey, { user })
  }
}

// For when the login has ended on the server: forgets the user and leads to the homepage.
export function useLeave() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return async () => {
    await queryClient.cancelQueries()
    // The homepage comes first. Otherwise a protected page would notice that the user is
    // gone and lead to the login page.
    flushSync(() => navigate('/'))
    changeCurrentUser(queryClient, null)
  }
}

export function useLogOut() {
  const leave = useLeave()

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
    onSuccess: leave,
    // Without a connection it fails, instead of waiting for one.
    networkMode: 'always',
  })
}
