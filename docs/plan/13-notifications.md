# 13 — Notifications

Status: decisions approved by Amar on 2026-12-17. The "Details" section holds
implementation details that follow from the decisions and may be adjusted during the
build.

Changed on 2026-12-21: only verified volunteers are told about new requests (18), and
the sponsor's notification with its own switch was added (19, 27).

## Approved decisions
1. **Which events notify whom**:
   | Who | Is told when |
   |---|---|
   | Donator | their package is reserved; the recipient cancels; a volunteer accepts the delivery; the package is delivered |
   | Recipient | the package is being prepared; it is ready for pickup; the business or the admin cancels it; a volunteer accepts; the volunteer gives up; the package is on its way |
   | Volunteer | a new delivery request appears (verified volunteers only); the package of their delivery is ready for pickup; their delivery is cancelled |
   | Sponsor (any role except the admin) | the package they sponsored is collected |
   | Admin | nothing |
2. **Preferences in Settings**: two switches per role. Since 2026-12-21 also a third
   one, the same for every role except the admin, for the sponsor's notification.
3. **Marking as read**: clicking a notification marks it read and opens its package. A
   "Mark all as read" button clears the rest.
4. **How many are kept**: all stay in the database, and the list shows the newest 50.

Already decided elsewhere: notifications are shown only inside the app, with no emails;
a bell in the navbar opens the list at `/notifications`; Settings has a Notifications
section with the preferences (03); a notification has a user, a type, a message, a link
to the package it refers to, and whether it was read (04); the routes are
`GET /api/notifications`, `PATCH /api/notifications/:id/read` and
`PATCH /api/notifications/read-all`, and the preferences are saved with
`PATCH /api/users/me` (05); pages check for updates every 15 seconds (01). The notice
"collect it yourself" after 10 minutes without a volunteer is built in step 9.

## Switches (approved 2026-12-17)
| Role | Switch | Covers |
|---|---|---|
| Donator | "Reservations of my packages" | reserved; the recipient cancels; expired without being collected; cancelled because the admin blocked the recipient |
| Donator | "Deliveries of my packages" | a volunteer accepts; delivered |
| Recipient | "Updates on my reservation" | being prepared; ready for pickup; cancelled by the business or the admin; expired |
| Recipient | "Updates on my delivery" | a volunteer accepts; the volunteer gives up; on its way; no volunteer after 10 minutes |
| Volunteer | "New delivery requests" | a new request appears |
| Volunteer | "Updates on my deliveries" | ready for pickup; cancelled |
| Donator, Recipient, Volunteer | "Sponsored packages" (wording not approved yet) | a package they sponsored is collected |

## Texts (approved 2026-12-17)
The examples use "Bread bag" as the package, "Pekara Centar" as the business, "Amar T."
as the recipient and "Emir K." as the volunteer.

| For | Event | Text |
|---|---|---|
| Donator | reserved | "Amar T. reserved Bread bag." |
| Donator | the recipient cancels | "Amar T. cancelled their reservation of Bread bag. It is available again." |
| Donator | a volunteer accepts | "Emir K. will collect Bread bag for Amar T." |
| Donator | delivered | "Bread bag was delivered to Amar T." |
| Recipient | being prepared | "Pekara Centar is preparing Bread bag." |
| Recipient | ready | "Bread bag is ready for pickup at Pekara Centar." |
| Recipient | cancelled by the business | "Pekara Centar cancelled Bread bag." |
| Recipient | cancelled by the admin | "Bread bag was cancelled by the admin." |
| Recipient | a volunteer accepts | "Emir K. will deliver Bread bag." |
| Recipient | the volunteer gives up | "Emir K. can no longer deliver Bread bag. You have a new pickup code." |
| Recipient | on its way | "Emir K. is on the way with Bread bag." |
| Volunteer | a new request | "New delivery request: Bread bag from Pekara Centar." |
| Volunteer | ready | "Bread bag is ready for pickup at Pekara Centar." |
| Volunteer | cancelled | "The delivery of Bread bag was cancelled." |
| Donator | expired, was reserved (step 9) | "Bread bag expired. It was not collected in time." |
| Recipient | expired (step 9) | "Your reservation of Bread bag expired because it was not collected in time." |
| Recipient | no volunteer after 10 minutes (step 9) | "No volunteer has accepted the delivery of Bread bag yet. You can collect it yourself with your pickup code." |
| Volunteer | their delivery expired (step 9) | "The delivery of Bread bag was cancelled." |
| Donator | the admin blocked the recipient (step 11) | "The reservation of Bread bag was cancelled by the admin. It is available again." |
| Sponsor | the sponsored package is collected (step 14) | "Your sponsored package was collected: Bread bag." |

