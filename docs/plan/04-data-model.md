# 04 — Data model

Status: approved by Amar on 2026-12-16. Field names are a naming detail and may be
adjusted during the build; collections, relations and rules are not changed without
approval.

Database: MongoDB through Mongoose. Four collections.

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

## Related
- Who may do what is in 05 — Permissions and API.
