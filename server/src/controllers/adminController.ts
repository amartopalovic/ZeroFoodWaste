import { userListQuerySchema } from '@zfw/shared'
import type { Request, Response } from 'express'
import * as adminUserService from '../services/adminUserService.ts'
import { toAdminUserAnswer } from '../utils/toAdminUserAnswer.ts'

export async function listUsers(req: Request, res: Response) {
  const { users, ...pages } = await adminUserService.listUsers(
    userListQuerySchema.parse(req.query),
  )
  res.json({ users: users.map(toAdminUserAnswer), ...pages })
}

export async function editUser(req: Request<{ id: string }>, res: Response) {
  const user = await adminUserService.editUser(req.params.id, req.body)
  res.json({ user: toAdminUserAnswer(user) })
}
