import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as deliveryService from '../services/deliveryService.ts'

type IdParams = { id: string }

export async function listOpen(_req: Request, res: Response) {
  res.json({ deliveries: await deliveryService.listOpenDeliveries() })
}

export async function listMine(req: Request, res: Response) {
  const deliveries = await deliveryService.listDeliveriesOf(getCurrentUser(req))
  res.json({ deliveries })
}

export async function accept(req: Request<IdParams>, res: Response) {
  const delivery = await deliveryService.acceptDelivery(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ delivery })
}

// Answers with the request as every volunteer sees it again.
export async function giveUp(req: Request<IdParams>, res: Response) {
  const delivery = await deliveryService.giveUpDelivery(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ delivery })
}

export async function setDelivered(req: Request<IdParams>, res: Response) {
  const delivery = await deliveryService.setDelivered(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ delivery })
}
