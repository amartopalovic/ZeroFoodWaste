// Run with "npm run create-admin". Creates the admin account from server/.env.
import { config } from './config/config.ts'
import {
  connectDatabase,
  disconnectDatabase,
  explainConnectionError,
} from './config/database.ts'
import { checkAdminDetails, createAdmin } from './services/adminService.ts'
import { AppError } from './utils/AppError.ts'

async function run() {
  const details = checkAdminDetails(config.admin)

  try {
    await connectDatabase()
  } catch (error) {
    throw new AppError(
      503,
      `The admin was not created: ${explainConnectionError(error)}`,
    )
  }

  const { user, created } = await createAdmin(details)
  console.log(
    created
      ? `Admin created: ${user.email}`
      : `Nothing was changed: ${user.email} already has an account with the role ${user.role}.`,
  )
}

try {
  await run()
} catch (error) {
  console.error(error instanceof AppError ? error.message : error)
  process.exitCode = 1
} finally {
  await disconnectDatabase()
}
