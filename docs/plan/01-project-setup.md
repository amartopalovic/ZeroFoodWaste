# 01 — Project setup (approved decisions)

Status: approved by the team on 2026-12-16. Change this document when a decision changes.
Google Maps, the launchers and the distance test were added on 2026-12-21 (23, 24, 27).

## Folder layout
Everything lives in one folder and one git repository: `ZeroFoodWaste/`.

```
ZeroFoodWaste/
  client/          React app (own package.json)
  server/          Express API (own package.json)
  shared/          Zod rules and TypeScript types used by both client and server
  brand-assets/    four brand SVG files (icon, wordmark, two logos)
  docs/plan/       copy of the plan documents, for Claude Code to read
  CLAUDE.md        rules for Claude Code, written in step 0.1
  windows.mjs      starts the site with a local database; run by the launchers (24)
  Start / Stop ZeroFoodWaste   launchers for macOS (.command) and Windows (.cmd)
```

## Frontend (client/)
- React + TypeScript, built with Vite.
- React Router for pages, installed from the start. Routes are written as components
  inside the app (declarative style); TanStack Query loads the data.
- Tailwind CSS v4 (latest 4.x at install time), added through its Vite plugin.
  The theme is defined in the main CSS file; there is no tailwind.config.js.
- Brand palette "pumpkin-spice" registered in the Tailwind theme:
  50 #fff0e5, 100 #ffe0cc, 200 #ffc299, 300 #ffa366, 400 #ff8533, 500 #ff6600,
  600 #cc5200, 700 #993d00, 800 #662900, 900 #331400, 950 #240e00.
- Font: Mona Sans variable, the version with the adjustable width axis, installed
  as an npm package (self-hosted, no CDN link).
- Styling rule: Tailwind classes for everything normal. A small custom CSS block is
  allowed only where Tailwind cannot express the effect cleanly (first case: the
  homepage hero).

## Client folders (approved 2026-12-16)
Rule: a component used by only one page lives in that page's folder under `pages/`.
A component used by several pages lives in `components/`.

```
client/src/
  components/
    layout/    Layout, Navbar, Footer
    ui/        small shared pieces: Button, Logo, Steps
  pages/
    home/      the homepage and its parts, including Hero.css
    role/      the three role pages and their shared RolePage
    (single-file pages sit directly in pages/)
  hooks/       shared React hooks
```

## Backend (server/)
- Express + TypeScript, MongoDB, JWT + bcrypt.
- MVC inside `src/`: models, controllers, routes, services, middleware, validators,
  config, utils, types. Controllers stay thin; business logic lives in services.
- Modern `import`/`export` modules, the same as the client.
- The `tsx` library runs the TypeScript files directly and restarts on changes.

## Libraries (approved 2026-12-16)
- **Database access**: Mongoose (schemas and models in `models/`).
- **Validation**: Zod (schemas in `validators/`).
- **Map**: Leaflet with OpenStreetMap tiles. Free, no account or API key.
- **Google Maps** (approved 2026-12-21): links to Google Maps directions, and the Maps
  JavaScript API for the map of the main page, loaded as a script only when
  `VITE_GOOGLE_MAPS_API_KEY` is set. Without a key every map is Leaflet. Details in 23.
- **Login session**: JWT stored in an httpOnly cookie, not in localStorage.
- **Live updates** (status bar, notifications): the page checks for updates every few
  seconds (polling). No Socket.IO.
- **Map in React**: React Leaflet (the React wrapper for Leaflet).
- **Email** (password reset only): Nodemailer sending to a test inbox during development.
- **Data loading in React**: TanStack Query, including the repeated checks for updates.
- **Forms**: React Hook Form with `@hookform/resolvers`, validated with the same Zod
  rules the backend uses.
- **Error colour**: one red named `danger` in the Tailwind theme, used for errors and,
  since step 11, for the buttons of actions that cannot be undone and the "Blocked"
  tag (16).
- **Position colour** (2026-12-21): one blue named `position` (#2563eb) in the Tailwind
  theme, used only for "you are here" on the maps.
- **File uploads**: none in the first version (no package photos).
- **Timed actions** (expiring unreserved packages, the 10-minute "no volunteer"
  notice): node-cron, a scheduler on the server that runs every minute.
- **Environment variables**: loaded from `server/.env` with Node's built-in support.
  No `dotenv` library.
- **Security headers**: the `helmet` library.
- **Authentication**: `bcryptjs` (password hashing), `jsonwebtoken` (JWT),
  `cookie-parser` (reading the cookie), `express-rate-limit` (limit on login attempts).
  Details in 08 — Authentication.
- **Tests**: Vitest, Supertest and `mongodb-memory-server` (the in-memory database).
  One exception (2026-12-21): `server/tests/distance.test.ts` tests the client's
  distance functions, because the client has no test setup. The launchers also use
  `mongodb-memory-server`, to run a local database (24).

## Environment (approved 2026-12-16)
- **Node**: version 26 (LTS), with npm 11. It is the default in new terminals.
- **Database**: MongoDB Atlas free cloud database. Nothing installed locally.
  The launchers start a local database instead, for the team on Windows and macOS (24).
- **Hosting**: the site and the API run as one web service on Render, at
  <https://zerofoodwaste-5r1m.onrender.com>. Decided on 2026-12-24 and live since
  2026-12-26.
- **Automated tests**: a small set of backend tests for login and the reservation
  rules, written with Vitest and Supertest against a temporary in-memory database, so
  tests never touch real data.
- **Demo data**: a script that fills the database with sample businesses and packages.

## Conventions (approved 2026-12-16)
- **Package manager**: npm.
- **Code checks and formatting**: ESLint and Prettier. Prettier style: no semicolons,
  single quotes (one config file at the repository root).
- **TypeScript version**: 6.0 in both apps, strict mode on.
- **Git**: a commit after every step the team approves, pushed to a public GitHub
  repo as a backup (`amartopalovic/ZeroFoodWaste`).

## Workspace (approved 2026-12-16)
- **npm workspaces**: a root package.json lists `client`, `server` and `shared`. One
  `npm install` at the root installs everything, with one lock file and one copy of Zod.
  `client/` and `server/` keep their own package.json.
- **`shared/`** is a small internal package that client and server import by name.
- **Client to server in development**: Vite forwards every `/api` request to the server
  on port 3000. No `cors` library.
