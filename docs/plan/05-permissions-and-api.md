# 05 — Permissions and API

Status: permissions and API both approved by the team on 2026-12-16. Delivery additions
(giving up a delivery) approved on 2026-12-17, see 12. Verification, donations
and templates were added in steps 13 to 15 and accepted on 2026-12-21, with the changes
of 27. Deleting notifications was approved and built on 2026-12-26 (step 21).

## Approved decisions (permissions)
1. A recipient may take one package per donator per day (on top of one active
   reservation at a time).
2. Status changes: the donator sets Preparing and Ready. Confirming the pickup code
   sets Picked up. If the recipient collected it, Picked up is the final state. If a
   volunteer collected it, the package goes to In delivery and the volunteer sets
   Delivered, which is the final state.
3. A donator can cancel a package even after it is reserved; the recipient is notified.
4. The admin can block and unblock users, remove packages, and edit other people's
   packages and profiles. A sponsored package cannot be edited by anyone (27).
5. A volunteer has one active delivery at a time.
6. Only a volunteer verified by the admin can deliver (18). One who loses the
   verification can still finish a package that is already In delivery (27).
7. Every role except the admin can sponsor a package (27).

## Who can do what
| Action | Admin | Donator | Recipient | Volunteer |
|---|---|---|---|---|
| See the map, list and package details | yes | yes | yes | yes |
| Post packages (one or several at once) | – | yes | – | – |
| Edit or cancel a package (a sponsored package cannot be edited) | any | own | – | – |
| Set Preparing / Ready | – | own | – | – |
| Confirm the pickup code (sets Picked up, or In delivery when a volunteer collects) | – | own | – | – |
| Reserve a package, choosing collect or delivery | – | – | yes | – |
| Cancel a reservation (until Ready for pickup) | – | – | own | – |
| See open delivery requests with the exact pin | – | – | – | verified |
| Accept a delivery (one active at a time) | – | – | – | verified |
| Give up an accepted delivery (until the package is collected) | – | – | – | own, verified |
| Set Delivered | – | – | – | own, also after losing the verification |
| Read and delete own notifications, change preferences | yes | yes | yes | yes |
| Edit own profile, change password, delete own account | yes | yes | yes | yes |
| Block / unblock users, edit any profile | yes | – | – | – |
| See statistics | yes | – | – | – |
| Request verification as a volunteer | – | – | – | yes |
| Approve, reject, suspend or reopen a volunteer's verification | yes | – | – | – |
| Sponsor a package (simulated payment) | – | yes | yes | yes |
| Contribute to the volunteer fund (simulated payment) | yes | yes | yes | yes |
| Claim 1 KM from the fund for a completed delivery | – | – | – | verified |
| See receipts on Donate | all | own | own | own |
| Save, use and delete meal templates | – | own | – | – |

A blocked user cannot log in.

## API (approved 2026-12-16)
Style: REST, JSON, every path under `/api`. The JWT travels in the httpOnly cookie.
Every request body is checked with the shared Zod rules. Errors come back as a
message with the matching HTTP status code.

### Auth
| Method and path | What it does | Who |
|---|---|---|
| POST `/api/auth/signup` | Create an account with a role (never admin) | Public |
| POST `/api/auth/login` | Log in, set the cookie | Public |
| POST `/api/auth/logout` | Clear the cookie | Logged in |
| GET `/api/auth/me` | Current user | Logged in |
| POST `/api/auth/forgot-password` | Send the reset email | Public |
| POST `/api/auth/reset-password` | Set a new password with the token | Public |

### Own account
| Method and path | What it does | Who |
|---|---|---|
| PATCH `/api/users/me` | Profile, business profile and pin, delivery pin, notification preferences | Logged in |
| PATCH `/api/users/me/password` | Change password | Logged in |
| DELETE `/api/users/me` | Delete own account | Logged in |
| POST `/api/users/me/verification` | Ask the admin for a verification review (18) | Volunteer |

### Packages
| Method and path | What it does | Who |
|---|---|---|
| GET `/api/packages` | Packages for the map and list | Logged in |
| GET `/api/packages/mine` | The donator's own packages | Donator |
| GET `/api/packages/:id` | Package details with status | Logged in |
| POST `/api/packages` | Post one or several identical packages | Donator |
| PATCH `/api/packages/:id` | Edit a package | Owner, Admin |
| PATCH `/api/packages/:id/status` | Set Preparing or Ready | Owner |
| POST `/api/packages/:id/cancel` | Cancel; notifies the recipient if reserved | Owner, Admin |

### Reservations and delivery
| Method and path | What it does | Who |
|---|---|---|
| POST `/api/packages/:id/reservation` | Reserve, choosing collect or delivery | Recipient |
| GET `/api/reservations/mine` | Own reservations and history | Recipient |
| POST `/api/reservations/:id/cancel` | Cancel own reservation | Recipient |
| POST `/api/reservations/:id/confirm-pickup` | Check the pickup code, set Picked up, or In delivery when a volunteer collects | Donator (owner of the package) |
| GET `/api/deliveries/open` | Open delivery requests | Verified volunteer |
| GET `/api/deliveries/mine` | Own deliveries | Verified volunteer; without the verification only a package In delivery (27) |
| POST `/api/reservations/:id/accept-delivery` | Accept a delivery | Verified volunteer |
| POST `/api/reservations/:id/give-up-delivery` | Give up an accepted delivery; the request is open again | Verified volunteer (the one who accepted) |
| POST `/api/reservations/:id/delivered` | Set Delivered | Volunteer (the one who accepted), also after losing the verification (27) |

### Notifications
| Method and path | What it does | Who |
|---|---|---|
| GET `/api/notifications` | Own notifications | Logged in |
| PATCH `/api/notifications/:id/read` | Mark one as read | Logged in |
| PATCH `/api/notifications/read-all` | Mark all as read | Logged in |
| DELETE `/api/notifications/:id` | Delete one own notification (step 21) | Logged in |
| DELETE `/api/notifications` | Delete all own notifications (step 21) | Logged in |

### Admin
| Method and path | What it does | Who |
|---|---|---|
| GET `/api/admin/users` | List users | Admin |
| PATCH `/api/admin/users/:id` | Edit a profile, block or unblock | Admin |
| PATCH `/api/admin/users/:id/verification` | Approve, reject, suspend or reopen a volunteer's verification (18) | Admin |
| GET `/api/admin/packages` | List all packages | Admin |
| DELETE `/api/admin/packages/:id` | Remove a package | Admin |
| GET `/api/admin/stats` | Statistics | Admin |

### Donations (step 14, see 19 to 21)
| Method and path | What it does | Who |
|---|---|---|
| GET `/api/donations` | Receipts, the fund's balance and the deliveries that can be credited | Logged in |
| POST `/api/donations` | Sponsor a package or contribute to the fund, as a simulated payment | Logged in; sponsoring is not for the admin (27) |
| POST `/api/donations/claims/:id` | Credit one completed delivery from the fund | Verified volunteer |

### Meal templates (step 15, see 22)
| Method and path | What it does | Who |
|---|---|---|
| GET `/api/templates` | Own templates | Donator |
| POST `/api/templates` | Save a template; the same title replaces it | Donator |
| DELETE `/api/templates/:id` | Delete a template | Donator |
