import type { PackageEditData, PackagePostData } from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import {
  answerPackage,
  answerPackages,
} from '../services/packageAnswerService.ts'
import * as packageService from '../services/packageService.ts'
import { toPackageAnswer } from '../utils/toPackageAnswer.ts'

type IdParams = { id: string }

export async function post(
  req: Request<ParamsDictionary, unknown, PackagePostData>,
  res: Response,
) {
  // New packages have no reservations yet, and neither do those of the list below.
  const items = await packageService.postPackages(getCurrentUser(req), req.body)
  res.status(201).json({ packages: items.map(toPackageAnswer) })
}

export async function list(_req: Request, res: Response) {
  const items = await packageService.listAvailablePackages()
  res.json({ packages: items.map(toPackageAnswer) })
}

export async function listMine(req: Request, res: Response) {
  const donator = getCurrentUser(req)
  const items = await packageService.listPackagesOf(donator)
  res.json({ packages: await answerPackages(donator, items) })
}

export async function getOne(req: Request<IdParams>, res: Response) {
  const item = await packageService.getPackage(req.params.id)
  res.json({ package: await answerPackage(getCurrentUser(req), item) })
}

export async function edit(
  req: Request<IdParams, unknown, PackageEditData>,
  res: Response,
) {
  const user = getCurrentUser(req)
  const item = await packageService.editPackage(user, req.params.id, req.body)
  res.json({ package: await answerPackage(user, item) })
}

export async function cancel(req: Request<IdParams>, res: Response) {
  const user = getCurrentUser(req)
  const item = await packageService.cancelPackage(user, req.params.id)
  res.json({ package: await answerPackage(user, item) })
}
