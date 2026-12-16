import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

// The only place that reads process.env. Variables that are already set win over .env.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

const portMessage = 'must be a whole number between 1 and 65535'

const envSchema = z.object({
  NODE_ENV: z
    .enum(
      ['development', 'test', 'production'],
      'must be development, test or production',
    )
    .default('development'),
  PORT: z.coerce
    .number(portMessage)
    .int(portMessage)
    .min(1, portMessage)
    .max(65535, portMessage)
    .default(3000),
  MONGODB_URI: z
    .string('is missing')
    .min(1, 'is missing')
    .regex(
      /^(mongodb(\+srv)?:\/\/|$)/,
      'must start with mongodb:// or mongodb+srv://',
    ),
  JWT_SECRET: z
    .string('is missing')
    .min(32, 'must have at least 32 characters'),
  // Only the create-admin script needs these, and it checks them itself.
  ADMIN_NAME: z.string().optional(),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error('The server cannot start. Check these environment variables:')
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

export const config = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  mongodbUri: result.data.MONGODB_URI,
  jwtSecret: result.data.JWT_SECRET,
  admin: {
    name: result.data.ADMIN_NAME,
    email: result.data.ADMIN_EMAIL,
    password: result.data.ADMIN_PASSWORD,
  },
}
