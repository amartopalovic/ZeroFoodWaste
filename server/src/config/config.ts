import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

// The only place that reads process.env. Variables that are already set win over .env.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url))
if (existsSync(envFile)) process.loadEnvFile(envFile)

const portMessage = 'must be a whole number between 1 and 65535'

// The settings of the mail server belong together: all of them or none.
const MAIL_VARIABLES = [
  'SMTP_HOST',
  'SMTP_PORT',
  'SMTP_USER',
  'SMTP_PASSWORD',
  'MAIL_FROM',
] as const

// An empty line in .env counts as not set.
const optional = <Schema extends z.ZodType>(schema: Schema) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional())

const portSchema = z.coerce
  .number(portMessage)
  .int(portMessage)
  .min(1, portMessage)
  .max(65535, portMessage)

const variables = z.object({
  NODE_ENV: z
    .enum(
      ['development', 'test', 'production'],
      'must be development, test or production',
    )
    .default('development'),
  PORT: portSchema.default(3000),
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
  SMTP_HOST: optional(z.string()),
  SMTP_PORT: optional(portSchema),
  SMTP_USER: optional(z.string()),
  SMTP_PASSWORD: optional(z.string()),
  MAIL_FROM: optional(z.email('must be an email address')),
  // The links in emails start with it.
  WEBSITE_URL: optional(
    z.url({
      protocol: /^https?$/,
      error: 'must be an address that starts with http:// or https://',
    }),
  ),
  // The client's key for the Google map, which its build puts in the website. The server only
  // needs to know whether it is set.
  VITE_GOOGLE_MAPS_API_KEY: optional(z.string()),
  // Only the create-admin script needs these, and it checks them itself.
  ADMIN_NAME: z.string().optional(),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
})

const envSchema = variables.check(({ value, issues }) => {
  const missing = MAIL_VARIABLES.filter((name) => value[name] === undefined)
  if (missing.length === MAIL_VARIABLES.length) return
  for (const name of missing) {
    issues.push({
      code: 'custom',
      input: value,
      path: [name],
      message: 'is missing. Set all five mail settings or none of them',
    })
  }
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  console.error('The server cannot start. Check these environment variables:')
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`)
  }
  process.exit(1)
}

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } =
  result.data

export const config = {
  nodeEnv: result.data.NODE_ENV,
  port: result.data.PORT,
  mongodbUri: result.data.MONGODB_URI,
  jwtSecret: result.data.JWT_SECRET,
  // Without a slash at the end, so that a path can follow
  websiteUrl: (result.data.WEBSITE_URL ?? 'http://localhost:5173').replace(
    /\/+$/,
    '',
  ),
  // Whether the website may load Google Maps
  googleMaps: result.data.VITE_GOOGLE_MAPS_API_KEY !== undefined,
  // Undefined when the mail settings are not set
  mail:
    SMTP_HOST && SMTP_PORT && SMTP_USER && SMTP_PASSWORD && MAIL_FROM
      ? {
          host: SMTP_HOST,
          port: SMTP_PORT,
          user: SMTP_USER,
          password: SMTP_PASSWORD,
          from: MAIL_FROM,
        }
      : undefined,
  admin: {
    name: result.data.ADMIN_NAME,
    email: result.data.ADMIN_EMAIL,
    password: result.data.ADMIN_PASSWORD,
  },
}
