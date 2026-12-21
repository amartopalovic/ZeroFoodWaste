# 20 — Volunteer support fund

Status: built by a colleague as step 14, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## How it works

Donate offers 5, 10 and 20 KM presets and custom whole amounts from 1 to
1,000 KM. Contributions enter one shared simulated fund. No money changes hands.

## Rules

- Verified volunteers can claim a simulated 1 KM credit per completed delivery
  from Donate. Existing completed deliveries also qualify.
- The server checks ownership and completion. A conditional debit prevents
  overdrafts. A unique index on claimed reservation IDs prevents paying twice.
- The page shows the available balance and the volunteer’s credited and
  unclaimed totals based on their existing delivery records.
- Credit totals may change if admins delete delivery records. This is a demo
  balance and cannot be withdrawn.

## Implementation

shared/src/donations.ts holds the amount rules and DELIVERY_CREDIT.
DonatePage uses the donation controller, service and Donation model.
POST /api/donations/claims/:id requires a verified volunteer.

## Checks

giving.test.ts covers invalid amounts, verification, duplicate claims across
two contributions and the remaining fund balance.

The full suite passed all 826 tests in 19 files. The four giving tests also passed separately. Type checking, lint and the client build passed. Browser interactions were not tested.
