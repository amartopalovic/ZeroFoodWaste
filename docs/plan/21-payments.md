# 21 — Simulated payments

Status: built by a colleague as step 14, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## Scope

Every confirmation is explicitly simulated. The site takes no card details
and makes no external payment or payout. Refunds are calculated from package
status. No provider credentials or new dependencies are required.

## Implementation

- shared/src/donations.ts validates meal and fund orders. Amounts use integer
  hundredths of a KM. The server validates the amount against the package.
- POST /api/donations creates a contribution. GET /api/donations returns
  receipts, balance and eligible deliveries.
- server/src/services/paymentProvider.ts defines the authorization interface.
  The simulator returns a unique reference. Donation stores the provider,
  reference, amount and donor. The web client cannot select a live provider.

## Before accepting real payments

Implement hosted checkout, durable pending orders, idempotent retries,
provider-confirmed settlement, signed webhook processing and reconciliation.
Release or refund failed orders, including races with reservations. Implement
business payouts, fund accounting and refunds before enabling real charges.
The simulator alone cannot provide those guarantees.

## Checks

giving.test.ts exercises the simulation through authenticated HTTP requests,
including rejection of mismatched prices and anonymous checkout.

The full suite passed all 826 tests in 19 files. The four giving tests also passed separately. Type checking, lint and the client build passed. Browser interactions were not tested.
