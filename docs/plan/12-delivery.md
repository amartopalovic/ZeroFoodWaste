# 12 — Delivery

Status: decisions 1–9 approved by Amar on 2026-12-17. The three rules about a package
In delivery (cancelling, a second reservation, deleting an account) were confirmed by
building step 7.1 as written. The "Details" section holds implementation details that
follow from the decisions and may be adjusted during the build.

## Approved decisions
1. **Pickup code with delivery**: the volunteer sees the pickup code after accepting and
   shows it at the counter, which sets "In delivery". If no volunteer has accepted, the
   recipient can still come with the code, which sets "Picked up".
2. **What the volunteer sees about the recipient**: before accepting, only the delivery
   pin and the business. After accepting, also the recipient's name, the address text
   and the phone number.
3. **Giving up a delivery**: a volunteer can give it up until the package is collected,
   and the request is open again.
4. **Paying for a priced package**: the volunteer pays the price in cash at the counter
   and the recipient pays the volunteer back on delivery. Both are told so before they
   agree.
5. **After the 10-minute notice**: the request stays open, and a volunteer can still
   accept until someone collects the package.
6. **What the recipient sees about the volunteer**: after a volunteer accepts, the
   volunteer's name and phone number, so they can arrange the handover.
7. **What the donator sees about a delivery**: that the package will be collected by a
   volunteer, and the volunteer's name once one has accepted. Never a phone number.
8. **After a delivery ends**: the volunteer's history keeps only the package, the
   business and the date. The recipient's name, address and phone are no longer shown.
9. **New pickup code when a volunteer gives up**: the reservation gets a new code, so a
   volunteer who gave up cannot collect the package with the old one. The recipient's
   page shows the new code.

Already decided elsewhere: when reserving, the recipient picks "I'll collect it" or
"I need delivery", and is notified to collect it themselves if no volunteer accepts
within 10 minutes of the reservation (03); the volunteer and the delivery steps are
stored inside the reservation, and a volunteer sees the recipient's exact delivery pin
from the start (04); a volunteer has one active delivery at a time, and after the
volunteer collected the package it is In delivery until the volunteer sets Delivered,
which is final (05); the recipient's delivery pin is set in Settings and is needed
before asking for delivery (09). The 10-minute notice itself is built in step 9, and
notifications in step 8.

## Rules
- **Asking for delivery**: when reserving. It needs the recipient's delivery pin from
  Settings. The pin and the address text are copied onto the reservation at that
  moment, so a later change in Settings does not move a delivery that is under way.
- **An open request** is a delivery reservation that no volunteer has accepted, while
  the package is Reserved, Preparing or Ready.
- **Accepting**: volunteers only, one active delivery at a time. If two volunteers
  accept the same request at the same moment, only one succeeds.
- **An active delivery** is one the volunteer accepted that is not yet delivered or
  cancelled.
- **Giving up**: by the volunteer who accepted, while the package is Reserved, Preparing
  or Ready. The request is open again and the reservation gets a new pickup code.
- **Confirming the pickup code**: with a volunteer accepted, the right code sets
  In delivery. Without one, it sets Picked up, as before.
- **Delivered**: set by the volunteer who accepted, while the package is In delivery.
  It is final.
- **The recipient cancels**: as before, until the package is Ready for pickup, with or
  without a volunteer. A cancelled reservation frees its volunteer for another delivery.
- **The donator or the admin cancels a package** that waits for pickup: the reservation
  is cancelled, and the volunteer is free again.
- **A package that is In delivery cannot be cancelled** by the donator or the admin,
  because it has left the business.
- **In delivery counts as the recipient's active reservation**, so they can
  reserve the next package only after this one is delivered.
- **An account cannot be deleted while it has a package In delivery**, as
  its recipient or as its volunteer. A volunteer who deletes their account before
  collecting gives up their delivery.

## Who sees what
| | Sees |
|---|---|
| The recipient | the pickup code as before; that they asked for delivery; once a volunteer accepted, the volunteer's name and phone number. After the delivery ends, the name only |
| A volunteer, before accepting | the package, the business with its pickup pin, and the recipient's delivery pin. Nothing else about the recipient, and no pickup code |
| The volunteer who accepted | also the recipient's name, address text and phone number, and the business's phone number. The pickup code until the package is collected |
| The volunteer, after the delivery ended | the package, the business and the date |
| The donator who owns the package, and the admin | the recipient's name as before; that a volunteer will collect it; the volunteer's name once one accepted. Never a phone number, never the pickup code |

