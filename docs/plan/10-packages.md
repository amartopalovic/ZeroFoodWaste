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
- **Cancelling**: the owner or the admin, at any time before it is finished.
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
- Reserving arrives in step 6 and delivery requests in step 7.

## Build order inside step 5
| Prompt | Builds |
|---|---|
| 5.1 | Server: Package model, posting, listing, details, editing and cancelling, with tests |
| 5.2 | Client: the main page with the map and the list |
| 5.3 | Client: the package details page with the status bar |
| 5.4 | Client: the donator's dashboard, with the form to post packages and their own list |
