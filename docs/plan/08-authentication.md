# 08 — Authentication

Status: decisions approved by Amar on 2026-12-16. The "Details" section holds
implementation details that follow from them and may be adjusted during the build.

## Approved decisions
1. **Password hashing**: the `bcryptjs` library (the bcrypt algorithm in plain
   JavaScript, no build step).
2. **Token and cookie**: `jsonwebtoken` creates and checks the JWT; `cookie-parser`
   lets Express read the cookie.
3. **Login length**: one token, valid for 7 days. No refresh token.
4. **Signup form**: name, email, password and role. Donators also give their business
   name. Recipients also choose citizen or organization (and give the organization
   name). Phone and map pins are filled in later, in Settings.
5. **After signup**: the user is logged in right away.
6. **Password rule**: at least 8 characters, with at least one number and one capital
   letter.
7. **Login attempts**: the `express-rate-limit` library slows down repeated attempts.

Already decided elsewhere: the JWT lives in an httpOnly cookie (01); nobody can sign up
as admin, the admin is created by a setup script (03); a blocked user cannot log in (05).

## Signup rules
| Field | Rule |
|---|---|
| name | required, 2 to 80 characters |
| email | required, valid address, stored in lower case, unique |
| password | at least 8 characters, one number, one capital letter (Č, Ć, Đ, Š, Ž count); at most 72 bytes, which is the limit of the bcrypt algorithm |
| role | donator, recipient or volunteer; never admin |
| businessName | required for donators, at most 120 characters |
| recipientType | citizen or organization, required for recipients |
| organizationName | required when recipientType is organization, at most 120 characters |

## Details
- **Token content**: only the user's id. Role and blocked state are read from the
  database on every request, so blocking a user takes effect immediately.
- **Cookie**: httpOnly, valid 7 days, sent only to this site, secure when the app runs
  in production.
- **Secret**: the JWT is signed with `JWT_SECRET` from `server/.env`.
- **Login errors**: a wrong email and a wrong password give the same message, so the
  answer does not reveal which accounts exist. A blocked account gets its own message.
- **Attempt limit**: 10 login attempts per 15 minutes from one address.
- **User data in answers**: never includes the password hash.
- **After login or signup** the client goes to the main page, `/packages`.
- **Protected pages**: `/packages`, `/dashboard`, `/settings`, `/notifications`. A
  logged-out visitor is sent to `/login` and returned afterwards.
- **Role links**: `/signup?role=donator`, `/signup?role=recipient`,
  `/signup?role=recipient&type=organization` and `/signup?role=volunteer` open the
  signup form with that choice preselected.
- **Admin setup script**: creates the admin from values in `server/.env`, once.

## Build order inside step 3
| Prompt | Builds |
|---|---|
| 3.1 | User model and the shared signup and login rules |
| 3.2 | Signup, login, logout and "current user" on the server, with the cookie and tests |
| 3.3 | Role and blocked checks, and the admin setup script |
| 3.4 | Login and signup pages on the client |
| 3.5 | Protected pages and the navbar for logged-in users |
