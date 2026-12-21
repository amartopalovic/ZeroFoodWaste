import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as service from '../services/templateService.ts'
export async function list(req: Request, res: Response) {
  res.json(await service.listTemplates(getCurrentUser(req)))
}
export async function save(req: Request, res: Response) {
  await service.saveTemplate(getCurrentUser(req), req.body)
  res.sendStatus(204)
}
export async function remove(req: Request<{ id: string }>, res: Response) {
  await service.deleteTemplate(getCurrentUser(req), req.params.id)
  res.sendStatus(204)
}
