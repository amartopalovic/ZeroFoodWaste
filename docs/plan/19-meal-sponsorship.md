# 19 — Meal sponsorship

Status: built by a colleague as step 14, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## How it works

Any signed-in user can open Donate, and everyone except the admin can sponsor an
available paid package (the admin was excluded on 2026-12-21, built in step 18.1).
Each confirmation covers one package. Repeat for more meals. The package stays
with its business and appears as Free · Sponsored. Recipients reserve it normally.
No sponsor name is published and the receipt contains no recipient details.

## Rules

- The server checks availability, price and deadline. A conditional write
  prevents duplicate sponsorship and races with reservations and edits.
- A sponsored package cannot be edited, by the business or by the admin (27). A
  cancelled reservation leaves the
  sponsorship on the package. Package expiry or cancellation before pickup
  makes the simulated receipt Refunded and excludes it from impact totals.
- Pickup by a recipient or volunteer triggers an in-app notice to the sponsor, under
  the switch "Sponsored packages" (13, built in step 18.1).
  Admins can see all receipts on Donate. Other users see their own.
- Simulated receipts represent the sponsored value. Businesses receive no cash.

## Implementation

DonatePage, Navbar, App and the package price formatter expose the workflow.
Donation, Package, donationService and the donation routes and controller handle
checkout. Package services protect the price and preserve collected status on
admin removal. Reservation and notification services send the pickup notice.

## Checks

giving.test.ts covers competing sponsors, price tampering, edit restrictions,
privacy, expiry, free reservation, pickup and sponsor notification.

The full suite passed all 826 tests in 19 files. The four giving tests also passed separately. Type checking, lint and the client build passed. Browser interactions were not tested.
