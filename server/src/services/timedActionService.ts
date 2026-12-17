import cron from 'node-cron'
import { sendNoVolunteerNotices } from './deliveryService.ts'
import { expirePackages } from './packageService.ts'

const EVERY_MINUTE = '* * * * *'

// Both go by the given time and not by the run, so the next run makes up for a missed one.
// Expiry comes first, so that nobody is told to collect a package that expires now.
const actions = [expirePackages, sendNoVolunteerNotices]

// Never throws. An action that fails is logged, does not stop the other one, and gets
// another chance in the next run.
export async function runTimedActions(now: Date) {
  for (const action of actions) {
    try {
      await action(now)
    } catch (error) {
      console.error('A timed action failed:', error)
    }
  }
}

// Only server.ts starts the timer, so it does not run in the tests. Answers with the function
// that stops it, which waits for a run that is under way.
export function startTimer() {
  let currentRun: Promise<void> | undefined
  const task = cron.schedule(
    EVERY_MINUTE,
    async () => {
      // A run that takes longer than a minute is not overtaken.
      if (currentRun) return
      currentRun = runTimedActions(new Date())
      await currentRun
      currentRun = undefined
    },
    // A missed run is made up for, so it is not worth a warning.
    { suppressMissedWarning: true },
  )

  return async () => {
    await task.destroy()
    await currentRun
  }
}
