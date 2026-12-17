// First, so that the environment is loaded and checked before anything else runs.
import { config } from './config/config.ts'
import app from './app.ts'
import {
  connectDatabase,
  disconnectDatabase,
  explainConnectionError,
} from './config/database.ts'
import { startTimer } from './services/timedActionService.ts'

try {
  const databaseName = await connectDatabase()
  console.log(`Connected to the database "${databaseName}"`)
} catch (error) {
  console.error(`The server cannot start: ${explainConnectionError(error)}`)
  process.exit(1)
}

const server = app.listen(config.port, (error) => {
  // Express passes startup errors here, for example when the port is in use.
  if (error) throw error
  console.log(`Server running on http://localhost:${config.port}`)
})

const stopTimer = startTimer()

function shutDown() {
  // Requests and timed actions that are still running finish first, then the database
  // connection closes.
  const timerStopped = stopTimer()
  server.close(async () => {
    await timerStopped
    await disconnectDatabase()
    console.log('Database connection closed, server stopped')
    process.exit(0)
  })
}

process.once('SIGINT', shutDown)
process.once('SIGTERM', shutDown)
