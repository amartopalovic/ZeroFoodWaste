import { useQuery } from '@tanstack/react-query'
import type {
  PackageCategory,
  PackageStatus,
  Pin,
  PriceType,
} from '@zfw/shared'
import { api, ApiError } from '../utils/api.ts'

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

// Loads again every 15 seconds, and when the window is opened again (TanStack Query does that
// by itself).
const autoRefresh = {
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
