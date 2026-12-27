# 16 — The admin's dashboard

Status: decisions approved by the team on 2026-12-17. The "Details" section holds
implementation details that follow from the decisions and may be adjusted during the
build.

Changed on 2026-12-21: a sponsored package cannot be edited (27), and the Users tab
shows each volunteer's verification (18).

## Approved decisions
1. **What blocking does**: a blocked user cannot log in, and blocking also cancels their
   open packages and reservations and gives up their deliveries, the way deleting an
   account does.
2. **Removing a package**: the package and its reservation are deleted for good. If the
   package is still open, it is cancelled first, so the people involved are notified.
   A package that is In delivery cannot be removed.
3. **What the admin can edit on a user**: the name, the phone, and the business or
   organization details, in a form like Settings. Never the email, the password or the
   role.
4. **Statistics**: users per role; packages posted, collected, delivered, expired and
   cancelled; each as a total and for the last 7 days.
5. **Layout**: three tabs at the top of the admin's dashboard: Statistics, Users and
   Packages.
6. **Users list**: a search box for name or email, a filter by role, and pages of 20
   with Previous and Next.
7. **Packages list**: a search box for title or business, a filter by status, and pages
   of 20, the same way.
8. **Questions before the actions that cannot be undone**:
   - Blocking: "Block Amar T.? Their open packages and reservations will be cancelled."
     with "Yes, block" and "Keep".
   - Removing: "Remove Bread bag for good? This cannot be undone." with "Yes, remove"
     and "Keep it".
9. **A new notification**: when blocking cancels a recipient's reservation, the donator
   is told "The reservation of Bread bag was cancelled by the admin. It is available
   again."
10. **Editing a package as the admin** (2026-12-17): "Edit" is on every package, in
    any status, and the form sends only the fields the admin changed. A pickup deadline
    that was not touched stays as it is. Since 2026-12-21 a sponsored package is
    the exception: nobody can edit it, and its row has no "Edit" (27).
11. **The status filter** is a row of buttons like the role filter: All and the nine
    statuses, wrapping onto more lines on a phone.
12. **The "Blocked" tag** is red, in the colour of the things that cannot be undone.

Already decided elsewhere: the admin's part is sections of the admin's dashboard (03);
the admin can block and unblock users, remove packages, and edit other people's
packages and profiles (05); the routes `GET /api/admin/users`,
`PATCH /api/admin/users/:id`, `GET /api/admin/packages`,
`DELETE /api/admin/packages/:id` and `GET /api/admin/stats` (05); the admin can already
edit and cancel any package through the package routes (10); a blocked user is refused
at login and at every request with "Your account is blocked. Contact the
administrator." (08); the admin account is created by a script and cannot delete itself
(03, 09).

## Rules
- **Blocking a donator** cancels their open packages. Their recipients are told "...
  was cancelled by the admin.", and a volunteer who had accepted is told that the
  delivery was cancelled.
- **Blocking a recipient** cancels their reservation that waits for pickup. The package
  is available again, the donator gets the new text of decision 9, and a volunteer who
  had accepted is told that the delivery was cancelled.
- **Blocking a volunteer** gives up their delivery that waits for pickup, as when they
  give it up themselves.
- **Who cannot be blocked**: the admin, and a user with a package In delivery, as its
  recipient or its volunteer, until it is delivered.
- **Unblocking** only lets the user log in again. Nothing that was cancelled comes back.
- **A blocked user** gets no notifications, and blocked volunteers are not told about
  new delivery requests.
- **Editing a user**: the name and the phone, for a donator also the business name, the
  closing time and the address text, for an organization also its name, with the rules
  of Settings. Not the map pins, not the notification switches, and not a recipient's
  delivery address, which the admin does not see either (chosen by the team during
  the build of step 11.1).
- **Removing a package**: an open package is cancelled first with the texts of a
  cancellation by the admin, then the package and its reservations are deleted. A
  package In delivery is refused.

## Details
- **Lists**: 20 per page, newest first. The users list is searched by name or email and
  filtered by role; the packages list is searched by title or business name and
  filtered by status. The answer carries the page, the number of pages and the total.
- **A user in the list** shows the name, the email, the role (and citizen or
  organization), whether they are blocked, and when they signed up.
- **Refusals**: blocking the admin, "The admin cannot be blocked."; a user with a
  package In delivery, "This user has a package in delivery. Block them after it is
  delivered."; removing a package In delivery, "This package is in delivery. Remove it
  after it is delivered."
- **Statistics**: "posted" goes by the time of posting, and the other four by the time
  the package was last changed, which for a finished package is when it reached that
  status. Users go by the time of signup. The last 7 days are the last 168 hours. A
  removed package is no longer counted.
- **Blocking** sets the block first, so the user cannot start anything new, and then
  cancels what is open. If that fails, the user is unblocked again and the admin sees
  the error. A request that edits and blocks at once changes nothing when the block is
  refused.