## Details
- **Switches**: all are on for a new account, and a missing value means on. A group that
  is switched off creates no notification at all, including the cancellations in it.
- **A new delivery request** tells every verified volunteer whose switch is on, once,
  when the
  recipient reserves. A request that is open again because a volunteer gave up does not
  tell everyone again.
- **Cancellations caused by deleting an account** notify the same people as an ordinary
  cancellation. A volunteer who deletes their account before collecting counts as
  giving up.
- **"Ready for pickup" for a volunteer** is sent only when one has accepted the delivery
  by then.
- **"Their delivery is cancelled"** is sent to the volunteer who had accepted, whoever
  cancelled.
- **The text is written when the event happens** and stored. Old notifications keep the
  names they were written with.
- **The admin** gets no notifications and sees no switches. The admin cannot sponsor a
  package, so the sponsor's notification never goes to the admin (27).
- **The list** answers with the newest 50 notifications and the number of all unread
  ones, which the bell shows.
- A notification that cannot be written never undoes the action that caused it.
- **A late cancellation**: when the recipient cancels after the pickup deadline, the
  donator's text ends after "... cancelled their reservation of Bread bag." without
  "It is available again.", because the package has expired (chosen by Amar during the
  build of step 8.1).
- A text never ends in two full stops after a name such as "Amar T.".
- **Deleting an account** deletes that user's notifications with it (approved by Amar
  on 2026-12-17, built with the server part of step 9).
- **Names in the code**: the switches are `packageReservations` and `packageDeliveries`
  (donator), `reservationUpdates` and `deliveryUpdates` (recipient), `deliveryRequests`
  and `acceptedDeliveries` (volunteer), and `sponsoredPackages` for all three (step
  18.1). They travel as `notificationPreferences`, and
  the user's answer always carries the switches of their role as true or false. A
  switch of another role is refused.
- **Answers**: `GET /api/notifications` gives `{ notifications, unreadCount }`, each
  notification with `id`, `type`, `message`, `packageId`, `read` and `createdAt`.

## The bell and the page (step 8.2), approved 2026-12-17
1. **The bell on phones**: always visible in the navbar, next to the Menu button.
2. **The unread number**: a small orange badge on the bell showing the count, and "9+"
   above nine.
3. **A row in the list**: the message, with the time below it written like
   "17 December, 14:05". Unread rows are marked with an orange dot and bold text.
4. **Empty list**: "You have no notifications yet."

### Details
- The bell is a link to `/notifications`, for every logged-in user except the admin,
  who gets no notifications. With nothing unread it shows no badge.
- The number follows the server every 15 seconds.
- **The page**: title "Notifications" and, while something is unread, the button
  "Mark all as read". A click on a row opens its package at once and marks the row as
  read. Loading text: "Loading notifications…". When the list is full, a line below it
  says "Showing your newest 50 notifications."
- Times are shown in the visitor's own time zone, in the 24-hour form.

## The Notifications section in Settings (step 8.3)
The switches and their names were approved on 2026-12-17 (see "Switches" above). The
rest follows the Settings page as it is (09).

### Details
- The section stands after Business or Delivery address and before Password. The admin
  does not see it.
- It has its own "Save" button and shows "Saved." after success, like the other
  sections. The switches look like the "Free only" switch of the main page.
- Each switch has a hint:
  | Switch | Hint |
  |---|---|
  | "Reservations of my packages" | "When a package is reserved or its reservation is cancelled." |
  | "Deliveries of my packages" | "When a volunteer accepts a delivery and when it is delivered." |
  | "Updates on my reservation" | "When your package is being prepared, is ready or is cancelled." |
  | "Updates on my delivery" | "When a volunteer accepts, gives up or is on the way." |
  | "New delivery requests" | "When someone asks for a delivery." |
  | "Updates on my deliveries" | "When the package of your delivery is ready or the delivery is cancelled." |
  | "Sponsored packages" (wording not approved yet) | "When a package you sponsored is collected." |

## Build order inside step 8
| Prompt | Builds |
|---|---|
| 8.1 | Server: the Notification model, writing a notification at each event, the three routes and the preferences, with tests |
| 8.2 | Client: the bell with the number of unread notifications, and the notifications page |
| 8.3 | Client: the Notifications section in Settings |
