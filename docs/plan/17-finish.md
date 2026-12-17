# 17 — The finish (step 12)

Status: decisions approved by Amar on 2026-12-17. The "Details" sections hold
implementation details that follow from the decisions and may be adjusted during the
build.

## Approved decisions
1. **An unknown address** shows a page with the heading "Page not found", the line
   "This page does not exist." and a button "Go to the homepage". It replaces the
   "coming soon" page.
2. **The demo data script**: Amar runs it himself, on his own database, shortly before
   the demo, because packages expire two hours after their pickup deadline. It creates
   six businesses around Sarajevo with map pins, two recipients, one volunteer and
   about eight packages for today. All of them are marked as demo accounts with one
   shared password, and a second command removes them again.
3. **Leftovers that step 12 fixes**:
   - a message when logging out fails
   - the build's size warning, by loading each page's code only when it is opened
   - a delivery pin and a business pin at the same place covering each other
4. **Leftovers that stay**, listed in the README as known limits:
   - a map pin cannot be placed with the keyboard
   - there is no limit on wrong pickup codes
   - the admin's search does not find "š" when "s" is typed
   - a reset link is checked when the new password is sent, not when it is opened
   - other devices stay logged in for up to 7 days after a password change or reset
   - changing the password in Settings does not cancel an open reset link
5. **The README** is in English: what the project is, how to run it, the `.env`
   settings and the commands. No hosting, and nothing course-specific for now.

Already decided elsewhere: step 12 is the not-found page, the loading, empty and error
states, a phone layout check, the README with run instructions and the demo data
script (06).

## Details of step 12.1
- **Not-found page**: for every unknown address, logged in or not. The browser tab
  says "Page not found". The button leads to `/`. The "coming soon" page is deleted,
  because nothing uses it any more.
- **Logging out fails** when the server cannot be reached. A line "Logging out failed.
  Try again." then shows in a strip directly under the navbar, in the error colour,
  on every page and also on a phone, where the menu has closed. It goes away when
  "Log out" is pressed again, and also when the login ends in another way, so that it
  does not come back with the next login. An expired login or a blocked account still
  counts as logged out, as before. Without a connection the log-out fails at once
  instead of waiting. On a phone the keyboard goes to "Menu", because the panel has
  closed.

## Details of step 12.2
- **Each page's code loads when the page is first opened.** Only the homepage stays in
  the main file. While a page's code loads, its place shows "Loading…". If the code
  cannot be loaded, it shows "This page could not be loaded." with "Try again". After
  this the build gives no size warning.
