import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  PackageCategory,
  PackageEditData,
  PackagePostData,
  PackageStatus,
  PackageStatusData,
  Pin,
  PriceType,
  ReservationMethod,
} from '@zfw/shared'
import { api, ApiError } from '../utils/api.ts'
import type { Reservation } from './useReservations.ts'

export type Package = {
  id: string
  donatorId: string
  title: string
  description?: string
  category: PackageCategory
  priceType: PriceType
  price: number
  // A full date and time, such as 2026-12-16T20:00:00.000Z
  pickupUntil: string
  status: PackageStatus
  businessName: string
  address?: string
  pickupPin: Pin
  createdAt: string
  // Only for a reserved package, and only for those who may know. The recipient gets their
  // own reservation, the owner and the admin get the recipient's name.
  reservation?:
    | Reservation
    | { id: string; method: ReservationMethod; recipientName?: string }
}

// Only the owner and the admin get a name, and there is none when the recipient has deleted
// their account.
export function getRecipientName({ reservation }: Package) {
  return reservation && 'recipientName' in reservation
    ? reservation.recipientName
    : undefined
}

const REFRESH_INTERVAL_MS = 15_000

// Loads again every 15 seconds, and when the window is opened again (TanStack Query does that
// by itself).
export const autoRefresh = {
  // After a failed first load the page waits for "Try again" instead of switching between
  // the error and the loading text.
  refetchInterval: (query: { state: { status: string; data?: unknown } }) =>
    query.state.status === 'error' && !query.state.data
      ? false
      : REFRESH_INTERVAL_MS,
  // Once, but not when the server has answered that there is no such package.
  retry: (failures: number, error: Error) =>
    failures < 1 && !(error instanceof ApiError && error.status === 404),
  // Without a connection the request fails and shows an error, instead of waiting.
  networkMode: 'always' as const,
}

// The packages that can be reserved now, soonest deadline first
export function useAvailablePackages() {
  return useQuery({
    queryKey: ['packages', 'available'],
    queryFn: async () =>
      (await api<{ packages: Package[] }>('/packages')).packages,
    ...autoRefresh,
  })
}

// One package, in any status
export function usePackage(id: string) {
  return useQuery({
    queryKey: ['packages', 'one', id],
    queryFn: async () =>
      (await api<{ package: Package }>(`/packages/${encodeURIComponent(id)}`))
        .package,
    ...autoRefresh,
  })
}

// All packages of the donator who is logged in, newest first
export function useMyPackages() {
  return useQuery({
    queryKey: ['packages', 'mine'],
    queryFn: async () =>
      (await api<{ packages: Package[] }>('/packages/mine')).packages,
    ...autoRefresh,
  })
}

// Loads every list, package and reservation again that was loaded before, also those of pages that are not
// open now, so that no page shows the old state first.
export function useRefreshPackages() {
  const queryClient = useQueryClient()

  return () =>
    queryClient.invalidateQueries({
      queryKey: ['packages'],
      refetchType: 'all',
    })
}

// The changes below are finished only when the lists show them.

export function usePostPackages() {
  const refresh = useRefreshPackages()

  return useMutation<Package[], Error, PackagePostData>({
    mutationFn: async (data) =>
      (
        await api<{ packages: Package[] }>('/packages', {
          method: 'POST',
          body: data,
        })
      ).packages,
    onSuccess: refresh,
    networkMode: 'always',
  })
}

// When the server refuses one of these, the package has usually changed in the meantime,
// so the lists are loaded again as well.

export function useEditPackage(id: string) {
  const refresh = useRefreshPackages()

  return useMutation<Package, Error, PackageEditData>({
    mutationFn: async (data) =>
      (
        await api<{ package: Package }>(`/packages/${id}`, {
          method: 'PATCH',
          body: data,
        })
      ).package,
    onSettled: refresh,
    networkMode: 'always',
  })
}

export function useCancelPackage(id: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error>({
    mutationFn: () => api(`/packages/${id}/cancel`, { method: 'POST' }),
    onSettled: refresh,
    networkMode: 'always',
  })
}

export function useSetPackageStatus(id: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error, PackageStatusData>({
    mutationFn: (data) =>
      api(`/packages/${id}/status`, { method: 'PATCH', body: data }),
    onSettled: refresh,
    networkMode: 'always',
  })
}
