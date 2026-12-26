import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as notificationService from '../services/notificationService.ts'
import { toNotificationAnswer } from '../utils/toNotificationAnswer.ts'

type IdParams = { id: string }

export async function list(req: Request, res: Response) {
  const { notifications, unreadCount } =
    await notificationService.listNotificationsOf(getCurrentUser(req))
  res.json({
    notifications: notifications.map(toNotificationAnswer),
    unreadCount,
  })
}

export async function markAsRead(req: Request<IdParams>, res: Response) {
  const notification = await notificationService.markAsRead(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ notification: toNotificationAnswer(notification) })
}

export async function markAllAsRead(req: Request, res: Response) {
  await notificationService.markAllAsRead(getCurrentUser(req))
  res.status(204).end()
}

export async function remove(req: Request<IdParams>, res: Response) {
  await notificationService.deleteNotification(
    getCurrentUser(req),
    req.params.id,
  )
  res.status(204).end()
}

export async function removeAll(req: Request, res: Response) {
  await notificationService.deleteNotificationsOf(getCurrentUser(req))
  res.status(204).end()
}
