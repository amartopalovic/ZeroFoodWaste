import {
  notifyManager,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { Pin, ReservationStatus } from '@zfw/shared'
import { api } from '../utils/api.ts'
import { autoRefresh, type Package, useRefreshPackages } from './usePackages.ts'

// A delivery as a volunteer gets it. Its id is the reservation's id.
export type Delivery = {
  id: string
  status: ReservationStatus
  createdAt: string
  package: Package
  // Only for an open request, and for the volunteer's own delivery until it has ended
  deliveryPin?: Pin
  // Only for the volunteer's own delivery until it has ended. Not everyone has a phone or
  // has written an address.
  deliveryAddress?: string
  recipient?: { name: string; phone?: string }
  businessPhone?: string
  // Missing once the package is collected
  pickupCode?: string
}

// The keys start with "packages", so that the lists are loaded again together with the
// packages.
const openKey = ['packages', 'deliveries', 'open']
const mineKey = ['packages', 'deliveries', 'mine']

async function loadDeliveries(path: string) {
  return (await api<{ deliveries: Delivery[] }>(path)).deliveries
}

// Both lists are only for volunteers. Nothing is loaded for anyone else.

// The requests that a volunteer can accept, oldest first
export function useOpenDeliveries(isVolunteer: boolean) {
  return useQuery({
    queryKey: openKey,
    queryFn: () => loadDeliveries('/deliveries/open'),
    enabled: isVolunteer,
    ...autoRefresh,
  })
}

// The deliveries of the volunteer who is logged in, newest first
export function useMyDeliveries(isVolunteer: boolean) {
  return useQuery({
    queryKey: mineKey,
    queryFn: () => loadDeliveries('/deliveries/mine'),
    enabled: isVolunteer,
    ...autoRefresh,
  })
}

// The volunteer has accepted it, and still has to deliver it.
export function isActiveDelivery({ status }: Delivery) {
  return status !== 'delivered' && status !== 'cancelled'
}

// The changes below are finished only when the pages show them. A refusal usually means
// that the delivery has changed in the meantime, so everything is loaded again then as well.

export function useAcceptDelivery() {
  return useDeliveryAction('accept-delivery')
}

export function useGiveUpDelivery() {
  return useDeliveryAction('give-up-delivery')
}

export function useSetDelivered() {
  return useDeliveryAction('delivered')
}

// Takes the id of the delivery.
function useDeliveryAction(
  action: 'accept-delivery' | 'give-up-delivery' | 'delivered',
) {
  const queryClient = useQueryClient()
  const refresh = useRefreshPackages()

  // Moves the delivery to its new list at once. The two lists are loaded one after the
  // other, and in between the page would find it in neither.
  const showDelivery = (delivery: Delivery) => {
    const listKey = action === 'give-up-delivery' ? openKey : mineKey
    notifyManager.batch(() => {
      for (const key of [openKey, mineKey]) {
        queryClient.setQueryData<Delivery[]>(key, (list) => {
          const others = list?.filter(({ id }) => id !== delivery.id)
          return others && key === listKey ? [delivery, ...others] : others
        })
      }
    })
  }

  return useMutation<Delivery, Error, string>({
    mutationFn: async (id) =>
      (
        await api<{ delivery: Delivery }>(`/reservations/${id}/${action}`, {
          method: 'POST',
        })
      ).delivery,
    onSuccess: showDelivery,
    onSettled: refresh,
    networkMode: 'always',
  })
}
