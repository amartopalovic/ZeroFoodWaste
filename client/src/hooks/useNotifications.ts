import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { NotificationType } from '@zfw/shared'
import { useMatch } from 'react-router'
import { api, ApiError } from '../utils/api.ts'
import { autoRefresh, REFRESH_INTERVAL_MS } from './usePackages.ts'

export type Notification = {
  id: string
  type: NotificationType
  message: string
  packageId: string
  read: boolean
  createdAt: string
}

type NotificationList = {
  // The newest ones, newest first
  notifications: Notification[]
  // Counts every unread one, also those that are not in the list
  unreadCount: number
}

// The server answers with at most this many.
export const LIST_LENGTH = 50

// The bell and the page read the same answer, so they always agree.
const listOptions = queryOptions({
  queryKey: ['notifications'],
  queryFn: () => api<NotificationList>('/notifications'),
  ...autoRefresh,
})

export function useNotifications() {
  return useQuery(listOptions)
}

// For the bell. It has no "Try again", so it keeps trying by itself, except on the page that
// does have one.
export function useUnreadCount() {
  const isOnPage = useMatch('/notifications') !== null
  const { data } = useQuery({
    ...listOptions,
    refetchInterval: isOnPage
      ? listOptions.refetchInterval
      : REFRESH_INTERVAL_MS,
  })
  return data?.unreadCount ?? 0
}

function useRefreshNotifications() {
  const queryClient = useQueryClient()

  return () => queryClient.invalidateQueries({ queryKey: listOptions.queryKey })
}

// Takes the id. The notification counts as read at once, because the click has already led
// away from the page. If the request fails, the list from the server shows it as unread again.
export function useMarkAsRead() {
  const queryClient = useQueryClient()
  const refresh = useRefreshNotifications()

  return useMutation<void, Error, string>({
    mutationFn: (id) => api(`/notifications/${id}/read`, { method: 'PATCH' }),
    onMutate: async (id) => {
      // An answer that was already on its way must not bring the old state back.
      await queryClient.cancelQueries({ queryKey: listOptions.queryKey })
      queryClient.setQueryData(listOptions.queryKey, (list) => {
        const isUnread = list?.notifications.some(
          (notification) => notification.id === id && !notification.read,
        )
        if (!list || !isUnread) return list
        return {
          notifications: list.notifications.map((notification) =>
            notification.id === id
              ? { ...notification, read: true }
              : notification,
          ),
          unreadCount: list.unreadCount - 1,
        }
      })
    },
    onSettled: refresh,
    networkMode: 'always',
  })
}

// Finished only when the list shows it.
export function useMarkAllAsRead() {
  const refresh = useRefreshNotifications()

  return useMutation<void, Error>({
    mutationFn: () => api('/notifications/read-all', { method: 'PATCH' }),
    onSettled: refresh,
    networkMode: 'always',
  })
}

// What a deletion has left shows at once in the list and on the bell. The list from the server
// then follows, with the older ones that were not in it before.
function useShowDeleted() {
  const queryClient = useQueryClient()
  const refresh = useRefreshNotifications()

  return async (getRest: (list: NotificationList) => NotificationList) => {
    // An answer that was already on its way must not bring the deleted ones back.
    await queryClient.cancelQueries({ queryKey: listOptions.queryKey })
    queryClient.setQueryData(
      listOptions.queryKey,
      (list) => list && getRest(list),
    )
    void refresh()
  }
}

// One that no longer exists on the server counts as deleted.
export function useDeleteNotification(id: string) {
  const showDeleted = useShowDeleted()

  return useMutation<void, Error>({
    mutationFn: async () => {
      try {
        await api(`/notifications/${id}`, { method: 'DELETE' })
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error
      }
    },
    onSuccess: () =>
      showDeleted(({ notifications, unreadCount }) => {
        const deleted = notifications.find(
          (notification) => notification.id === id,
        )
        return {
          notifications: notifications.filter(
            (notification) => notification !== deleted,
          ),
          unreadCount: deleted?.read === false ? unreadCount - 1 : unreadCount,
        }
      }),
    networkMode: 'always',
  })
}

// Also those that are not in the list
export function useDeleteAllNotifications() {
  const showDeleted = useShowDeleted()

  return useMutation<void, Error>({
    mutationFn: () => api('/notifications', { method: 'DELETE' }),
    onSuccess: () => showDeleted(() => ({ notifications: [], unreadCount: 0 })),
    networkMode: 'always',
  })
}