## Details
- **API** (see 05): `POST /api/packages/:id/reservation` takes the choice between
  collect and delivery, and means collect when nothing is sent.
  `GET /api/deliveries/open`, `GET /api/deliveries/mine`,
  `POST /api/reservations/:id/accept-delivery`,
  `POST /api/reservations/:id/give-up-delivery`,
  `POST /api/reservations/:id/delivered`.
- **Refusals**, each with its own message:
  | Case | Message |
  |---|---|
  | Asking for delivery without a delivery pin | "Set your delivery location in Settings before asking for delivery." |
  | The request was accepted, cancelled or collected meanwhile | "This delivery is no longer available." |
  | The volunteer already has an active delivery | "You already have an active delivery. Finish it or give it up first." |
  | Someone else's delivery | "This is not your delivery." |
  | Giving up after collecting | "You already collected this package, so you can no longer give it up." |
  | Setting Delivered when it is not In delivery | "This package is not in delivery." |
  | Deleting an account with a package In delivery | "You have a package in delivery. Delete your account after it is delivered." |
- A delivery that the volunteer gave up does not appear in their history.
- A delivery whose reservation was cancelled stays in the volunteer's history as
  cancelled.
- A recipient without a phone number can still ask for delivery. The volunteer then
  gets only the name.
- An open request stays open after the pickup deadline. What happens to packages
  after their deadline is decided in step 9.
- Payment has no part on the server. The pages tell the volunteer and the recipient
  about it (decision 4).

## The recipient's side (step 7.2), approved 2026-12-17
1. **Choosing when reserving**: two buttons on the package's page, "I'll collect it" and
   "I need delivery". Each reserves with one click.
2. **Without a delivery location**: instead of the delivery button, the text "Set your
   delivery location in Settings to ask for delivery." with the link "Open Settings".
