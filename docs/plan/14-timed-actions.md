# 14 — Timed actions

Status: decisions approved by the team on 2026-12-17. The "Details" section holds
implementation details that follow from the decisions and may be adjusted during the
build.

## Approved decisions
1. **An unreserved package** becomes Expired two hours after its pickup deadline. Until
   then the donator can still give it a new deadline.
2. **A reserved package that nobody collects** also becomes Expired two hours after the
   deadline. The reservation ends, and the recipient can reserve again.
3. **Who is told about an expiry**:
   | Who | Text |
   |---|---|
   | The recipient | "Your reservation of Bread bag expired because it was not collected in time." |
   | The donator, for a reserved package | "Bread bag expired. It was not collected in time." |
   | The volunteer who had accepted | "The delivery of Bread bag was cancelled." (the existing text) |
   | Nobody, for an unreserved package | the donator's dashboard already shows it |
4. **The 10-minute notice**: "No volunteer has accepted the delivery of Bread bag yet.
   You can collect it yourself with your pickup code." It is sent once, under the switch
   "Updates on my delivery". The request stays open after it, so a volunteer can still
   accept and collect the package.

Already decided elsewhere: the server checks on a timer every minute with node-cron
(01); a recipient who asked for delivery is told to collect it themselves if no
volunteer accepts within 10 minutes of the reservation (03); the request stays open
until someone collects the package (12); deleting an account deletes the user's
notifications (13).

## Rules
- **Expiry** applies to a package that is Announced, Reserved, Preparing or Ready when
  two hours have passed since its pickup deadline. A package that is In delivery never
  expires.
- **Between the deadline and the expiry** nothing changes for a reserved package: it can
  still be prepared, collected with the code, accepted by a volunteer or cancelled. An
  unreserved package is already hidden from the main page and cannot be reserved, as
  before.
- **An expired reservation** is finished, like a cancelled one: it frees the recipient
  for a new reservation, frees its volunteer for another delivery, and no longer shows
  a pickup code, a phone number or the recipient's details to anyone. It does not count
  for "one package per business per day".
- **The 10-minute notice** goes to a recipient whose delivery reservation is at least
  10 minutes old, still waits for pickup and has no volunteer at that moment. Each
  reservation gets it at most once, also when a volunteer accepts and gives up later.
  With the switch off, nothing is written.

## Details
- The timer starts with the server and runs once a minute. It does not run in tests;
  the tests call the same actions with a time of their choice.
- A run that was missed, for example because the server was off, is made up by the next
  one, because both actions go by the time and not by the run.
- Two runs at the same moment, or a run at the same moment as a pickup or a
  cancellation, never both succeed on the same package.
- **Notifications**: the two expiry texts belong to "Updates on my reservation" (the
  recipient) and "Reservations of my packages" (the donator).
- **Where it shows**: an expired reservation is under Finished as "Expired" on the
  recipient's dashboard, and an expired delivery under Finished as "Expired" on the
  volunteer's. The package's page shows "The pickup deadline has passed.", as for every
  expired package.

## Build order inside step 9
| Prompt | Builds |
|---|---|
| 9.1 | Server: the timer, expiry, the 10-minute notice, and deleting a user's notifications with their account, with tests |
| 9.2 | Client: expired reservations and deliveries shown as finished |
