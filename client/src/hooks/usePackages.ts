import { useQuery } from '@tanstack/react-query'
import type {
  PackageCategory,
  PackageStatus,
  Pin,
  PriceType,
} from '@zfw/shared'
import { api } from '../utils/api.ts'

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
}

const REFRESH_INTERVAL_MS = 15_000

// The packages that can be reserved now, soonest deadline first. They are loaded again every
// 15 seconds, and when the window is opened again (TanStack Query does that by itself).
export function useAvailablePackages() {
  return useQuery({
    queryKey: ['packages', 'available'],
    queryFn: async () =>
      (await api<{ packages: Package[] }>('/packages')).packages,
    // After a failed first load the page waits for "Try again" instead of switching between
    // the error and the loading text.
    refetchInterval: (query) =>
      query.state.status === 'error' && !query.state.data
        ? false
        : REFRESH_INTERVAL_MS,
    retry: 1,
    // Without a connection the request fails and shows an error, instead of waiting.
    networkMode: 'always',
  })
}
