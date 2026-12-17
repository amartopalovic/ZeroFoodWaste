import { useMutation, useQuery } from '@tanstack/react-query'
import type { PickupCodeData, ReservationStatus } from '@zfw/shared'
import { api } from '../utils/api.ts'
import { autoRefresh, type Package, useRefreshPackages } from './usePackages.ts'

// The recipient's own reservation, as only they get it
export type Reservation = {
  id: string
  status: ReservationStatus
  // Both are missing once the reservation is cancelled. Not every business has a phone.
  pickupCode?: string
  businessPhone?: string
  cancelledBy?: 'recipient' | 'donator' | 'admin'
  createdAt: string
}

export type ReservationWithPackage = Reservation & { package: Package }

// All reservations of the recipient who is logged in, newest first. The key starts with
// "packages", so that they are loaded again together with the packages.
export function useMyReservations() {
  return useQuery({
    queryKey: ['packages', 'reservations'],
    queryFn: async () =>
      (
        await api<{ reservations: ReservationWithPackage[] }>(
          '/reservations/mine',
        )
      ).reservations,
    ...autoRefresh,
  })
}

// The changes below are finished only when the pages show them. A refusal usually means
// that the package has changed in the meantime, so everything is loaded again then as well.

export function useReserve(packageId: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error>({
    mutationFn: () =>
      api(`/packages/${packageId}/reservation`, { method: 'POST' }),
    onSettled: refresh,
    networkMode: 'always',
  })
}

export function useCancelReservation(id: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error>({
    mutationFn: () => api(`/reservations/${id}/cancel`, { method: 'POST' }),
    onSettled: refresh,
    networkMode: 'always',
  })
}

// For the donator. The recipient tells the code at the counter.
export function useConfirmPickup(id: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error, PickupCodeData>({
    mutationFn: (data) =>
      api(`/reservations/${id}/confirm-pickup`, { method: 'POST', body: data }),
    onSettled: refresh,
    networkMode: 'always',
  })
}
