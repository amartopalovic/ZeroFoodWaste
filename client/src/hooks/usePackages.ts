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
  sponsored?: boolean
  price: number
  // A full date and time, such as 2026-12-16T20:00:00.000Z
  pickupUntil: string
  status: PackageStatus
  businessName: string
  address?: string
  pickupPin: Pin
  createdAt: string
  // Only for a reserved package, and only for those who may know. The recipient gets their
  // own reservation, the owner and the admin get the names of the recipient and the volunteer.
  reservation?:
    | Reservation
    | {
        id: string
        method: ReservationMethod
        recipientName?: string
        volunteerName?: string
      }
}

// Only the owner and the admin get names. There is none for someone who has deleted their
// account, and no volunteer before one has accepted the delivery.

export function getRecipientName({ reservation }: Package) {
  return reservation && 'recipientName' in reservation
    ? reservation.recipientName
    : undefined
}

export function getVolunteerName({ reservation }: Package) {
  return reservation && 'volunteerName' in reservation
    ? reservation.volunteerName
    : undefined
}

// Who brings the package to the recipient, for the owner and the admin. Nothing when the
// recipient collects it, or has collected it after all.
export function getDeliveryText(item: Package) {
  const { status, reservation } = item
  // Only the recipient's own reservation has a status. They read about it in other words.
  if (reservation?.method !== 'delivery' || 'status' in reservation) return

  const name = getVolunteerName(item)
  switch (status) {
    case 'reserved':
    case 'preparing':
    case 'ready':
      return name ? `${name} will collect it` : 'Delivery, no volunteer yet'
    case 'inDelivery':
      return name && `${name} is delivering it`
    case 'delivered':
      return name && `Delivered by ${name}`
  }
}

export const REFRESH_INTERVAL_MS = 15_000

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

// The admin's lists of packages (useAdmin.ts)
export const adminPackagesKey = ['packages', 'admin']

// Loads every list, package and reservation again that was loaded before, also those of pages that are not
// open now, so that no page shows the old state first.
export function useRefreshPackages() {
  const queryClient = useQueryClient()

  return () => {
    // Every search and page of the admin is a list of its own. Those that are not open now
    // are dropped instead, and load when they are opened.
    queryClient.removeQueries({ queryKey: adminPackagesKey, type: 'inactive' })
    return queryClient.invalidateQueries({
      queryKey: ['packages'],
      refetchType: 'all',
    })
  }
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

// Changes only the fields that are sent. Without any there is nothing to ask the server.
export function useEditPackage(item: Package) {
  const refresh = useRefreshPackages()
  const isEmpty = (data: PackageEditData) => Object.keys(data).length === 0

  return useMutation<Package, Error, PackageEditData>({
    mutationFn: async (data) =>
      isEmpty(data)
        ? item
        : (
            await api<{ package: Package }>(`/packages/${item.id}`, {
              method: 'PATCH',
              body: data,
            })
          ).package,
    onSettled: (_saved, _error, data) =>
      isEmpty(data) ? undefined : refresh(),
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
