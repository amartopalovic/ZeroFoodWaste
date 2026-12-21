import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { PackageStatus, Role, Statistics, UserEditData } from '@zfw/shared'
import type { RefObject } from 'react'
import { api } from '../utils/api.ts'
import type { User } from './useAuth.ts'
import {
  adminPackagesKey,
  autoRefresh,
  type Package,
  useRefreshPackages,
} from './usePackages.ts'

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
  | 'verification'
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

// What a list is asked for
export type ListQuery<Filter extends string> = {
  search: string
  filter: Filter | 'all'
  page: number
}

export type UserFilter = Exclude<Role, 'admin'>

// The last answer stays until the new one is here. A list does not load again by itself,
// because something new at that moment could move the row that the admin is working with to
// the next page.
const listOptions = {
  placeholderData: keepPreviousData,
  retry: autoRefresh.retry,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
  networkMode: 'always' as const,
}

function toParams(
  { search, filter, page }: ListQuery<string>,
  filterName: string,
) {
  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)
  if (filter !== 'all') params.set(filterName, filter)
  return params
}

const usersKey = ['admin', 'users']

// One page of the users, newest first
export function useUsers(query: ListQuery<UserFilter>) {
  const params = toParams(query, 'role')

  return useQuery({
    queryKey: [...usersKey, params.toString()],
    queryFn: () => api<UserList>(`/admin/users?${params}`),
    ...listOptions,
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

type PackageList = Pages & { packages: Package[] }

// The ids of the packages that the admin has worked with in the list that is open
export type KeptIds = RefObject<Set<string>>

// One page of all packages, newest first. It loads again after each of the admin's own
// actions. A package that the admin has worked with then keeps its place, also when it no
// longer matches, so that its row can show what has happened.
export function usePackageList(query: ListQuery<PackageStatus>, kept: KeptIds) {
  const queryClient = useQueryClient()
  const params = toParams(query, 'status')
  const queryKey = [...adminPackagesKey, params.toString()]

  return useQuery({
    queryKey,
    queryFn: async (): Promise<PackageList> => {
      const list = await loadPackages(params)
      const ids = new Set(list.packages.map(({ id }) => id))
      const missing = (
        queryClient.getQueryData<PackageList>(queryKey)?.packages ?? []
      ).filter(({ id }) => kept.current.has(id) && !ids.has(id))
      if (missing.length > 0) return addPackages(list, missing)

      // The last page was emptied, so the page before it takes its place.
      if (list.page > list.pageCount) {
        params.set('page', String(list.pageCount))
        return loadPackages(params)
      }
      return list
    },
    ...listOptions,
  })
}

const loadPackages = (params: URLSearchParams) =>
  api<PackageList>(`/admin/packages?${params}`)

// Puts packages that the answer no longer holds back in their places, as they are now.
async function addPackages(
  list: PackageList,
  missing: Package[],
): Promise<PackageList> {
  const added = await Promise.all(
    missing.map((item) =>
      api<{ package: Package }>(`/packages/${item.id}`).then(
        (answer) => answer.package,
        // Someone else has removed it. Its row says so.
        () => item,
      ),
    ),
  )
  const packages = [...list.packages, ...added].sort(compareNewestFirst)
  return {
    packages,
    page: list.page,
    // Never less than what is on the screen
    pageCount: Math.max(list.pageCount, list.page),
    total: Math.max(list.total, packages.length),
  }
}

// The order of the server
function compareNewestFirst(a: Package, b: Package) {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1
  return a.id < b.id ? 1 : -1
}

// Removes a package for good. Finished only when the lists show it.
export function useRemovePackage(id: string, onRemoved: () => void) {
  const queryClient = useQueryClient()
  const refresh = useRefreshPackages()

  return useMutation<void, Error>({
    mutationFn: () => api(`/admin/packages/${id}`, { method: 'DELETE' }),
    // Before the lists load again
    onSuccess: onRemoved,
    onSettled: async (_answer, error) => {
      await refresh()
      if (error) return
      // For when the list could not be loaded again
      queryClient.setQueriesData<PackageList>(
        { queryKey: adminPackagesKey },
        (list) =>
          list?.packages.some((item) => item.id === id)
            ? {
                ...list,
                packages: list.packages.filter((item) => item.id !== id),
                total: list.total - 1,
              }
            : list,
      )
    },
    networkMode: 'always',
  })
}
