// Run with "npm run demo-data". Fills the database with accounts and packages for a demo.
import { createDemoData } from './services/demoDataService.ts'
import { DEMO_PASSWORD } from './utils/demoDetails.ts'
import { runCommand } from './utils/runCommand.ts'

await runCommand(async () => {
  const result = await createDemoData()
  console.log(
    [
      `Demo accounts: ${result.createdAccounts} created, ${result.keptAccounts} kept`,
      `Demo packages: ${result.packages} created, ${result.replacedPackages} old ones removed`,
      `Log in with the password ${DEMO_PASSWORD} and one of these emails:`,
      ...result.emails.map((email) => `- ${email}`),
    ].join('\n'),
  )
})
