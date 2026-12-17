import { useMutation } from '@tanstack/react-query'
import type {
  AccountDeletionData,
  PasswordChangeData,
  ProfileData,
} from '@zfw/shared'
import { api } from '../utils/api.ts'
import {
  type User,
  type UserAnswer,
  useLeave,
  useUpdateCurrentUser,
} from './useAuth.ts'

// Changes only the fields that are sent.
export function useUpdateProfile() {
  const updateCurrentUser = useUpdateCurrentUser()

  return useMutation<User, Error, ProfileData>({
    mutationFn: async (data) =>
      (await api<UserAnswer>('/users/me', { method: 'PATCH', body: data }))
        .user,
    onSuccess: updateCurrentUser,
    // Without a connection it fails, instead of waiting for one.
    networkMode: 'always',
  })
}

// These two requests hold a password, so they are not kept after the form is gone. Like the
// one above, they fail at once without a connection.

export function useChangePassword() {
  return useMutation<void, Error, PasswordChangeData>({
    mutationFn: (data) =>
      api('/users/me/password', { method: 'PATCH', body: data }),
    gcTime: 0,
    networkMode: 'always',
  })
}

export function useDeleteAccount() {
  const leave = useLeave()

  return useMutation<void, Error, AccountDeletionData>({
    mutationFn: (data) => api('/users/me', { method: 'DELETE', body: data }),
    onSuccess: leave,
    gcTime: 0,
    networkMode: 'always',
  })
}
