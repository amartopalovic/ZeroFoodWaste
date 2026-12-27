# 04 — Data model

Status: approved by the team on 2026-12-16. Field names are a naming detail and may be
adjusted during the build; collections, relations and rules are not changed without
approval.

Database: MongoDB through Mongoose. Six collections: the four below were approved on
2026-12-16. Donation and MealTemplate, and the fields `verification` and `sponsorship`,
were added in steps 13 to 15 and accepted on 2026-12-21.

## Approved decisions
1. Zod rules and TypeScript types shared by client and server live in a `shared/`
   folder next to `client/` and `server/`.
2. One pickup location per donator account.
3. Each package is a single item with exactly one reservation. A donator with five
   bags posts five packages at once. The goal is that several different people can
   each get one.
4. The volunteer and the delivery steps are stored inside the reservation. There is
   no separate deliveries collection.
5. A volunteer sees the recipient's exact delivery pin from the start, before accepting.
6. Prices are in KM only.

## User
| Field | Notes |
|---|---|
| name, email, phone | email is unique |
| passwordHash | bcrypt |
| role | admin, donator, recipient, volunteer |
| blocked | set by the admin; a blocked user cannot log in |
| verification (volunteers only) | unverified, pending, verified, rejected or suspended; a missing value means unverified (18) |
| notificationPreferences | which in-app notifications the user wants |
| reset token + expiry | for password reset by email; token stored hashed |
| business (donators only) | business name, closing time, map pin, address text for display |
| recipientType (recipients only) | citizen or organization; organization name if organization |
| delivery pin (recipients only) | map pin and address text, used when delivery is requested |

## Package
| Field | Notes |
|---|---|
| donator | reference to User |
| title, description | short text; contents stay a surprise |
| priceType, price | free, or symbolic price in KM (paid in cash at pickup) |
| sponsorship | reference to the Donation that paid for the package; sponsoring sets the price to 0 and the type to free (19) |
| pickupUntil | deadline, normally the business closing time |
| location | map pin copied from the donator's business when posted |
| status | announced, reserved, preparing, ready, picked up, in delivery, delivered, cancelled, expired |

## Reservation
| Field | Notes |
|---|---|
| package | reference to Package; one reservation per package |
| recipient | reference to User |
| method | collect or delivery |
| pickupCode | shown by the recipient or volunteer, confirmed by the donator |
| status history | a timestamp for each status change |
| volunteer | reference to User, set when a volunteer accepts |
| fallback notice | when the "no volunteer accepted within 10 minutes" notification was sent |

## Notification
| Field | Notes |
|---|---|
| user | who it is for |
| type, message | package reserved, package ready, delivery accepted, collect it yourself, ... |
| link | the package it refers to |
| read | true or false |

## Donation (step 14, see 19 to 21)
One collection for both kinds of simulated payment.

| Field | Notes |
|---|---|
| donor | reference to User |
| title | what the receipt shows: the package and its business, or "Volunteer fund" |
| amount | whole hundredths of a KM |
| provider, reference | the payment simulator and its unique reference |
| packageId | sponsorship only: the package that was paid for |
| collected | sponsorship only: stays true when the admin removes a collected package |
| balance | fund contribution only: what is left of it |
| claims | fund contribution only: the deliveries credited from it; a delivery can be claimed once |

## MealTemplate (step 15, see 22)
| Field | Notes |
|---|---|
| owner | reference to User, the donator; deleted with the account |
| title | one template per title for each owner |
| description, category, priceType, price, count | as in the announce form |
| pickupUntil | a time of day such as 19:30, not a date |

## Rules that the data must enforce
- A recipient has at most one active reservation at a time.
- A recipient may take one package per donator per day.
- A volunteer has at most one active delivery at a time.
- Final states: Picked up when the recipient collected it; Delivered when a volunteer
  brought it.
- A recipient can cancel until the package is Ready for pickup.
- A package that is not collected becomes Expired two hours after `pickupUntil`, with
  or without a reservation (see 14).
- A delivery reservation with no volunteer after 10 minutes triggers a notification
  to the recipient to collect it themselves.
- Only a verified volunteer can see open requests and accept a delivery (18).
- A package can be sponsored once, and only while it is Announced, has a symbolic price
  and its deadline has not passed. A sponsored package cannot be edited (19, 27).
- A delivery is credited from the fund at most once, and the fund never goes below
  zero (20).

## Related
- Who may do what is in 05 — Permissions and API.
