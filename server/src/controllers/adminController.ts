import { packageListQuerySchema, userListQuerySchema } from '@zfw/shared'
import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as adminPackageService from '../services/adminPackageService.ts'
import * as adminUserService from '../services/adminUserService.ts'
import { answerPackages } from '../services/packageAnswerService.ts'
import { getStatistics } from '../services/statisticsService.ts'
import { toAdminUserAnswer } from '../utils/toAdminUserAnswer.ts'

type IdParams = { id: string }

export async function listUsers(req: Request, res: Response) {
  const { items, pages } = await adminUserService.listUsers(
    userListQuerySchema.parse(req.query),
  )
  res.json({ users: items.map(toAdminUserAnswer), ...pages })
}

export async function editUser(req: Request<IdParams>, res: Response) {
  const user = await adminUserService.editUser(req.params.id, req.body)
  res.json({ user: toAdminUserAnswer(user) })
}

export async function listPackages(req: Request, res: Response) {
  const { items, pages } = await adminPackageService.listPackages(
    packageListQuerySchema.parse(req.query),
  )
  const packages = await answerPackages(getCurrentUser(req), items)
  res.json({ packages, ...pages })
}

export async function removePackage(req: Request<IdParams>, res: Response) {
  await adminPackageService.removePackage(getCurrentUser(req), req.params.id)
  res.status(204).end()
}

export async function showStatistics(_req: Request, res: Response) {
  res.json(await getStatistics())
}
