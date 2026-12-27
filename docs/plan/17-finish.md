# 17 — The finish (step 12)

Status: decisions approved by the team on 2026-12-17. The "Details" sections hold
implementation details that follow from the decisions and may be adjusted during the
build.

## Approved decisions
1. **An unknown address** shows a page with the heading "Page not found", the line
   "This page does not exist." and a button "Go to the homepage". It replaces the
   "coming soon" page.
2. **The demo data script**: a team member runs it, on their own database, shortly
   before the demo, because packages expire two hours after their pickup deadline. It
   creates six businesses around Sarajevo with map pins, two recipients, one volunteer
   and about eight packages for today. All of them are marked as demo accounts with one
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
- **Commands**, run by a team member in the server folder like `npm run create-admin`:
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
  | volunteer1 | Demo Volunteer 1 | verified by `demo-data`, so the demo delivery works (27, step 18.2) |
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

## The check of every page (step 12.4) and its fixes, approved 2026-12-17
Claude Code checked every page for every role at 390, 768 and 1280 px against an
in-memory database, changing nothing. It found eleven problems. The team's decisions:
1. **All eleven are fixed.**
2. **When the login check fails**, the page shows the error's message, such as
   "Something went wrong. Try again in a moment.", with "Try again" in the page's
   place, and the user stays on the page they opened.
3. **While the login check runs**, the page's place shows "Loading…".
4. **The strip on the main page**: the page keeps its loading text until the strip's
   answer is in, so both appear together.

### The problems
| # | Problem | Fixed in |
|---|---|---|
| 1 | A failed login check led to a blank login page and endless requests | 12.5 |
| 2 | The login, signup and Settings forms showed nothing without a connection | 12.5 |
| 3 | Keyboard focus was lost after sending most forms | 12.6 |
| 4 | Keyboard focus was lost after "Try again" on every list | 12.6 |
| 5 | Pages were blank while the login check ran | 12.5 |
| 6 | The strip on the main page arrived late and pushed the page down | 12.5 |
| 7 | Focus moved to text that showed no focus ring | 12.6 |
| 8 | A very long user name was cut with "…" in the navbar and the phone menu | 12.6 |
| 9 | Phone menu: Escape did not close it, and Tab left it for hidden map pins | 12.6 |
| 10 | The same error showed twice on a dashboard when the server was down | 12.5 |
| 11 | A map pin's box came late in the Tab order | 12.6 |

### Details of step 12.5
- **A failed login check** (the server is down or answers with an error): the pages for
  logged-in users and the login, signup and password pages show the error's message
  with "Try again" in the page's place. Nobody is sent to the login page because the
  check failed, and the check is not repeated by itself. The public pages show as
  usual. The navbar shows no links, as while the check runs.
- **While the check runs**, those same pages show "Loading…" in the page's place.
- **Without a connection**, Log in, Sign up and every Settings form fail at once with
  "The server cannot be reached. Check your connection and try again." Nothing is
  sent later by itself.
- **The strip**: for a recipient and a volunteer the main page keeps "Loading
  packages…" until the strip's answer is in. If that answer fails, the page shows
  without the strip.
- **One error, once**: when a row's action fails for the same reason as the reload of
  its list, the message shows at the list with "Try again" and not again in the row.

- **Found during the build**: a second loop. When the strip's answer failed, showing the
  page restarted the failed request about twice a second. The strips now stay on the
  page and are only hidden until the list shows.
- **"The same reason"** means word for word the list's message. The row then forgets
  its error, so it does not come back after "Try again".
- **One move is left on the main page**: when the strip and the list appear together,
  the "Packages" heading and the map move down once, by the strip's height. Nothing
  moves after that.
- **Browser tab during the check**: logged-in pages say "Zero Food Waste"; the login
  and password pages keep their own titles.
- **After a failed check** the footer hides its "Log in" link, like the navbar. An
  error 500 shows the server's own text, "Something went wrong on the server."

### Details of step 12.6
- **After sending a form** (Log in, Sign up, every Settings section, Announce, the
  donator's Edit, the admin's Edit user), the keyboard stays on the button that was
  pressed, on success and on failure.
- **After "Try again"**: when it fails again, the keyboard stays on "Try again". When
  it works, the keyboard goes to the start of what was loaded.
- **Focus ring**: wherever the site itself puts the keyboard on a text or an area, a
  focus ring shows for someone using the keyboard, and not after a mouse click.
- **A very long name**: in the phone menu it wraps in full. In the bar on a computer it
  stays on one line, cut with "…", because the bar has no room for more; the full
  name shows on hover and is read by screen readers.
- **Phone menu**: Escape closes it and puts the keyboard on "Menu". When the keyboard
  leaves the menu with Tab, the menu closes, so nothing hidden under it is reached.
- **A map pin's box**: opening it with the keyboard puts the keyboard on the first link
  in the box. Escape closes the box and puts the keyboard back on its pin.

- **"The start of what was loaded"**: for a list its first entry, or its message when it
  is empty; for a package its title; for the admin's statistics the Users table; for
  the login check and a page whose code had failed, the whole page area, with the
  ring drawn just inside its edges.
- **The pin's box, as built**: the "×" counts as the box's last link, so Tab goes from
  "×" to the next pin, and Enter on "×" also puts the keyboard back on the pin.
  Shift+Tab from the first link goes back to the pin. After the last pin's box, Tab
  goes on to the zoom buttons.
- **The phone menu** also closes when Shift+Tab leaves it towards "Menu". A mouse click
  outside an open menu still leaves it open, as before.
- **The blocked-account message** on the login page is never focused by the site, so it
  got no ring.

### Details of step 12.7
- **One leftover from 12.6**: the pickup code form in a donator's row keeps the keyboard
  on "Confirm" after a failed send, like the other forms.
- **The README**: what the project is and its four roles; the stack; the folders; what
  is needed to run it; setup step by step (install, `server/.env` from
  `server/.env.example` with every setting explained, the admin account); running it;
  the commands; the tests; the demo data with its logins and password and the advice to
  remove it; how the password reset emails work without a mail server; the known
  limits of decision 4 and what was not checked; a pointer to `docs/plan/`.
- It never holds a real value from `server/.env`, only the names and placeholders of
  `server/.env.example`.

### Not checked
Only Chrome was used: no Safari, Firefox, real phone or screen reader. The timed
actions and the hours around midnight were not waited for. The README lists these.

## Build order inside step 12
| Prompt | Builds |
|---|---|
| 12.1 | Client: the not-found page and the message when logging out fails |
| 12.2 | Client: each page's code loads when it is opened; pins at the same place |
| 12.3 | Server: the demo data script and the command that removes it, with tests |
| 12.4 | A check of every page: loading, empty and error states, phone layout |
| 12.5 | Client: the failed login check, the waits, the connection messages, the strip |
| 12.6 | Client: the keyboard fixes and the long user name |
| 12.7 | The README |
