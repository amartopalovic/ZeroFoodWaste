import mongoose from 'mongoose'
import { config } from './config.ts'

const CONNECTION_TIMEOUT_MS = 8000

export async function connectDatabase() {
  await mongoose.connect(config.mongodbUri, {
    serverSelectionTimeoutMS: CONNECTION_TIMEOUT_MS,
  })
  return mongoose.connection.name
}

export async function disconnectDatabase() {
  await mongoose.disconnect()
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected
}

export function explainConnectionError(error: unknown) {
  // Only the name and code are used: the message can contain parts of MONGODB_URI.
  const { name, code } = error as { name?: string; code?: string | number }
  const reason = [name, code].filter(Boolean).join(' ')
  return [
    `no database connection (${reason}).`,
    'The two usual causes:',
    '- MONGODB_URI in server/.env is wrong',
    '- your IP address is not allowed in Atlas (Network Access)',
  ].join('\n')
}
