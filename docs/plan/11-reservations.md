# 11 — Reservations

Status: decisions approved by Amar on 2026-12-17 (decision 5 confirmed by building it
as written). The "Details" sections hold implementation details that follow from the
decisions and may be adjusted during the build.

## Approved decisions
1. **Pickup code**: 4 digits, such as 4827.
2. **What the donator sees about who reserved**: only the recipient's name. Never the
   phone number or email.
3. **When a recipient cancels**: the package becomes available to others again.
4. **Order of the donator's steps**: flexible. The donator may skip "Preparing" and go
   straight to "Ready", and may confirm the pickup code as soon as the package is
   reserved.
5. **"One package per business per day"**: this limits a
   recipient, not a donator. It is counted by calendar day, and a cancelled reservation
   does not count. A donator can post as many packages a day as they like.

Already decided elsewhere: one active reservation per recipient at a time, and the
recipient can cancel until the package is Ready for pickup (03); a recipient may take one
package per donator per day (05); the donator sets Preparing and Ready, and confirming
the pickup code sets Picked up, which is final when the recipient collected it (05); a
donator can cancel a package even after it is reserved (05); deleting an account cancels
the user's open reservations (09). Delivery by a volunteer, and the choice between
collecting and delivery, is step 7: in step 6 every reservation is collected in person.

## Rules
- **Reserving**: recipients only, for a package that is announced and whose deadline has
  not passed. The package becomes Reserved and gets a pickup code. If two recipients
  reserve the same package at the same moment, only one succeeds.
- **Refusals**, each with its own message:
  | Case | Message |
  |---|---|
  | The recipient already has an active reservation | "You already have an active reservation. Collect or cancel it first." |
  | The recipient already took a package from this business today | "You can take one package per business per day." |
  | The package was reserved, cancelled or expired meanwhile | "This package is no longer available." |
- **Active reservation** means reserved, preparing or ready: not yet picked up, not
  cancelled.
- **Recipient cancels**: allowed while the package is Reserved or Preparing, not once it
  is Ready for pickup. The package becomes Announced again if its deadline has not passed.
- **Donator's steps**: Reserved to Preparing, Reserved to Ready, Preparing to Ready.
- **Confirming the pickup code**: by the package's owner, while the package is Reserved,
  Preparing or Ready. The right code sets Picked up. A wrong code is reported under the
  field with "This is not the right code."
- **Donator cancels a reserved package**: the reservation is cancelled with it.
- **Deleting accounts**: a recipient's active reservations are cancelled and those
  packages become available again; a donator's packages are cancelled together with
  their reservations.
- **A day** is a calendar day in Sarajevo's time zone.
- **A reservation that ends after the package's deadline** (cancelled by the recipient,
  or the recipient's account deleted) leaves the package Expired, not available.
- **The admin** can cancel a reserved package, but cannot set Preparing or Ready or
  confirm a pickup. Those belong to the business.
- **Wrong pickup codes** are not limited in number.

## Who sees what
| | Sees |
|---|---|
| The recipient who reserved | the pickup code, the status bar, "Cancel reservation" while allowed, and the business's phone number if it has one |
| The donator who owns the package | the recipient's name and the status. Never the pickup code: the recipient tells it at the counter |
| The admin | the recipient's name and the status |
| Everyone else | the package's details and "This package is no longer available." |

## Details
- **API** (see 05): `POST /api/packages/:id/reservation`,
  `GET /api/reservations/mine`, `POST /api/reservations/:id/cancel`,
  `POST /api/reservations/:id/confirm-pickup`, `PATCH /api/packages/:id/status`.
- A reservation records the package, the recipient, the pickup code, and the time of
  each status change.
- The answer for a package includes the viewer's own reservation when they are the
  recipient, and the recipient's name when they are the owner or the admin.

## Reserving, for the recipient (step 6.2), approved 2026-12-17
1. **Where to reserve**: only on the package's own page, with the button
   "Reserve this package". One click reserves; there is no confirmation question.
2. **Reminder on the main page**: a recipient with an active reservation sees a strip at
   the top of the main page with the package's title and a link to it.
