// Run with "npm run remove-demo-data". Removes what "npm run demo-data" has created.
import { removeDemoData } from './services/demoDataService.ts'
import { runCommand } from './utils/runCommand.ts'

await runCommand(async () => {
  const { accounts, packages } = await removeDemoData()
  console.log(
    accounts === 0
      ? 'There is no demo data. Nothing was changed.'
      : `Removed: ${accounts} demo accounts with their notifications, and ${packages} demo packages with their reservations`,
  )
})
