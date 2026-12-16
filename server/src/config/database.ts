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
