import app from './app.ts'

const port = Number(process.env.PORT) || 3000

app.listen(port, (error) => {
  // Express passes startup errors here, for example when the port is in use.
  if (error) throw error
  console.log(`Server running on http://localhost:${port}`)
})
