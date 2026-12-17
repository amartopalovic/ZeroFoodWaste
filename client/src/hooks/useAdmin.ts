import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { Role, Statistics, UserEditData } from '@zfw/shared'
import { api } from '../utils/api.ts'
import type { User } from './useAuth.ts'
import { autoRefresh } from './usePackages.ts'

// What only the admin loads and changes.

export function useStatistics() {
  return useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => api<Statistics>('/admin/stats'),
    ...autoRefresh,
  })
}

// A user as the admin sees them
export type AdminUser = Pick<
  User,
  | 'id'
  | 'name'
  | 'email'
  | 'role'
  | 'phone'
  | 'businessName'
  | 'closingTime'
  | 'address'
  | 'recipientType'
  | 'organizationName'
> & { blocked: boolean; createdAt: string }

// Which part of a list is shown
export type Pages = { page: number; pageCount: number; total: number }

type UserList = Pages & { users: AdminUser[] }

export type UserQuery = {
  search: string
  role: Exclude<Role, 'admin'> | 'all'
  page: number
}

const usersKey = ['admin', 'users']

// One page of the users, newest first. The last answer stays until the new one is here. The
// list does not load again by itself, because someone who signs up at that moment could move
// the user whom the admin is editing to the next page.
export function useUsers({ search, role, page }: UserQuery) {
  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)
  if (role !== 'all') params.set('role', role)

  return useQuery({
    queryKey: [...usersKey, params.toString()],
    queryFn: () => api<UserList>(`/admin/users?${params}`),
    placeholderData: keepPreviousData,
    retry: autoRefresh.retry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    networkMode: 'always',
  })
}

// Changes only the fields that are sent. The user keeps their place in the list, also when
// they no longer match the search.
export function useEditUser(id: string) {
  const queryClient = useQueryClient()

  return useMutation<AdminUser, Error, UserEditData>({
    mutationFn: async (data) =>
      (
        await api<{ user: AdminUser }>(`/admin/users/${id}`, {
          method: 'PATCH',
          body: data,
        })
      ).user,
    onSuccess: async (user) => {
      // An answer that was already on its way must not bring the old details back, so it is
      // asked for again.
      const interrupted = queryClient
        .getQueryCache()
        .findAll({ queryKey: usersKey, fetchStatus: 'fetching' })
      await queryClient.cancelQueries({ queryKey: usersKey })
      queryClient.setQueriesData<UserList>({ queryKey: usersKey }, (list) =>
        list
          ? {
              ...list,
              users: list.users.map((other) =>
                other.id === user.id ? user : other,
              ),
            }
          : list,
      )
      void queryClient.refetchQueries({
        queryKey: usersKey,
        predicate: (query) => interrupted.includes(query),
      })
    },
    networkMode: 'always',
  })
}