3. **Texts on the package's page for a delivery**:
   | When | Text |
   |---|---|
   | Next to the delivery button, for a priced package | "A volunteer pays 2.50 KM at the counter. You pay them back on delivery." (with the package's own price) |
   | Waiting for a volunteer | "Waiting for a volunteer. If nobody accepts, you can collect it yourself with this code." |
   | A volunteer accepted | "Amar T. will deliver it." with "Call the volunteer:" and the phone number |
   | In delivery | "Amar T. is on the way with your package." |
   | Delivered | "Your package was delivered." |
4. **Status bar for a delivery**: six steps, ending "Ready for pickup", "In delivery",
   "Delivered".
5. **"Packages collected" on the dashboard**: counts delivered packages too, with the
   same wording.

### Details
- Above the two buttons stands "Reserve this package:". "I'll collect it" is the main
  button.
- **The pickup code** is shown to the recipient while no volunteer has accepted, because
  only then can they use it. Once a volunteer accepted, the box shows who delivers it
  instead. If the volunteer gives up, the new code appears.
- **Payment line after reserving**: a delivery of a priced package keeps the sentence
  about the volunteer paying at the counter, until it is delivered.
- **The six steps** are shown to everyone who can follow the package and knows that it
  is a delivery (the recipient, the owner, the admin). A delivery that the recipient
  collected in person ends "Picked up" on the usual five steps.
- **Cancelling** follows the same rule as before, with or without a volunteer.
- **Strip on the main page**: stays until the package is delivered. Its link reads
  "View package" when no pickup code is shown.
- **Dashboard**: a package In delivery is under Active with the status "In delivery";
  a delivered one is under Finished as "Delivered". The row shows the pickup code only
  when the package's page does.

## The volunteer's side (steps 7.3 and 7.4), approved 2026-12-17
1. **Where volunteers find open requests**: a section "Delivery requests" on the main
   page above "Available packages", as cards, plus a pin on the main map at each place
   a package must be delivered to, in a different style from the business pins.
2. **Where the volunteer accepts and follows a delivery**: on the package's page, which
   for a volunteer gains a "Deliver to" pin on the map, the "Accept delivery" button
   and, after accepting, the code and the recipient's details.
3. **Volunteer's dashboard**: "Your deliveries" with the Active and Finished tabs, the
   active row showing the status and the pickup code, and a line "Packages delivered: 5"
   at the top.
4. **Texts on the package's page**:
   | When | Text |
   |---|---|
   | Before accepting, for a priced package | "You pay 2.50 KM at the counter. The recipient pays you back on delivery." (with the package's own price) |
   | Button | "Accept delivery" |
   | After accepting | "Your pickup code", the code, "Show this code at the counter.", then "Deliver to: Amar T., Titova 12", "Call the recipient:" and "Call the business:" |
   | Giving up | "Give up delivery" asks "Give up this delivery?" with "Yes, give up" and "Keep it" |
   | In delivery | "Bring the package to Amar T." and the button "Mark as delivered", which asks "Did you hand over the package?" with "Yes, delivered" and "Not yet" |
   | Delivered | "You delivered this package." |
5. **Distance on a request**: left out for now.

### Details
- **Section on the main page**, for volunteers only: a card shows the package's title,
  its status, the business with its address, the pickup deadline, the price and a "View"
  button to the package's page. Empty text: "No delivery requests right now." Loading:
  "Loading delivery requests…". The filters belong to "Available packages" and do not
  touch the requests.
- **Pins for requests** stand at the delivery place. A click opens a small box with the
  package's title as a link, the business and the pickup deadline.
- **Strip on the main page**: a volunteer with an active delivery sees "You have an
  active delivery: <title>, <business>." with the link "View delivery".
- **The package's page** shows the delivery part to a volunteer when the package is an
  open request or their own delivery. Otherwise it stays "This package is no longer
  available."
- **The map on the package's page** then shows both places, labelled "Pickup" and
  "Deliver to", under the heading "Pickup and delivery places". After the delivery has
  ended it shows the pickup place only.
- **A volunteer who already has an active delivery** sees, instead of "Accept delivery",
  "You already have an active delivery." with the link "View your delivery".
- The payment sentence stays in the box after accepting, until the package is delivered.
- The address and the phone numbers are shown when they exist.
- **A delivery that was cancelled** while the volunteer had it: when the package itself
  was cancelled, the page shows "This package was cancelled." When the recipient
  cancelled their reservation, it shows "This delivery was cancelled." (chosen by Amar
  during the build of step 7.3).
- **Look**: a request's pin is dark with a light house. On the package's page the label
  "Pickup" is above its pin and "Deliver to" below its pin, so both can be read when
  the places are close. "Yes, delivered" is a filled orange button; "Yes, give up" has
  the red border of "Yes, cancel".
- **Dashboard (step 7.4)**: a row shows the package's title, the status and, while the
  volunteer has it, the pickup code; then the business, the price and the pickup
  deadline, or for a finished delivery the day of the request. Each row has a "View"
  link to the package's page. Active means accepted and not yet delivered or cancelled.
  Finished rows are tagged "Delivered" or "Cancelled". Empty texts: Active, "You have
  no active delivery." with the link "Find a delivery request" to the main page;
  Finished, "Nothing here yet." "Packages delivered" counts delivered packages and is
  shown with 0 as well.

## The donator's side (step 7.5), approved 2026-12-17
1. **Wording in the row and on the package's page, after "Reserved by Amar T."**:
   | When | Text |
   |---|---|
   | No volunteer yet | "Delivery, no volunteer yet" |
   | A volunteer accepted | "Emir K. will collect it" |
   | In delivery | "Emir K. is delivering it" |
   | Delivered | "Delivered by Emir K." |
2. **In the pickup form**, when a volunteer has accepted: the line "Emir K. collects
   this package for Amar T." above the code field, so staff know that the person at
   the counter is the volunteer.

### Details
- A package In delivery stays under Active with the status "In delivery" and only the
  "View" button: no step buttons, no "Confirm pickup" and no "Cancel", because the
  server refuses to cancel it. A delivered package is under Finished as "Delivered".
- A delivery that the recipient collected in person, and every collect reservation,
  shows none of these texts.
- Without a volunteer the pickup form has no extra line: the recipient may still come
  with the code.
- When the volunteer's account no longer exists, the texts with a name are left out.
- On the package's page the text stands below "Reserved by ...", for the owner and the
  admin.

## Build order inside step 7
| Prompt | Builds |
|---|---|
| 7.1 | Server: the choice of delivery, open requests, accepting, giving up, In delivery and Delivered, with tests |
| 7.2 | Client: the recipient chooses collect or delivery, and sees the volunteer |
| 7.3 | Client: the volunteer finds requests on the main page, and accepts and follows a delivery on the package's page |
| 7.4 | Client: the volunteer's dashboard, with the active delivery and the history |
| 7.5 | Client: the donator's side of a delivery |
