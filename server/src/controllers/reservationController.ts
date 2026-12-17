import type {
  PackageStatusData,
  PickupCodeData,
  ReservationData,
} from '@zfw/shared'
import type { Request, Response } from 'express'
import { getCurrentUser } from '../middleware/requireAuth.ts'
import { answerPackage } from '../services/packageAnswerService.ts'
import * as reservationService from '../services/reservationService.ts'

type IdParams = { id: string }

// The recipient gets their reservation, with the package inside it.

export async function reserve(
  req: Request<IdParams, unknown, ReservationData>,
  res: Response,
) {
  const reservation = await reservationService.reservePackage(
    getCurrentUser(req),
    req.params.id,
    req.body,
  )
  res.status(201).json({ reservation })
}

export async function listMine(req: Request, res: Response) {
  const reservations = await reservationService.listReservationsOf(
    getCurrentUser(req),
  )
  res.json({ reservations })
}

export async function cancel(req: Request<IdParams>, res: Response) {
  const reservation = await reservationService.cancelReservation(
    getCurrentUser(req),
    req.params.id,
  )
  res.json({ reservation })
}

// The donator gets their package, with the recipient's name.

export async function setPackageStatus(
  req: Request<IdParams, unknown, PackageStatusData>,
  res: Response,
) {
  const donator = getCurrentUser(req)
  const item = await reservationService.setPackageStatus(
    donator,
    req.params.id,
    req.body,
  )
  res.json({ package: await answerPackage(donator, item) })
}

export async function confirmPickup(
  req: Request<IdParams, unknown, PickupCodeData>,
  res: Response,
) {
  const donator = getCurrentUser(req)
  const item = await reservationService.confirmPickup(
    donator,
    req.params.id,
    req.body,
  )
  res.json({ package: await answerPackage(donator, item) })
}
