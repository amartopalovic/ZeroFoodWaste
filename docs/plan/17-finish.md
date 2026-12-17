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

## Build order inside step 12
| Prompt | Builds |
|---|---|
| 12.1 | Client: the not-found page and the message when logging out fails |
| 12.2 | Client: each page's code loads when it is opened; pins at the same place |
| 12.3 | Server: the demo data script and the command that removes it, with tests |
| 12.4 | A check of every page: loading, empty and error states, phone layout |
| 12.5 | The README |