3. **After reserving**, the package's page shows the heading "Your pickup code" above
   the four digits shown large, then "Show this code at the counter." and, for a priced
   package, "Pay 2.50 KM in cash when you collect it." (with the package's own price).
4. **Cancelling**: the button "Cancel reservation" asks "Cancel your reservation?" with
   "Yes, cancel" and "Keep it". Once the package is Ready for pickup the button is
   replaced by "It's ready, so it can no longer be cancelled."

### Details
- A refusal from the server is shown next to the Reserve button, with the server's
  message.
- **Business phone**: when the business has one, "Call the business:" followed by the
  number as a phone link.
- **After pickup**: "You collected this package." The code is no longer shown.
- **Strip on the main page**: "You have a reserved package: <title>, <business>." with
  the link "Show pickup code".
- **Other users** (not the recipient, the owner or the admin) who open a package that is
  reserved or further along see its details and "This package is no longer available."
  instead of the status bar.
- Donators, volunteers and the admin have no Reserve button.

## The recipient's dashboard (step 6.3), approved 2026-12-17
1. **Layout**: a section "Your reservations" with the same two tabs as the donator's
   dashboard, Active and Finished.
2. **Pickup code**: shown right in the row of the active reservation, next to its status.
3. **Summary**: a line at the top of the dashboard, "Packages collected: 5" (with the
   recipient's own number).
4. **Wording for finished reservations**: "Collected", "Cancelled by you", "Cancelled by
   the business" and "Cancelled by the admin".

### Details
- **Active** means reserved, preparing or ready. **Finished** means picked up or
  cancelled. The row goes by the reservation's own status, not the package's: after the
  recipient cancels, the package is announced again for others.
- **A row** shows the package's title, the status, then the business's name, the price
  and, for an active reservation, the pickup deadline, or for a finished one the day it
  was reserved. Each row has a "View" link to the package's page.
- **Cancelling** stays on the package's page. The dashboard row has no cancel button.
- **Empty texts**: Active, "You have no active reservation." with the link
  "Find a package" to the main page. Finished, "Nothing here yet."
- **"Packages collected"** counts the recipient's reservations that were picked up. It
  is shown with 0 as well.
- Volunteers and the admin still see "Your dashboard is coming soon."

## The donator's side (step 6.4), approved 2026-12-17
1. **Where the donator handles a reserved package**: in its row on the dashboard. The
   package's page only shows "Reserved by" and the status.
2. **Step buttons**: a reserved package shows "Start preparing" and "Mark as ready"; a
   package in preparation shows only "Mark as ready".
3. **Entering the pickup code**: a "Confirm pickup" button opens a 4-digit field in the
   row, the way Edit opens its form.
4. **Recipient's name**: "Reserved by Amar T." in the row, written exactly as the
   recipient entered it.
5. **Cancelling a reserved package**: the question names the person, "Cancel this
   package? Amar T. has reserved it."

### Details
- **Buttons in a row**, in this order: the step buttons, "Confirm pickup", then "View"
  and "Cancel" as before. "Confirm pickup" is there while the package is reserved, in
  preparation or ready. A step button works with one click, without a question.
- **The pickup form**: a field labelled "Pickup code" with the buttons "Confirm" and
  "Close". A wrong code is reported under the field with the server's message. After
  the right code the package is in Finished as "Picked up".
- **The name** stays in the row as "Reserved by ..." after the pickup. A row has no name
  when the recipient has deleted their account.
- **The package's page**, for the owner and the admin: the line "Reserved by ..." in the
  Status part. It has no buttons for the steps or the code.
- The donator never gets the pickup code from the server; they type what the recipient
  tells them.

## Build order inside step 6
| Prompt | Builds |
|---|---|
| 6.1 | Server: reserving with the limits, cancelling, the pickup code, the status changes, with tests |
| 6.2 | Client: "Reserve" on the package's page, the pickup code and "Cancel reservation" |
| 6.3 | Client: the recipient's dashboard with their reservations and history |
| 6.4 | Client: the donator's side, with "Preparing", "Ready" and confirming the pickup code |
