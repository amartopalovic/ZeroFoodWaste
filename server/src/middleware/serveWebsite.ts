import { join, sep } from 'node:path'
import express, { Router } from 'express'

// The built React client. The browser asks for index.html again every time, so that it finds
// the files of a new version. Vite puts a hash in the names of the files in assets/, so those
// never change.
export function serveWebsite(folder: string) {
  const assets = join(folder, 'assets') + sep
  const website = Router()

  website.use(
    express.static(folder, {
      redirect: false,
      setHeaders: (res, path) => {
        res.setHeader(
          'Cache-Control',
          path.startsWith(assets)
            ? 'public, max-age=31536000, immutable'
            : 'no-cache',
        )
      },
    }),
  )

  // Every other address is a page of the client, which React Router shows.
  website.get('/{*path}', (_req, res) => {
    res.sendFile('index.html', {
      root: folder,
      headers: { 'Cache-Control': 'no-cache' },
      cacheControl: false,
    })
  })

  return website
}
