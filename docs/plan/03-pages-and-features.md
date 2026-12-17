# 03 — Pages and features

Status: decisions below approved by Amar on 2026-12-16. The page map and status flow are
the working draft Amar accepted the same day; items under "Open points" are not decided.

## Approved decisions
1. **Dashboard**: one dashboard page; its content changes by role.
2. **Organizations**: a humanitarian organization is a type of Recipient account, not a
   fifth role.
3. **Payment**: symbolic-price packages are paid in cash at pickup. No online payment.
4. **Verification**: no admin approval. Recipients can reserve and donators can post
   right after signup.
5. **Extra features, all approved**: pickup code, automatic expiry, notifications list,
   reset password by email.
6. **Main page**: everyone sees the same map and package list; the available action
   changes by role.
7. **"For businesses" and "For organizations"**: short separate pages, each with a
   signup button for that role.
8. **"Verified"**: the word is removed from the homepage text.
9. **App settings**: contains notification preferences only. No language switch and no
   theme switch; the app is English and dark, like the prototype.
10. **Admin account**: created once by a setup script. Nobody can sign up as admin.
11. **"For volunteers"**: a third short public page; "Become a volunteer" on the
    homepage leads to it.
12. **Settings**: one Settings page with two sections, Account and Notifications.
13. **Notifications**: shown only inside the app. No notification emails.
14. **Reservation rules**: one active reservation per recipient at a time; the recipient
    can cancel until the package is Ready for pickup.
15. **Delivery**: when reserving, the recipient picks "I'll collect it" or "I need
    delivery". If no volunteer accepts within 10 minutes of the reservation, the
    recipient is notified to collect it themselves.
16. **Pickup location**: the donator places the pin by clicking on the map in their
    business profile. No address search.
17. **Package photos**: none in the first version.
18. **Homepage buttons**: "Reserve a package" and "Announce a package" lead to signup
    with the matching role preselected.

## Roles
Admin, Donator, Recipient (citizen or humanitarian organization), Volunteer.

## Page map
| Area | Pages | Who sees it |
|---|---|---|
| Public | Home, For businesses, For organizations, For volunteers, Log in, Sign up (choose role), Reset password | Everyone |
| Main page | Map with pinned pickup locations, list of available packages, package details with the status bar | Logged-in users |
| Dashboard | One page, content by role | Logged-in users |
| Settings | One page: Account section (profile, password, delete account) and Notifications section (preferences) | Logged-in users |
| Notifications | List of in-app notifications, opened from a bell in the app navbar | Logged-in users |
| Admin | Users, all packages, statistics, as sections of the admin's dashboard | Admin only |

## Routes (naming detail, change freely)
| Path | Page |
|---|---|
| `/` | Home |
| `/for-businesses`, `/for-organizations`, `/for-volunteers` | Role info pages |
| `/login`, `/signup` | Auth; signup accepts a preselected role |
| `/forgot-password`, `/reset-password/:token` | Password reset |
| `/packages` | Main page: map and list |
| `/packages/:id` | Package details with status bar |
| `/dashboard` | Dashboard, content by role |
| `/notifications` | Notifications list |
| `/settings` | Settings |

## Dashboard by role
- **Donator**: announce a package; see own packages and their reservations; mark a
  package ready or picked up; edit the business profile (address, closing time).
- **Recipient**: see own reservations; request delivery by a volunteer; view history.
- **Volunteer**: see open delivery requests; accept one; mark it picked up and delivered.
- **Admin**: manage users and packages; see statistics.

## Main page by role
Same map and list for everyone. What changes:
- **Recipient**: "Reserve" on a package.
- **Volunteer**: delivery requests shown on the map and in the list.
- **Donator**: own packages highlighted, plus "Announce a package".
- **Admin**: sees everything, no reserve action.

## Package status flow
Announced → Reserved → Preparing → Ready for pickup → Picked up.
With a volunteer: … Picked up → In delivery → Delivered.
End states outside the main line: Cancelled, Expired.
The main page shows this as a progress bar on a package.

## Features
- **Surprise package**: posted 30–60 minutes before closing, at a symbolic price or as
  a free donation.
- **One-click reservation** by a Recipient; collection at the location.
- **Volunteer delivery** for recipients who cannot reach the location.
- **Pickup code**: the recipient (or volunteer) shows a code and the donator confirms
  it, which sets the package to Picked up.
- **Automatic expiry**: a package that nobody reserved, or that nobody collected,
  becomes Expired two hours after its pickup deadline (see 14).
- **Notifications list**: package reserved, package ready, delivery accepted.
- **Reset password by email.**
- **Authentication and authorization**: signup, login, JWT, bcrypt, role-based access.

## Open points
- Data model, API and permissions per role (next plan documents).
- Remaining setup questions are tracked in 01 — Project setup.
