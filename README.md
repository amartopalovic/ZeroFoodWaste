# ZeroFoodWaste

ZeroFoodWaste connects businesses with people in need through discounted or donated
surplus food. 30–60 minutes before closing, a business posts a "surprise package" at a
symbolic price or as a free donation. A recipient reserves it with one click and
collects it, or a volunteer delivers it. Volunteers are verified by the admin in person
before they can deliver.

It was built as a course project for web application development.

## Live site

The website runs at <https://zerofoodwaste-5r1m.onrender.com>, hosted on
[Render](https://render.com). It has been live since 26 December 2026.

- The first load can take about a minute, because the server goes to sleep when nobody
  uses it.
- Password reset emails are not sent on the live site. To try the password reset, run
  the project locally (see [Password reset emails](#password-reset-emails)).

## Roles

- **Donator**: a bakery, restaurant or shop that posts surprise packages and hands them over.
- **Recipient**: a citizen or an organization that reserves a package and collects it, or asks for delivery.
- **Volunteer**: once verified by the admin in person, collects a package at the business and delivers it to the recipient.
- **Admin**: verifies volunteers, sees the statistics, and manages users and packages.

## Added after the first version

- **Volunteer verification**: a volunteer asks for verification on the Dashboard. The
  admin checks their photo ID in person and approves them. Only a verified volunteer
  sees delivery requests and delivers.
- **Meal sponsorship**: on the Donate page, every logged-in user except the admin can
  pay the symbolic price of an available package, so that a recipient gets it for
  free. The sponsor is told when it is collected.
- **Volunteer support fund**: users give 1 to 1,000 KM to one shared fund. A verified
  volunteer claims 1 KM for each completed delivery.
- **Simulated payments**: sponsoring and giving are simulations with a receipt. No card
  details are asked for and no money changes hands. A sponsored package that expires or
  is cancelled before pickup is refunded.
- **Meal templates**: a business saves a meal in the announce form and uses it again
  later.
- **Nearby meals**: "Use my location" sorts the packages by distance and filters them by
  a radius. Every package links to Google Maps directions.

## Stack

TypeScript everywhere, in one npm workspace.

- **client/**: the website. React, Vite, React Router, Tailwind CSS, TanStack Query,
  React Hook Form, and Leaflet with OpenStreetMap for the maps. Optionally Google Maps
  for the map of the main page (see step 5 of [Setup](#setup)).
- **server/**: the API. Express, Mongoose (MongoDB), Zod, a login token (JWT) in an
  httpOnly cookie, bcryptjs, node-cron for the timed actions and Nodemailer for the
  emails. Tests with Vitest and Supertest.
- **shared/**: the rules for the form fields (Zod) and the types that the client and
  the server both use. It is the internal package `@zfw/shared`.
- **docs/plan/**: the full plan of the project: pages, data model, permissions, API and
  build order.

## What you need

- **Node 26** with npm 11
- **A MongoDB database**, such as a free [MongoDB Atlas](https://www.mongodb.com/atlas)
  cluster
- An internet connection: the maps load from OpenStreetMap, and without a mail server
  the emails go to an online test inbox (see [Password reset emails](#password-reset-emails))

## Setup

1. **Install** the packages of all three folders, at the root of the repository:

   ```sh
   npm install
   ```

2. **Create the settings file** from the example, at the root:

   ```sh
   cp server/.env.example server/.env
   ```

3. **Fill in `server/.env`.** Only the server reads it, and it checks every setting when
   it starts. It then names any setting that is missing or wrong. Never commit this file.

   | Setting | Must be filled in | What it is for |
   |---|---|---|
   | `MONGODB_URI` | Yes | The connection string of your MongoDB database, with the database name after the host, such as `mongodb+srv://USER:PASSWORD@HOST/zerofoodwaste` |
   | `JWT_SECRET` | Yes | Signs the login tokens. A random value of at least 32 characters. Create one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"` |
   | `NODE_ENV` | No, `development` when empty | `development`, `test` or `production` |
   | `PORT` | No, `3000` when empty | The port the server listens on. Keep `3000` in development: the website's development server forwards `/api` to that port. |
   | `WEBSITE_URL` | No, `http://localhost:5173` when empty | The address of the website. The links in emails start with it. |
   | `SMTP_HOST` | All five or none | The mail server's host, such as `smtp.example.com` |
   | `SMTP_PORT` | All five or none | Its port, usually `587` or `465` |
   | `SMTP_USER` | All five or none | The user for the mail server |
   | `SMTP_PASSWORD` | All five or none | Its password. Keep the quotes around it. |
   | `MAIL_FROM` | All five or none | The sender's address, such as `noreply@example.com` |
   | `ADMIN_NAME` | Only for `create-admin` | The admin's name, 2 to 80 characters |
   | `ADMIN_EMAIL` | Only for `create-admin` | The admin's email, used to log in |
   | `ADMIN_PASSWORD` | Only for `create-admin` | At least 8 characters, with a number and a capital letter. Keep the quotes around it: without them, everything after a `#` is ignored. |

   With the five mail settings empty, emails go to a test inbox (see
   [Password reset emails](#password-reset-emails)). With `NODE_ENV=production` the mail
   settings are needed: without them, no email can be sent.

4. **Create the admin account**, in the `server/` folder:

   ```sh
   cd server
   npm run create-admin
   ```

   It uses `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. If that email already has an
   account, nothing is changed. Everyone else signs up on the website.

5. **Optional: the Google map.** Without it, every map is Leaflet with OpenStreetMap,
   and the links to Google Maps directions still work. To show a Google map on the main
   page, copy the client's settings file from the example, at the root:

   ```sh
   cp client/.env.example client/.env.local
   ```

   Then set `VITE_GOOGLE_MAPS_API_KEY` in `client/.env.local` to a browser key for the
   Maps JavaScript API, from a Google Cloud project with billing turned on. Restrict the
   key to the website's addresses and to that API, because it ends up in the website's
   code. `VITE_GOOGLE_MAP_ID` is optional. Restart the client's development server after
   a change. Verified volunteers keep the Leaflet map, so that the delivery pins never
   reach Google. Never commit `client/.env.local`.

## Running it

Start the two development servers in two terminals, both at the root:

```sh
npm run dev:server
```

```sh
npm run dev:client
```

Then open <http://localhost:5173>. The server runs on port 3000 and restarts when its
code changes.

## Local launchers

The launchers start the whole website with a double-click, for trying it out or showing
it: a local database, the server with its background timer, and the website. They use
their own database in `LocalData/`, so the database of `server/.env` is not touched.

**Start**

- **macOS**: double-click `Start ZeroFoodWaste.command`.
- **Windows**: double-click `Start ZeroFoodWaste.cmd`.

Leave the window of Start open. The browser opens <http://127.0.0.1:5188> by itself;
open it by hand if it does not. When the start fails, the window stays open with the
error.

**Stop**

- **macOS**: double-click `Stop ZeroFoodWaste.command`.
- **Windows**: double-click `Stop ZeroFoodWaste.cmd`.

Or press Enter in the window of Start. Stop ends only the website started from the same
folder.

**What they need**

- `npm install` at the root, as in [Setup](#setup).
- `server/.env`, for the admin's name, email and password and the other settings. The
  launchers replace only the database address, the port and the website address.
- The ports 27179 (database), 3018 (server) and 5188 (website) free on 127.0.0.1.
- The MongoDB program. A `runtime` folder next to the project folder is used when it
  has one (`../runtime/mongod`, or `..\runtime\mongod.exe` on Windows). Otherwise the
  launchers use the MongoDB that the tests use: `mongodb-memory-server` downloads it once,
  so the first start without it needs an internet connection. The first line in the
  window says which one is used.

**The data**

The first start creates the admin and the [demo data](#demo-data) in `LocalData/`. Later
starts keep everything that was changed. Git ignores `LocalData/`, so it is never
committed and every teammate has their own.

**When `LocalData/` was made by another MongoDB version**

MongoDB refuses to open data files of a version it cannot read, and the start fails with
an error about the version or the data files. Then either:

- start with the MongoDB version that made the folder, by putting it in the `runtime`
  folder next to the project folder, or
- move `LocalData/` out of the project folder, so that Git does not see it. The next
  start creates a new one with the admin and the demo data. The old data stays in the
  moved folder.

## Commands

| Command | Run in | What it does |
|---|---|---|
| `npm run dev:server` | the root | Starts the server on port 3000 and restarts it on changes |
| `npm run dev:client` | the root | Starts the website's development server on port 5173 |
| `npm run lint` | the root | Checks the code of all three folders with ESLint |
| `npm run typecheck` | the root | Checks the TypeScript types of all three folders |
| `npm run test` | the root | Runs the server tests on an in-memory database |
| `npm run build` | `client/` | Checks the types and builds the website for production into `client/dist/` |
| `npm run create-admin` | `server/` | Creates the admin account from `server/.env` |
| `npm run demo-data` | `server/` | Fills the database of `server/.env` with the demo accounts and packages |
| `npm run remove-demo-data` | `server/` | Removes the demo accounts and packages from that database, and nothing else |

## Tests

The tests check the server's rules with Vitest and Supertest, on the Express app
without starting a real server. They run on a temporary MongoDB database in memory, which they
start themselves and empty after every test. The first run downloads the MongoDB
program for it.

The client has no tests of its own. The one exception is `server/tests/distance.test.ts`,
which checks the distance functions of `client/src/utils/distance.ts`.

The tests never touch the database of `server/.env`. If the database setting points
anywhere else than the in-memory database, they stop before running. They never send
an email either.

On 27 December 2026, all 941 tests in 22 files passed.

## Postman collection

[ZeroFoodWaste.postman_collection.json](docs/postman/ZeroFoodWaste.postman_collection.json)
has the main API requests, not all of them. To use it:

1. Start the website with the [local launcher](#local-launchers).
2. Import the file into Postman. The collection variable `baseUrl` is already set to
   `http://127.0.0.1:3018/api`.
3. Send the requests one by one. Copy the id of a new package into the collection
   variable `packageId`, and the id of a new reservation into `reservationId`.

The login token is kept in a cookie, so no Bearer token is needed.

Use the collection only with the local database, not with the live site.

## Demo data

To show the website with some life in it, run this in the `server/` folder:

```sh
npm run demo-data
```

It uses the database of `server/.env` and creates:

- six businesses around Sarajevo, each with a pin on the map
- three recipients and one volunteer, who is verified
- eight available packages, two of them identical
- a few packages in progress and finished, so that the dashboards and the statistics
  are not empty: one reserved for pickup, one waiting for a volunteer, one collected
  and one delivered

Every demo account has the password `DemoPass2026`:

| Email | Role |
|---|---|
| `business1@demo.zerofoodwaste.test` | Donator: Demo Pekara Baščaršija |
| `business2@demo.zerofoodwaste.test` | Donator: Demo Bistro Marijin Dvor |
| `business3@demo.zerofoodwaste.test` | Donator: Demo Market Grbavica |
| `business4@demo.zerofoodwaste.test` | Donator: Demo Slastičarna Koševo |
| `business5@demo.zerofoodwaste.test` | Donator: Demo Restoran Ilidža |
| `business6@demo.zerofoodwaste.test` | Donator: Demo Pekara Dobrinja |
| `recipient1@demo.zerofoodwaste.test` | Recipient, an organization, with a reservation for pickup |
| `recipient2@demo.zerofoodwaste.test` | Recipient, a citizen, with a reservation waiting for delivery |
| `recipient3@demo.zerofoodwaste.test` | Recipient, a citizen, with nothing reserved yet |
| `volunteer1@demo.zerofoodwaste.test` | Volunteer, verified |

`demo-data` marks the demo volunteer as verified each time it runs, so that the demo
deliveries work. A volunteer who signs up starts unverified: the admin verifies them in
Dashboard, Users, after checking their photo ID in person.

The packages' pickup deadlines are two to six hours after the command runs. After
its deadline a package leaves the main page, and two hours later it expires. So run
the command again shortly before a demo: it keeps the accounts and replaces the
packages with fresh ones.

The password is written here for anyone to read, so anyone who has this repository
can log in to the demo accounts. When you do not need them, remove them:

```sh
npm run remove-demo-data
```

It removes the demo accounts with their packages and notifications. What a demo account
still has open on a real business's package ends the way it does when an account is
deleted. Nothing else is touched. Each time `demo-data` runs, real volunteers are told
about the two demo delivery requests, and those notices stay.

## Password reset emails

"Forgot your password?" sends an email with a link to set a new password.

- **With the five mail settings filled in**, the email goes through that mail server.
- **With them empty**, the email goes to a throwaway test inbox from Nodemailer, where
  it reaches no real person. The server prints a line `Email to the test inbox:` with a
  link for each email. Open the link to read the email and use its reset link.

## Known limits

- A map pin cannot be placed with the keyboard.
- There is no limit on wrong pickup codes.
- Signup has no rate limit.
- The admin's search does not find "š" when "s" is typed.
- A reset link is checked when the new password is sent, not when it is opened.
- Other devices stay logged in for up to 7 days after a password change or reset.
- Changing the password in Settings does not cancel an open reset link.
- Payments are simulated: no money changes hands, and businesses and volunteers receive
  nothing real.

Not checked:

- Only Chrome was used: no Safari, Firefox, real phone or screen reader.
- The timed actions and the hours around midnight were not waited for.
- The Google map was not tried with a real key.
- The Windows launchers were not run on Windows yet.
- The pages added in steps 13 to 16 were not checked on a phone.

## Plan

The full plan of the project is in [docs/plan/](docs/plan/).