- **Search**: at most 200 characters, upper and lower case alike. Characters such as
  . * ( are searched for as they are.
- An empty list counts as one page.
- Editing a donator's business details does not change packages that are already
  posted, as in Settings.
- A package In delivery counts only as posted until it is delivered. Blocked users are
  counted like everyone else.
- If someone reserves a package at the moment it is removed, their reservation is
  dropped and they see "This package is no longer available."
- Notifications about a removed package stay in people's lists. Opening one shows
  "This package does not exist."

## The admin's pages (steps 11.3 and 11.4)
The layout, the lists and the two questions are decisions 5 to 8 above. The rest
follows the pages that exist.

### Details
- **Tabs**: Statistics, Users, Packages, looking like the Active and Finished tabs. The
  chosen tab is part of the address, so a reload and Back keep it: `/dashboard` for
  Statistics, `/dashboard?tab=users` and `/dashboard?tab=packages`. The search, the
  filter and the page are not in the address, so a reload or another tab clears them.
- **Statistics tab**: two small tables, "Users" (Donators, Recipients, Volunteers) and
  "Packages" (Posted, Collected, Delivered, Expired, Cancelled), each with the columns
  "Total" and "Last 7 days". It refreshes every 15 seconds. Loading text: "Loading
  statistics…".
- **Users tab**: a field "Search by name or email", buttons to filter by role (All,
  Donators, Recipients, Volunteers), and the list. The search runs by itself 0.3
  seconds after typing stops. A new search or filter starts at page 1.
- **The users list does not refresh by itself**, so that a new signup cannot move the
  user who is being edited to the next page. It loads again on a search, a filter,
  another page or when the tab is opened again.
- **A user's row**: the name, a tag with the role (Donator, Recipient, Organization,
  Volunteer, Admin), the tag "Blocked" when blocked, then the email and the day they
  signed up, with the year, such as "Signed up 17 December 2026". Buttons: "Edit", and
  "Block" or "Unblock". The admin's own row has no buttons.
- **A volunteer's row** also shows "Verification · " with the status, and the buttons
  of the review: "Approve" and "Reject" while pending, "Suspend delivery access" when
  verified and "Reopen review" when suspended (18).
- **Editing** opens a form in the row, as for a package: Name, Phone, for a donator
  also Business name, Closing time and Address, for an organization also Organization
  name, with "Save" and "Close" and "Saved." after success. An edited user stays in
  the list even when they no longer match the search.
- **Blocking** asks the question of decision 8; "Yes, block" has the red border.
  "Unblock" works with one click. A refusal shows in the row, with the question still
  open; "Keep" closes both.
- **Pages**: "Previous" and "Next", with a line such as "Page 2 of 5 · 83 users".
- **Texts**: loading "Loading users…", nothing found "No users match.", a failed load
  with "Try again".
- **Packages tab** (step 11.4): a field "Search by title or business", the status
  buttons of decision 11 (All, Announced, Reserved, Preparing, Ready for pickup, Picked
  up, In delivery, Delivered, Cancelled, Expired), the list and the same paging, with a
  line such as "Page 2 of 5 · 83 packages".
- **A package's row**: the title, a tag with the status, "Reserved by Amar T." and the
  delivery text as in the donator's row, then the business name, the price and the day
  of posting, such as "Posted 17 December 2026".
- **Buttons in the row**: "View" opens the package's page. "Edit" opens the package form
  in the row (decision 10). "Cancel" shows only while the package is announced or waits
  for pickup, and asks the donator's question, "Cancel this package?" or "Cancel this
  package? Amar T. has reserved it." "Remove" shows on every package that is not In
  delivery and asks the question of decision 8, with "Yes, remove" in the red border.
- **After removing**, the row is gone and the list loads again. When that empties the
  last page, the page before it is shown. A refusal shows in the row.
- **The packages list does not refresh by itself**, like the users list. It loads again
  on a search, a filter, another page, when the tab is opened again and after each of
  the admin's own actions.
- **Texts**: loading "Loading packages…", nothing found "No packages match.", a failed
  load with "Try again".
- **A package the admin has worked with keeps its row** until the next search, filter or
  page, also when it no longer matches the filter, so that the row can show what
  happened. A package that someone else removed in the meantime keeps its row with
  "This package does not exist."
- **The tag shows the real status**, the same words as the filter buttons. An announced
  package past its deadline says "Announced", not "Deadline passed" as in the
  donator's row.
- **In the admin's edit form**, "today" or "tomorrow" next to the pickup time shows only
  once the time is changed, when the saved deadline is on another day. A cleared time
  is refused with "Enter a pickup deadline."
- **After "Yes, remove"** the keyboard goes to "View" of the next row, or to the chosen
  filter button when the list is empty.

## Build order inside step 11
| Prompt | Builds |
|---|---|
| 11.1 | Server: the users list, editing a user, blocking and unblocking, with tests |
| 11.2 | Server: the packages list, removing a package and the statistics, with tests |
| 11.3 | Client: the three tabs, the Statistics tab and the Users tab |
| 11.4 | Client: the Packages tab |
