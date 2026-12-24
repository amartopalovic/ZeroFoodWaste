import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import developmentApp, { createApp } from '../src/app.ts'

// A small stand-in for client/dist, so that the tests do not need a build.
const PAGE = '<!doctype html><title>Zero Food Waste</title>'
let websiteFolder: string
let app: ReturnType<typeof createApp>

beforeAll(async () => {
  websiteFolder = await mkdtemp(join(tmpdir(), 'zfw-website-'))
  await writeFile(join(websiteFolder, 'index.html'), PAGE)
  await writeFile(join(websiteFolder, 'icon.svg'), '<svg></svg>')
  app = createApp({ production: true, websiteFolder })
})

afterAll(async () => {
  await rm(websiteFolder, { recursive: true })
})

describe('the website in production', () => {
  test.each(['/', '/packages', '/reset-password/some.token'])(
    'answers %s with index.html',
    async (path) => {
      const response = await request(app).get(path)

      expect(response.status).toBe(200)
      expect(response.headers['content-type']).toMatch('text/html')
      expect(response.headers['cache-control']).toBe('no-cache')
      expect(response.text).toBe(PAGE)
    },
  )

  test('answers the address of a file with that file', async () => {
    const response = await request(app).get('/icon.svg')

    expect(response.status).toBe(200)
    expect(response.headers['content-type']).toMatch('image/svg+xml')
  })

  test.each(['/api', '/api/does-not-exist'])(
    'answers the unknown %s with 404 and a JSON message',
    async (path) => {
      const response = await request(app).get(path)

      expect(response.status).toBe(404)
      expect(response.body).toEqual({ message: 'This address does not exist.' })
    },
  )

  test('is not served outside production', async () => {
    const response = await request(developmentApp).get('/packages')

    expect(response.status).toBe(404)
    expect(response.text).not.toBe(PAGE)
  })
})

describe('the security headers', () => {
  const getHeaders = async (googleMaps: boolean) => {
    const response = await request(
      createApp({ production: true, websiteFolder, googleMaps }),
    ).get('/packages')
    return response.headers
  }

  test('allow the OpenStreetMap tiles and send them the origin', async () => {
    const headers = await getHeaders(false)

    expect(headers['content-security-policy']).toContain(
      "img-src 'self' data: https://tile.openstreetmap.org",
    )
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
  })

  test('allow Google only when its map is used', async () => {
    const without = (await getHeaders(false))['content-security-policy']
    const withGoogle = (await getHeaders(true))['content-security-policy']

    expect(without).not.toMatch(/google|unsafe-eval/)
    expect(withGoogle).toMatch(/script-src [^;]*https:\/\/\*\.googleapis\.com/)
    expect(withGoogle).toContain('https://tile.openstreetmap.org')
  })
})

describe('the login attempt limit behind the proxies of Render', () => {
  // Render's chain: what the visitor sent, the visitor, Cloudflare, Render's balancer.
  const logIn = (faked: string, visitor: string) =>
    request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', `${faked}, ${visitor}, 172.71.0.1, 10.0.0.1`)
      .send({ email: 'nobody@example.com', password: 'Password1' })

  test('counts per visitor, whatever address the visitor fakes', async () => {
    for (let attempt = 1; attempt <= 10; attempt++) {
      const response = await logIn(`198.51.100.${attempt}`, '203.0.113.7')
      expect(response.status).toBe(401)
    }

    expect((await logIn('198.51.100.99', '203.0.113.7')).status).toBe(429)
    expect((await logIn('198.51.100.99', '203.0.113.8')).status).toBe(401)
  })
})
