# 10 — Packages and the main page

Status: decisions approved by Amar on 2026-12-16. The "Details" sections hold
implementation details that follow from them and may be adjusted during the build.

## Approved decisions
1. **When a donator can post**: at any time of day. The pickup deadline is set to their
   closing time by default and can be changed.
2. **Symbolic price**: at most 10 KM.
3. **Pin before posting**: a donator must have set their pickup pin in Settings before
   posting, and is told so with a link to Settings.
4. **Pins on the map**: one pin per business, showing how many packages it has available.
5. **Category**: each package has one of Bakery, Meals, Groceries, Other.
6. **Posting several at once**: up to 20 identical packages in one go.
7. **Map code**: loaded only on pages that show a map.

Already decided elsewhere: each package is a single item with one reservation, and a
donator with five bags posts five (04); prices are in KM, paid in cash at pickup (03, 04);
no photos in the first version (03); everyone sees the same map and list, and the action
changes by role (03); a donator can cancel a package even after it is reserved (05); the
admin can edit and remove any package (05); deleting an account cancels the user's open
packages (09).

## Package fields
| Field | Rule |
|---|---|
| title | required, 3 to 80 characters |
| description | optional, at most 300 characters; the contents stay a surprise |
| category | bakery, meals, groceries or other |
| priceType | free or symbolic |
| price | for symbolic: more than 0 and at most 10 KM, with at most two decimals; a free package has price 0 |
| pickupUntil | a date and time in the future, at most 24 hours ahead |
| count | only when posting: 1 to 20 identical packages |

Set by the server, not by the donator:
- **status**: announced, reserved, preparing, ready, picked up, in delivery, delivered,
  cancelled, expired. A new package is announced. The steps after announced arrive with
  reservations (step 6) and delivery (step 7).
- **business details**: the business name, address text and pickup pin are copied from
  the donator onto the package when it is posted, so the package keeps them even if the
  donator later changes or deletes their account.

## Rules
- Only donators post. Without a pickup pin the request is refused with the message
  "Set your pickup location in Settings before posting a package."
- **Editing**: the owner can edit a package while it is announced. The admin can edit
  any package.
- **Cancelling**: the owner or the admin, while the package is announced or waits for
  pickup. A package that is In delivery has left the business and cannot be cancelled
  (changed on 2026-12-17, see 12).
- **The list for the map** shows packages that are announced and whose pickup deadline
  has not passed, soonest deadline first.
- A package past its deadline disappears from the list at once. Marking it expired in
  the database is the job of the timed actions in step 9.
- **Deleting a donator's account** cancels their open packages.

## Details
- **API** (see 05): `POST /api/packages`, `GET /api/packages`, `GET /api/packages/mine`,
  `GET /api/packages/:id`, `PATCH /api/packages/:id`, `POST /api/packages/:id/cancel`.
  Setting Preparing or Ready (`PATCH /api/packages/:id/status`) comes in step 6.
- Every package answer has the same shape and includes the business name, address text
  and pin, so the client can group packages by business for the map.
- The pickup deadline travels as a full date and time; the browser shows it in local time.

## Main page (`/packages`), approved 2026-12-16
1. **Layout**: the map on top and the list below it, on computers and on phones.
2. **Identical packages**: shown as one card saying how many are available. Packages
   are identical when they have the same business, title, description, category, price
   and pickup deadline.
3. **Filters** above the list: category buttons (All, Bakery, Meals, Groceries, Other)
   and a "Free only" switch. They apply to the list and to the map.
4. **A card shows**: title, business name, category, price as "Free" or for example
   "2.50 KM", "Pick up until 21:00", the address, and a "View" button leading to the
   package's page.

### Details
- Page title "Packages"; heading above the list "Available packages".
- **Map**: one pin per business with the number of its available packages on it. A
  click opens a small box with the business name, address and its packages, each
  leading to the package's page. The map shows all pins; with none it shows Sarajevo.
  Standard OpenStreetMap map with its credit; the mouse wheel scrolls the page.
- **Donator**: their own business's pin and cards are marked "Yours", and a button
  "Announce a package" above the list leads to the dashboard.
- **A deadline tomorrow** is written "Pick up until tomorrow 09:00". Times use the
  24-hour form. Prices have two decimals.
- **Refresh**: the page checks for changes every 15 seconds and when the window is
  opened again.
