import { test, expect } from 'vitest'
import {
  directions,
  distanceKm,
  nearby,
} from '../../client/src/utils/distance.ts'

const here = { latitude: 0, longitude: 0 }
const far = { pickupPin: { latitude: 1, longitude: 0 } }
const close = { pickupPin: { latitude: 0.005, longitude: 0 } }
test('distance uses kilometres across the equator and date line', () => {
  expect(distanceKm(here, here)).toBe(0)
  expect(distanceKm(here, far.pickupPin)).toBeCloseTo(111.195, 2)
  expect(
    distanceKm({ ...here, longitude: 179.99 }, { ...here, longitude: -179.99 }),
  ).toBeCloseTo(2.224, 2)
})
test('distance sorts without changing the original list and includes the boundary', () => {
  const items = [far, close]
  expect(nearby(items, here, 0)).toEqual([close, far])
  expect(nearby(items, here, 0.5)).toEqual([])
  expect(nearby(items, here, distanceKm(here, close.pickupPin))).toEqual([
    close,
  ])
  expect(nearby(items, undefined, 1)).toEqual([far, close])
  expect(directions(close.pickupPin)).toBe(
    'https://www.google.com/maps/dir/?api=1&destination=0.005%2C0',
  )
})
