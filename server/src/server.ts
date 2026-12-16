// First, so that the environment is loaded and checked before anything else runs.
import { config } from './config/config.ts'
import app from './app.ts'
import { connectDatabase, disconnectDatabase } from './config/database.ts'

try {
  const databaseName = await connectDatabase()
  console.log(`Connected to the database "${databaseName}"`)
} catch (error) {
  // Only the name and code are printed: the message can contain parts of MONGODB_URI.
  const { name, code } = error as { name?: string; code?: string | number }
  const reason = [name, code].filter(Boolean).join(' ')
  console.error(`The server cannot start: no database connection (${reason}).`)
  console.error('The two usual causes:')
  console.error('- MONGODB_URI in server/.env is wrong')
  console.error('- your IP address is not allowed in Atlas (Network Access)')
  process.exit(1)
}

const server = app.listen(config.port, (error) => {
  // Express passes startup errors here, for example when the port is in use.
  if (error) throw error
  console.log(`Server running on http://localhost:${config.port}`)
})

function shutDown() {
  // Requests that are still running finish first, then the database connection closes.
  server.close(async () => {
    await disconnectDatabase()
    console.log('Database connection closed, server stopped')
    process.exit(0)
  })
}

process.once('SIGINT', shutDown)
process.once('SIGTERM', shutDown)
