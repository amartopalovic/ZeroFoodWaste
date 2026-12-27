# 15 — Password reset

Status: decisions approved by the team on 2026-12-17. The "Details" sections hold
implementation details that follow from the decisions and may be adjusted during the
build.

## Approved decisions
1. **Where the emails go**: both ways. The server uses the mail settings from `.env`
   when they are filled in, and otherwise creates a throwaway test inbox by itself and
   prints a link to each email in its terminal.
2. **How long a reset link works**: one hour.
3. **Unknown email on the forgot page**: the answer is always "If an account with this
   email exists, we sent a link to reset the password.", so nobody can test which
   emails have accounts.
4. **After setting the new password**: the login page, with "Your password is changed.
   Log in with the new one."

Already decided elsewhere: the pages `/forgot-password` and `/reset-password/:token`
(03); the reset token is stored hashed, with an expiry (04); the routes
`POST /api/auth/forgot-password` and `POST /api/auth/reset-password` (05); emails are
sent with Nodemailer (01); the password rule of signup (08).

## Rules
- **Asking for a link**: anyone, with an email address. An account with that email gets
  an email with a link; any other address gets nothing. The answer is the same.
- **The link** holds a random token. Only its hash is stored, with the time it runs out,
  one hour later. A link works once. Asking for a new link cancels the older one.
- **Setting the password**: with a valid link and a new password that passes the signup
  rule. A link that is unknown, used or too old is refused with "This link is no
  longer valid. Ask for a new one."
- **Limit**: at most 5 requests for a link per 15 minutes from one address, like the
  login limit.
- After the change the old password no longer works. The user is not logged in by it.

## Details
- **Mail settings** in `server/.env`: the mail server's host, port, user and password,
  and the sender's address. All or none. Also the website's address, which the link in
  the email starts with; it is `http://localhost:5173` when not set.
- **The automatic test inbox** is used only when the mail settings are empty, and never
  in production. It is created when the first email is sent, and the server prints a
  link to view each email.
- **The email**: subject "Reset your Zero Food Waste password". Plain text:
  "Hello <name>," then "Use this link to set a new password for your Zero Food Waste
  account:", the link, and "The link works for one hour. If you did not ask for it, you
  can ignore this email."
- If the email cannot be sent, the failure is logged and the answer stays the same, so
  it does not reveal whether the account exists.
- Tests never send an email and never reach the network.
- **Names in `server/.env`**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` and
  `MAIL_FROM` for the mail settings, and `WEBSITE_URL` for the website's address. With
  only some of the five mail settings the server refuses to start and names the
  missing ones.
- **The automatic test inbox** is Ethereal, an outside service that comes with
  Nodemailer. An email there holds the account's name, its address and a working link,
  so it is for test accounts only.
- Emails come from "Zero Food Waste" with the sender's address.
- The answer is sent without waiting for the email, so that its timing does not reveal
  whether the account exists.
- **Over the limit**: "Too many requests for a link. Try again in 15 minutes."
- A blocked user can reset their password and stays blocked. Changing the password in
  Settings does not cancel an open reset link.
- Devices that are already logged in stay logged in until their login runs out (up to
  7 days), as after a password change in Settings.

## Pages (step 10.2)
- **Login page**: a link "Forgot your password?" under the form.
- **`/forgot-password`**: title "Forgot your password?", the text "Enter your email and
  we will send you a link to set a new password.", the field Email, the button
  "Send reset link". After sending, the form is replaced by the answer from decision 3.
  A link "Back to log in".
- **`/reset-password/:token`**: title "Set a new password", the field New password with
  the hint of signup, the button "Change password". A link that is no longer valid
  shows the server's message with a link "Ask for a new link" to `/forgot-password`.
- After success: the login page with "Your password is changed. Log in with the new
  one."
- Both pages are public and look like the login page. A logged-in user who opens them
  is sent to the main page, as on the login page.

## Build order inside step 10
| Prompt | Builds |
|---|---|
| 10.1 | Server: asking for a link, the email, setting the new password, with tests |
| 10.2 | Client: the two pages and the link on the login page |