- **Texts for the states**: loading "Loading packages…"; nothing available "No packages
  are available right now. New ones usually appear before closing time."; nothing after
  filtering "No packages match these filters."; failure: the error message with a
  "Try again" button.
- If the map code fails to download: "The map could not be loaded. Reload the page to
  try again." The list keeps working.
- Reserving arrives in step 6 and delivery requests in step 7.

## Package page (`/packages/:id`), approved 2026-12-17
1. **Layout**: the package's details and the status bar first, with a small map of the
   pickup place below them.
2. **Status bar**: a row of numbered steps joined by a line. Finished steps are filled
   and the current one is highlighted in orange.
3. **Status names** shown to users: "Announced", "Reserved", "Preparing",
   "Ready for pickup", "Picked up", and for delivery also "In delivery" and "Delivered".
4. **Cancelled and expired packages** show a plain message instead of the status bar:
   "This package was cancelled." or "The pickup deadline has passed."

### Details
- The browser tab title is the package's title.
- At the top, a link "Back to packages".
- **Details shown**: title, business name, address, category, price, pickup deadline,
  and the description when there is one.
- **Steps**: Announced, Reserved, Preparing, Ready for pickup, Picked up. The two
  delivery steps are added in step 7. On narrow screens the steps are stacked.
- An announced package whose deadline has passed shows "The pickup deadline has passed."
- **Map**: heading "Pickup place"; a small map centered on the pin. It only shows the
  place; nothing can be moved on it.
- **Donator**: "Yours" next to the title of their own package, and a link
  "Manage in your dashboard".
- **Refresh**: every 15 seconds, so the status bar moves by itself.
- **Texts for the states**: loading "Loading package…"; unknown package "This package
  does not exist." with the link back; failure: the error message with "Try again".
- A deadline on an earlier day, of an older package, is written with its date, for
  example "Pick up until 14 December 15:12".
- Reserving is added to this page in step 6.

## Donator's dashboard (`/dashboard`), approved 2026-12-17
1. **"Your packages" list**: each package on its own row, with two tabs, Active and
   Finished.
2. **Editing**: the row opens into an edit form in place.
3. **Cancelling**: "Cancel" asks "Cancel this package?" in the row, with "Yes, cancel"
   and "Keep it".
4. **Pickup deadline in the form**: a time field only, filled with the donator's
   closing time, with "today" or "tomorrow" shown next to it automatically.

### Details
- Page title "Dashboard". Other roles see "Your dashboard is coming soon." until their
  steps (recipient 6, volunteer 7, admin 11).
- **Section "Announce a package"**
  | Field | Notes |
  |---|---|
  | Title | |
  | Category | one choice: Bakery, Meals, Groceries, Other |
  | Description | hint "Optional. The contents stay a surprise." |
  | Price | one choice: "Free" or "Symbolic price" |
  | Price in KM | shown for a symbolic price; hint "At most 10 KM"; a comma is accepted as the decimal sign, such as 2,50 |
  | Pick up until | time field, filled with the closing time; "today" or "tomorrow" next to it |
  | How many | number, starts at 1; hint "Up to 20 identical packages" |
  - Button "Announce". After success: "Announced." for one package or, for example,
    "Announced 5 packages.", and the form returns to its starting values.
  - The chosen time means today when it is still ahead, otherwise tomorrow.
  - Without a pickup pin, instead of the form: "Set your pickup location in Settings
    before posting a package." with a link "Open Settings".
- **Section "Your packages"**
  - Active: announced, reserved, preparing, ready, in delivery. Finished: picked up,
    delivered, cancelled, expired. Newest first.
  - A row shows the title, status, category, price and deadline. An announced package
    whose deadline has passed stays under Active with the status "Deadline passed", so
    the donator can give it a new deadline or cancel it.
  - Actions on a row: "View" (the package's page), "Edit" (only while announced),
    "Cancel" (while active, but not once the package is In delivery, see 12).
  - The edit form has the same fields without "How many", and the buttons "Save" and
    "Close".
  - Empty texts: Active "You have no active packages."; Finished "Nothing here yet."
  - The list checks for changes every 15 seconds.

## Build order inside step 5
| Prompt | Builds |
|---|---|
| 5.1 | Server: Package model, posting, listing, details, editing and cancelling, with tests |
| 5.2 | Client: the main page with the map and the list |
| 5.3 | Client: the package details page with the status bar |
| 5.4 | Client: the donator's dashboard, with the form to post packages and their own list |