- **Pins at the same place** are drawn side by side instead of on top of each other,
  so that each can be seen and opened: on the main map (business pins and the
  volunteer's delivery pins) and on the map of a package's page (the pickup pin and
  the "Deliver to" pin). "The same place" means so close that zooming in does not
  separate them. Pins that are apart stay exactly on their place.
- **Built as**: the main file went from 529 kB to 327 kB. The loader is the project's
  own instead of React's `lazy()`, so that "Try again" can download the code again.
  While a page loads or has failed, the browser tab says "Zero Food Waste".
- **Scroll position**: because a page's code can arrive after the browser has tried to
  restore the position, the position is also kept in the browser's history entry and
  put back after Back or a reload.
- **"The same place" in numbers**: pins that still cover each other at the closest zoom,
  less than about 8 m apart sideways or 10 m up and down. They stand from west to
  east and keep the same spacing at every zoom. More than about nine at one place
  would not fit on a phone without moving the map.

## The demo data (step 12.3), approved 2026-12-17
1. **Demo accounts are marked by their email**: every one ends in
   `@demo.zerofoodwaste.test`. There is no new field in the data model, and `.test`
   addresses can never receive mail.
2. **The shared password is fixed**, written in the script and in the README:
   `DemoPass2026`.
3. **Deadlines**: the demo packages' pickup deadlines fall between two and six hours
   after the moment the script is run.
4. **Things in progress**: besides the eight available packages, the script creates one
   package reserved for pickup, one waiting for a volunteer, one collected and one
   delivered, so that the dashboards and the statistics are not empty.

### Details
- **Commands**, run by Amar in the server folder like `npm run create-admin`:
  `npm run demo-data` and `npm run remove-demo-data`. They use the database of
  `server/.env`. Claude Code never runs them on that database.
- **Accounts** (the user's name, then what belongs to it):
  | Email (before `@demo.zerofoodwaste.test`) | Name | Details |
  |---|---|---|
  | business1 | Demo Donator 1 | Demo Pekara Baščaršija, "Baščaršija, Sarajevo" |
  | business2 | Demo Donator 2 | Demo Bistro Marijin Dvor, "Marijin Dvor, Sarajevo" |
  | business3 | Demo Donator 3 | Demo Market Grbavica, "Grbavica, Sarajevo" |
  | business4 | Demo Donator 4 | Demo Slastičarna Koševo, "Koševo, Sarajevo" |
  | business5 | Demo Donator 5 | Demo Restoran Ilidža, "Ilidža, Sarajevo" |
  | business6 | Demo Donator 6 | Demo Pekara Dobrinja, "Dobrinja, Sarajevo" |
  | recipient1 | Demo Recipient 1 | organization "Demo Udruženje Solidarnost" |
  | recipient2 | Demo Recipient 2 | citizen, delivery location "Čengić Vila, Sarajevo" |
  | recipient3 | Demo Recipient 3 | citizen, delivery location "Alipašino Polje, Sarajevo" |
  | volunteer1 | Demo Volunteer 1 | |
  Every business has a map pin in its neighbourhood. Phone numbers are invented and
  plainly not real.
- **Three recipients instead of two**: recipients 1 and 2 each start with an active
  reservation, and a recipient can have only one. Recipient 3 starts with nothing, so
  that reserving can be shown at the demo.
- **Available packages** (eight): at business 1 two identical "Bread and pastry bag"
  (bakery, free); business 2 "Lunch surprise" (meals, 3.00 KM); business 3 "Fruit and
  vegetable box" (groceries, 2.00 KM); business 4 "Cake box" (other, 2.50 KM);
  business 5 "Dinner for two" (meals, free); business 6 "Morning pastry bag" (bakery,
  1.00 KM) and "Burek box" (meals, free).
- **In progress**: "Soup and bread" at business 2, reserved by recipient 1 for pickup;
  "Sweet surprise" at business 4, reserved by recipient 2 with delivery, no volunteer
  yet. **Finished**: "Bread bag" at business 1, collected by recipient 1; "Grocery
  bag" at business 3, delivered to recipient 2 by the volunteer.
- **Made through the same rules as real use**, so the pickup codes, the statuses and
  the notifications are as they would be after real clicks.
- **Running it again** keeps the accounts and replaces the demo packages, their
  reservations and the demo accounts' notifications with fresh ones.
- **Removing** deletes the demo packages with their reservations, ends what demo
  accounts have open on other people's packages the way deleting an account does,
  then deletes the demo accounts and their notifications. Nothing else is touched.
- **What the commands print**: the name of the database, never its address or
  password, then what was created or removed, and the demo emails and password.
- **Filled in during the build**: "Bread bag" is bakery and free, "Grocery bag"
  groceries at 2.00 KM, "Soup and bread" meals at 2.00 KM, "Sweet surprise" other at
  1.50 KM. Closing times are between 20:00 and 23:00. Phone numbers look like
  +387 00 000 001. Deadlines are rounded up to five minutes.
- **Real users' notifications stay.** Every run of `demo-data` tells real volunteers
  about the two delivery requests, and those notices stay after removal.
- **Real people waiting for a demo package** are told that the business cancelled it,
  on removal and when `demo-data` is run again.
- **A delivery in progress stops both commands**: when a demo account is part of a real
  business's package that is In delivery, nothing is changed and the command names
  the package and the account. This follows the rule for deleting an account.
- **Running `demo-data` again** also unblocks demo accounts, turns their notification
  switches back on and ends what they have open on real packages.
- The fixed password means that anyone who has the repository can log in to the demo
  accounts on a database where the script was run. The README says to remove the demo
  data when it is not needed.

## Build order inside step 12
| Prompt | Builds |
|---|---|
| 12.1 | Client: the not-found page and the message when logging out fails |
| 12.2 | Client: each page's code loads when it is opened; pins at the same place |
| 12.3 | Server: the demo data script and the command that removes it, with tests |
| 12.4 | A check of every page: loading, empty and error states, phone layout |
| 12.5 | The README |
