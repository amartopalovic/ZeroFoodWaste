import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as service from '../services/donationService.ts'

export async function list(req: Request, res: Response) {
  res.json(await service.summary(getCurrentUser(req)))
}
export async function pay(req: Request, res: Response) {
  const receipt = await service.contribute(getCurrentUser(req), req.body)
  res.status(201).json({ id: receipt.id })
}
export async function claim(req: Request<{ id: string }>, res: Response) {
  await service.claim(getCurrentUser(req), req.params.id)
  res.sendStatus(204)
}
