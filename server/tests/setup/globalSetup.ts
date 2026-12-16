import { MongoMemoryServer } from 'mongodb-memory-server'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUri: string
  }
}

// Runs once: starts the in-memory database before all tests and stops it after them.
// The first run downloads the database program (see "config" in the root package.json).
export default async function globalSetup(project: TestProject) {
  const server = await MongoMemoryServer.create()
  const uri = server.getUri('zerofoodwaste-test')
  console.log(`In-memory test database: ${uri}`)
  project.provide('testDatabaseUri', uri)

  return async () => {
    await server.stop()
  }
}
