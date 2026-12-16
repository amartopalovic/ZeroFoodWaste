import type { PackageEditData, PackagePostData } from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as packageService from '../services/packageService.ts'
import { toPackageAnswer } from '../utils/toPackageAnswer.ts'

type IdParams = { id: string }

export async function post(
  req: Request<ParamsDictionary, unknown, PackagePostData>,
  res: Response,
) {
  const items = await packageService.postPackages(getCurrentUser(req), req.body)
  res.status(201).json({ packages: items.map(toPackageAnswer) })
}

export async function list(_req: Request, res: Response) {
  const items = await packageService.listAvailablePackages()
  res.json({ packages: items.map(toPackageAnswer) })
}

export async function listMine(req: Request, res: Response) {
  const items = await packageService.listPackagesOf(getCurrentUser(req))
  res.json({ packages: items.map(toPackageAnswer) })
}

export async function getOne(req: Request<IdParams>, res: Response) {
  const item = await packageService.getPackage(req.params.id)
  res.json({ package: toPackageAnswer(item) })
}

export async function edit(
  req: Request<IdParams, unknown, PackageEditData>,
  res: Response,
) {
  const item = await packageService.editPackage(
    getCurrentUser(req),
    req.params.id,
    req.body,
  )
  res.json({ package: toPackageAnswer(item) })
}

export async function cancel(req: Request<IdParams>, res: Response) {
  const item = await packageService.cancelPackage(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ package: toPackageAnswer(item) })
}
