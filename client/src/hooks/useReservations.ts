import { useMutation, useQuery } from '@tanstack/react-query'
import type {
  PickupCodeData,
  ReservationData,
  ReservationMethod,
  ReservationStatus,
} from '@zfw/shared'
import { api } from '../utils/api.ts'
import { autoRefresh, type Package, useRefreshPackages } from './usePackages.ts'

// The recipient's own reservation, as only they get it
export type Reservation = {
  id: string
  method: ReservationMethod
  status: ReservationStatus
  // Both are missing once the reservation is cancelled or expired. Not every business has a
  // phone.
  pickupCode?: string
  businessPhone?: string
  // Once one has accepted the delivery. The phone is missing after the delivery has ended.
  volunteer?: { name: string; phone?: string }
  cancelledBy?: 'recipient' | 'donator' | 'admin'
  createdAt: string
}

export type ReservationWithPackage = Reservation & { package: Package }

const WAITING_STATUSES: ReservationStatus[] = ['reserved', 'preparing', 'ready']

// Not finished yet: the recipient does not have the package, and can still get it. A delivery
// is a reservation too, so this is the rule for both.
export function isActiveReservation({ status }: { status: ReservationStatus }) {
  return WAITING_STATUSES.includes(status) || status === 'inDelivery'
}

// Whether the recipient can collect the package with the pickup code. Once a volunteer has
// accepted the delivery, only the volunteer can.
export function canCollect({ status, volunteer }: Reservation) {
  return WAITING_STATUSES.includes(status) && !volunteer
}

// All reservations of the recipient who is logged in, newest first. The key starts with
// "packages", so that they are loaded again together with the packages. Nothing is loaded
// for anyone else.
export function useMyReservations(isRecipient = true) {
  return useQuery({
    queryKey: ['packages', 'reservations'],
    queryFn: async () =>
      (
        await api<{ reservations: ReservationWithPackage[] }>(
          '/reservations/mine',
        )
      ).reservations,
    enabled: isRecipient,
    ...autoRefresh,
  })
}

// The changes below are finished only when the pages show them. A refusal usually means
// that the package has changed in the meantime, so everything is loaded again then as well.

export function useReserve(packageId: string) {
  const refresh = useRefreshPackages()

  return useMutation<void, Error, ReservationData>({
    mutationFn: (data) =>
      api(`/packages/${packageId}/reservation`, { method: 'POST', body: data }),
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
