import express from 'express'
import request from 'supertest'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import app from '../src/app.ts'
import { errorHandler } from '../src/middleware/errorHandler.ts'
import { AppError } from '../src/utils/AppError.ts'

describe('the app', () => {
  test('answers an unknown /api address with 404 and a JSON message', async () => {
    const response = await request(app).get('/api/does-not-exist')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ message: 'This address does not exist.' })
  })

  test('answers a broken JSON body with 400 and a JSON message', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"name":')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'The request body is not valid JSON.',
    })
  })
})

describe('the central error handler', () => {
  // No real route throws these errors yet, so a small app with the real handler does.
  const failingApp = express()
  failingApp.get('/application-error', () => {
    throw new AppError(409, 'This package is already reserved.')
  })
  failingApp.get('/validation-error', () => {
    z.object({
      email: z.email('Enter a valid email address.'),
      pin: z.object({ lat: z.number('Choose a location.') }),
    }).parse({ email: 'not-an-email', pin: {} })
  })
  failingApp.get('/unexpected-error', async () => {
    throw new Error('secret internal detail')
  })
  failingApp.use(errorHandler)

  test('answers an application error with its status code and message', async () => {
    const response = await request(failingApp).get('/application-error')

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      message: 'This package is already reserved.',
    })
  })

  test('answers a Zod validation error with 400 and an errors list', async () => {
    const response = await request(failingApp).get('/validation-error')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({
      message: 'Some fields are not valid.',
      errors: [
        { field: 'email', message: 'Enter a valid email address.' },
        { field: 'pin.lat', message: 'Choose a location.' },
      ],
    })
  })

  test('answers an unexpected error with 500, logs it and hides the details', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})

    const response = await request(failingApp).get('/unexpected-error')
    const loggedError = log.mock.calls[0]?.[0]
    log.mockRestore()

    expect(response.status).toBe(500)
    expect(response.body).toEqual({
      message: 'Something went wrong on the server.',
    })
    expect(loggedError).toEqual(new Error('secret internal detail'))
  })
})
