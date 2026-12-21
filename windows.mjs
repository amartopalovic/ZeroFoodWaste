import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { unlinkSync, mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
const req = createRequire(resolve('package.json'))
const { MongoBinary, MongoMemoryServer } = req('mongodb-memory-server')
const dbPath = resolve('LocalData')
mkdirSync(dbPath, { recursive: true })
// The MongoDB program: ../runtime/mongod when it is there, otherwise the one that
// mongodb-memory-server downloads, the same one the tests use.
const runtime = resolve(
  '../runtime/mongod' + (process.platform === 'win32' ? '.exe' : ''),
)
const mongod = existsSync(runtime) ? runtime : await MongoBinary.getPath()
console.log(
  'Using MongoDB ' +
    (mongod === runtime
      ? 'from the runtime folder: '
      : 'from mongodb-memory-server, as the tests do: ') +
    mongod,
)
const db = new MongoMemoryServer({
  binary: { systemBinary: mongod },
  instance: {
    dbPath,
    port: 27179,
    ip: '127.0.0.1',
    args: ['--wiredTigerCacheSizeGB', '1'],
  },
})
const load = (file) => import(pathToFileURL(resolve(file)))
let site,
  api,
  disconnect,
  stopTimer,
  closing = false
async function stop(code = 0) {
  if (closing) return
  closing = true
  await site?.close()
  if (api) await new Promise((done) => api.close(done))
  await stopTimer?.()
  await disconnect?.()
  await db.stop({ doCleanup: false })
  process.exit(code)
}
const signal = resolve(dbPath, 'stop.request')
if (existsSync(signal)) unlinkSync(signal)
try {
  console.log('Starting local database...')
  await db.start(true)
  process.env.MONGODB_URI = db.getUri('zerofoodwaste_updated')
  process.env.PORT = '3018'
  process.env.WEBSITE_URL = 'http://127.0.0.1:5188'
  process.env.NODE_ENV = 'development'
  const marker = resolve(dbPath, 'initialized')
  if (!existsSync(marker)) {
    for (const script of ['createAdmin', 'demoData'])
      execFileSync(
        process.execPath,
        ['--import', 'tsx', 'src/' + script + '.ts'],
        { cwd: 'server', stdio: 'inherit' },
      )
    writeFileSync(marker, 'ok')
  }
  await load('server/src/config/config.ts')
  const database = await load('server/src/config/database.ts')
  await database.connectDatabase()
  disconnect = database.disconnectDatabase
  const { default: app } = await load('server/src/app.ts')
  api = app.listen(3018, '127.0.0.1')
  await new Promise((ok, fail) => api.once('listening', ok).once('error', fail))
  stopTimer = (
    await load('server/src/services/timedActionService.ts')
  ).startTimer()
  const { createServer } = await load(req.resolve('vite'))
  site = await createServer({
    root: resolve('client'),
    server: {
      host: '127.0.0.1',
      port: 5188,
      strictPort: true,
      proxy: { '/api': 'http://127.0.0.1:3018' },
    },
  })
  await site.listen()
  const url = 'http://127.0.0.1:5188'
  if (
    (await (await fetch(url + '/api/health')).json()).database !== 'connected'
  )
    throw Error('Database check failed')
  console.log('Ready at ' + url + '   Press Enter here to stop.')

  setInterval(() => {
    if (existsSync(signal)) {
      unlinkSync(signal)
      void stop()
    }
  }, 500).unref()
  process.once('SIGINT', () => stop())
  if (process.stdin.isTTY) process.stdin.once('data', () => stop())
  if (!process.env.NO_BROWSER)
    process.platform === 'win32'
      ? execFileSync('cmd.exe', ['/c', 'start', url])
      : execFileSync('open', [url])
} catch (err) {
  console.error(err)
  await stop(1)
}
