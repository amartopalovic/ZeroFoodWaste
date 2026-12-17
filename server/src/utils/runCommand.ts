import mongoose from 'mongoose'
import {
  connectDatabase,
  disconnectDatabase,
  explainConnectionError,
} from '../config/database.ts'
import { AppError } from './AppError.ts'

// Runs a command of package.json that works on the database: connects, says which database
// it is, does the work and disconnects. A failure gives a message and a failing exit code.
export async function runCommand(work: () => Promise<void>) {
  try {
    console.log(`Database: ${await connect()}`)
    await work()
  } catch (error) {
    console.error(describe(error))
    process.exitCode = 1
  } finally {
    await disconnectDatabase()
  }
}

async function connect() {
  try {
    return await connectDatabase()
  } catch (error) {
    throw new AppError(
      503,
      `Nothing was changed: ${explainConnectionError(error)}`,
    )
  }
}

function describe(error: unknown) {
  if (error instanceof AppError) return error.message
  // Only the name: the message can contain the address of the database.
  if (
    error instanceof mongoose.Error ||
    error instanceof mongoose.mongo.MongoError
  ) {
    return `The command stopped halfway because of a database error (${error.name}). Run it again.`
  }
  return error
}
