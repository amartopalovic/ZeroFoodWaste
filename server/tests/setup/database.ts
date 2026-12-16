import mongoose from 'mongoose'
import { afterAll, afterEach, beforeAll, inject } from 'vitest'

// Runs before every test file. The address must be set before the configuration is loaded,
// because variables that are already set win over server/.env.
const testDatabaseUri = inject('testDatabaseUri')
process.env.MONGODB_URI ??= testDatabaseUri

const { config } = await import('../../src/config/config.ts')
const { connectDatabase, disconnectDatabase } =
  await import('../../src/config/database.ts')

// The guard: without it, a wrong setting could let the tests empty the real database.
if (
  config.mongodbUri !== testDatabaseUri ||
  !testDatabaseUri.startsWith('mongodb://127.0.0.1:')
) {
  throw new Error(
    'Tests stopped: MONGODB_URI does not point to the in-memory test database. ' +
      'Remove MONGODB_URI from your terminal and run the tests again.',
  )
}

beforeAll(async () => {
  await connectDatabase()
})

afterEach(async () => {
  const collections = (await mongoose.connection.db?.collections()) ?? []
  await Promise.all(collections.map((collection) => collection.deleteMany({})))
})

afterAll(async () => {
  await disconnectDatabase()
})
