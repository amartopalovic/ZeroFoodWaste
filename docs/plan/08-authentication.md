# 08 — Authentication

Status: decisions approved by the team on 2026-12-16. The "Details" section holds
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

## Login and signup pages (approved 2026-12-16)
- **Layout**: the form sits in a narrow centered column inside the normal page, with
  the navbar and footer.
- **Role choice at signup**: three large selectable cards. Recipients then choose
  citizen or organization.
- **Form library add-on**: `@hookform/resolvers`, so React Hook Form uses the shared
  Zod rules directly.
- **Error colour**: one red in the theme, named `danger`, used only for errors.
  Starting value #ff5c5c, judged on screen.

### Login page (`/login`)
- Title: "Log in"
- Fields: Email, Password
- Button: "Log in"
- Below: "No account yet? Sign up"

### Signup page (`/signup`)
- Title: "Create your account"
- Role cards, under the question "What brings you here?":
  | Card title | Card text | Role |
  |---|---|---|
  | I have surplus food | For bakeries, restaurants and shops | donator |
  | I need food | For citizens and humanitarian organizations | recipient |
  | I want to deliver | For volunteers | volunteer |
- Recipients choose: "Citizen" or "Organization".
- Fields: Name, Email, Password (hint: "At least 8 characters, with a number and a
  capital letter"), Business name (donators), Organization name (organizations).
- Button: "Create account"
- Below: "Already have an account? Log in"

### Behaviour
- The form shows the shared rules' messages under each field before anything is sent.
- Server answers are shown too: a taken email under the email field, a wrong login
  and the attempt limit above the form.
- A "Show" / "Hide" control on the password field.
- The button is disabled while the request is running.
- Someone already logged in who opens `/login` or `/signup` is sent to `/packages`.
- The three role cards are stacked one under another, because the column is narrow.
- Question above the Citizen / Organization choice: "Who are you signing up as?"
- When the server cannot be reached: "The server cannot be reached. Check your
  connection and try again."
- When an error has no message of its own: "Something went wrong. Try again in a moment."

## Logged-in navbar and protected pages (approved 2026-12-16)
- **Navbar when logged in**: the links Packages, Dashboard and Settings, then the
  user's name, a "Log out" button and, since 2026-12-26, a solid orange "Donate" button
  as the last item (29), all visible in a row. No dropdown menu. On narrow screens the
  same items are in the Menu panel.
- **Marketing links** ("How it works", "For businesses", "For organizations") are
  hidden when logged in.
- **The logo** leads to the homepage for everyone (changed 2026-12-26; before, it led a
  logged-in user to `/packages`).
- **Homepage** stays visible to a logged-in user who opens it.
- **Footer**: the "Log in" link is hidden when logged in.
- **Protected pages**: a logged-out visitor is sent to `/login` and, after logging in,
  returned to the page they wanted. Only addresses inside this site are accepted as
  the return address.
- **Log out** leads to the homepage.
- **Blocked account**: treated as logged out; the login page shows the blocked message.
- The notification bell joins the navbar in step 8.

## Build order inside step 3
| Prompt | Builds |
|---|---|
| 3.1 | User model and the shared signup and login rules |
| 3.2 | Signup, login, logout and "current user" on the server, with the cookie and tests |
| 3.3 | Role and blocked checks, and the admin setup script |
| 3.4 | Login and signup pages on the client |
| 3.5 | Protected pages and the navbar for logged-in users |
