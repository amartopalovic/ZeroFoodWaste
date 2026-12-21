import type { Contribution } from '@zfw/shared'
import type { Request, Response } from 'express'
import type { ParamsDictionary } from 'express-serve-static-core'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import * as donationService from '../services/donationService.ts'

type IdParams = { id: string }

export async function list(req: Request, res: Response) {
  res.json(await donationService.summary(getCurrentUser(req)))
}

export async function pay(
  req: Request<ParamsDictionary, unknown, Contribution>,
  res: Response,
) {
  const receipt = await donationService.contribute(
    getCurrentUser(req),
    req.body,
  )
  res.status(201).json({ receipt })
}

export async function claim(req: Request<IdParams>, res: Response) {
  await donationService.claim(getCurrentUser(req), req.params.id)
  res.sendStatus(204)
}
