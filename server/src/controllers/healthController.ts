import type { Request, Response } from 'express'
import { isDatabaseConnected } from '../config/database.ts'

export function getHealth(_req: Request, res: Response) {
  if (isDatabaseConnected()) {
    res.json({ status: 'ok', database: 'connected' })
  } else {
    res.status(503).json({ status: 'error', database: 'disconnected' })
  }
}
