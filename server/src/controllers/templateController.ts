import type { MealTemplate } from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as templateService from '../services/templateService.ts'
import { toTemplateAnswer } from '../utils/toTemplateAnswer.ts'

type IdParams = { id: string }

export async function list(req: Request, res: Response) {
  const templates = await templateService.listTemplates(getCurrentUser(req))
  res.json({ templates: templates.map(toTemplateAnswer) })
}

export async function save(
  req: Request<ParamsDictionary, unknown, MealTemplate>,
  res: Response,
) {
  await templateService.saveTemplate(getCurrentUser(req), req.body)
  res.sendStatus(204)
}

export async function remove(req: Request<IdParams>, res: Response) {
  await templateService.deleteTemplate(getCurrentUser(req), req.params.id)
  res.sendStatus(204)
}
