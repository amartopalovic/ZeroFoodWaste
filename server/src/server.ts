// First, so that the environment is loaded and checked before anything else runs.
import { config } from './config/config.ts'
import app from './app.ts'

app.listen(config.port, (error) => {
  // Express passes startup errors here, for example when the port is in use.
  if (error) throw error
  console.log(`Server running on http://localhost:${config.port}`)
})
