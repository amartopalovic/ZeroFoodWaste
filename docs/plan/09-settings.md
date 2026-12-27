# 09 — Settings

Status: decisions approved by the team on 2026-12-16. The "Details" sections hold
implementation details that follow from them and may be adjusted during the build.

## Approved decisions
1. **Closing time**: one closing time that applies every day. It starts at 21:00 and
   each donator can change it.
2. **Email**: cannot be changed in the first version.
3. **Changing password**: requires the current password.
4. **Deleting an account**: permanent, after entering the password. The user's open
   packages and reservations are cancelled (this part is added in the steps that build
   packages and reservations).
5. **Admin**: cannot delete their own account.
6. **Map starting point**: Sarajevo, when no pin is set yet.

Already decided elsewhere: one Settings page with sections (03); the donator places the
pin by clicking on the map, with no address search (03); one pickup location per
donator (04); phone and pins are filled in here, not at signup (08).

## What each role can edit
| Field | Who | Rule |
|---|---|---|
| name | everyone | required, 2 to 80 characters |
| phone | everyone | optional; 6 to 20 characters: digits, spaces, + - ( ) |
| businessName | donators | required, at most 120 characters |
| closingTime | donators | a time of day in 24-hour form, such as 21:00 |
| address text | donators | optional, at most 200 characters; shown to others next to the pin |
| pickup pin | donators | a point on the map |
| organizationName | organizations | required, at most 120 characters |
| delivery address text | recipients | optional, at most 200 characters |
| delivery pin | recipients | a point on the map; needed before asking for delivery |

Cannot be changed by the user: email, role, citizen or organization, blocked.

## Details
- **API**: `PATCH /api/users/me` (profile fields of the user's own role),
  `PATCH /api/users/me/password`, `DELETE /api/users/me` (with the password).
- A request can only change the fields in the table above. Anything else in it, such
  as a role, is ignored.
- **Password change**: current password plus a new one that passes the signup rule.
  The user stays logged in. A wrong current password is reported under that field.
- **Delete**: a wrong password is reported under the field. On success the account is
  removed and the login cookie is cleared. The user's notifications are deleted with
  the account (see 13).
- **Pins**: sent and answered as latitude and longitude; stored in the form MongoDB
  uses for map searches.

- **Field names** in requests and answers: `name`, `phone`, `businessName`,
  `closingTime`, `address`, `pickupPin`, `organizationName`, `deliveryAddress`,
  `deliveryPin`. A pin is `{ latitude, longitude }`.
- A field that is not sent stays as it is. An empty phone or address removes the saved
  one. A pin can be moved but not removed.
- After a password change, other devices stay logged in until their login runs out
  (up to 7 days), because the login token holds only the user's id.

## Settings page (`/settings`)
Sections, top to bottom, each with its own Save button:
1. **Profile**: name, phone, and the email shown but not editable.
2. **Business** (donators): business name, closing time, address text, pickup pin on a map.
3. **Delivery address** (recipients): organization name for organizations, delivery
   address text, delivery pin on a map.
4. **Notifications** (not for the admin): the two switches of the user's role, built in
   step 8.3 (see 13).
5. **Password**: current password, new password.
6. **Delete account** (not for the admin): password, and a clear warning that it is
   permanent.

### Texts
| Section | Fields and hints | Button | After success |
|---|---|---|---|
| Profile | Name; Phone (hint "Optional"); Email (hint "Your email cannot be changed.") | Save | "Saved." |
| Business | Business name; Closing time; Address (hint "Optional. Shown next to your pin on the map.") | Save | "Saved." |
| Delivery address | Organization name (organizations); Delivery address (hint "Optional. Helps the volunteer find you.") | Save | "Saved." |
| Notifications | The two switches of the role, each with a hint (see 13) | Save | "Saved." |
| Password | Current password; New password (hint "At least 8 characters, with a number and a capital letter") | Change password | "Your password is changed." |
| Delete account | Warning "This permanently deletes your account. It cannot be undone."; Password | Delete my account | the user is logged out and taken to the homepage |

### Maps (step 4.3)
- The pickup pin is part of the Business section and the delivery pin part of the
  Delivery address section. The section's Save button saves the pin with the rest.
- Label: "Pickup location" for donators, "Delivery location" for recipients.
- Hint: "Click on the map to place the pin. Drag the pin to move it."
- With no pin yet, the map shows Sarajevo. With a pin, the map is centered on it.
- Map: Leaflet through React Leaflet, with the standard OpenStreetMap map and its
  credit line "© OpenStreetMap contributors", which is required.
- The pin is drawn in the brand orange, not Leaflet's default blue marker.
- Turning the mouse wheel over the map scrolls the page; zooming is done with the
  + and − buttons.

- Page title: "Settings".
- The "Delete my account" button is outlined in the error red. This is the one use of
  that colour outside error messages.

## Build order inside step 4
| Prompt | Builds |
|---|---|
| 4.1 | Server: edit profile, change password, delete account, with tests |
| 4.2 | Client: the Settings page with those forms, without the maps |
| 4.3 | Client: the map for the pickup pin and the delivery pin |
