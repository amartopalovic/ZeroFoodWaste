# ZeroFoodWaste

Course project for web application development. ZeroFoodWaste connects
businesses with people in need through discounted or donated surplus food.
30–60 minutes before closing, a business posts a "surprise package" at a
symbolic price or as a free donation. A recipient reserves it with one click
and collects it, or a volunteer delivers it. A volunteer delivers only after the
admin has verified them in person. Users can also sponsor a package or support the
volunteer fund through simulated payments; no real money changes hands.

Roles: Admin, Donator, Recipient (citizen or organization), Volunteer.

## The plan is the source of truth
The approved plan is in docs/plan/. Read the relevant document before working:
- 01-project-setup.md: folders, stack, libraries, environment, conventions
- 02-homepage.md: homepage rewrite from the original prototype
- 03-pages-and-features.md: pages, routes, features, status flow
- 04-data-model.md: collections and the rules they enforce
- 05-permissions-and-api.md: who can do what, all API endpoints
- 06-build-order.md: build steps 0 to 19
- 07-role-pages.md: structure and texts of the three role pages
- 08-authentication.md: signup and login rules, cookie, build order of step 3
- 09-settings.md: what each role can edit, the Settings page, build order of step 4
- 10-packages.md: package fields and rules, the main page, build order of step 5
- 11-reservations.md: reservation rules, who sees what, build order of step 6
- 12-delivery.md: delivery rules, who sees what, build order of step 7
- 13-notifications.md: who is told what, the texts, the switches, build order of step 8
- 14-timed-actions.md: expiry, the 10-minute notice, build order of step 9
- 15-password-reset.md: reset rules, the email, the two pages, build order of step 10
- 16-admin.md: the admin's rules, lists, texts, build order of step 11
- 17-finish.md: the not-found page, demo data, leftovers, README, build order of
  step 12
- 18-volunteer-verification.md: the admin's in-person check before a volunteer
  delivers, built as step 13
- 19-meal-sponsorship.md: sponsoring a package through a simulated payment, built as
  step 14
- 20-volunteer-support.md: the volunteer support fund and the credit per delivery,
  built as step 14
- 21-payments.md: the simulated payments and what real ones would need, built as
  step 14
- 22-meal-templates.md: saved meals in the announce form, built as step 15
- 23-nearby-meals.md: the location filter, Google Maps directions and the optional
  Google map, built as step 16
- 24-local-launchers.md: the Start and Stop files that run the site with a local
  database, built as step 17
- 25-public-donate.md: the Donate page for visitors, built as step 14
- 26-local-demo-data.md: the extra accounts and meals of the local database, built
  as step 17
- 27-review-fixes.md: the decisions and fixes after the review of steps 13 to 17,
  build order of step 18
Never edit docs/plan/. If the plan and a prompt disagree, stop and ask.

## Stack
TypeScript everywhere, strict mode.
- client/: React, Vite, React Router, Tailwind CSS v4, TanStack Query,
  React Hook Form with @hookform/resolvers, leaflet and react-leaflet with
  OpenStreetMap. Google Maps as links to directions, and as the Maps JavaScript API
  for the map of the main page, loaded as a script only when
  VITE_GOOGLE_MAPS_API_KEY is set. There is no npm package for it.
- server/: Express, helmet, Mongoose (MongoDB Atlas), Zod, JWT in an httpOnly
  cookie (jsonwebtoken, cookie-parser), bcryptjs, express-rate-limit, node-cron,
  Nodemailer; tests with Vitest and Supertest
- shared/: Zod rules and TypeScript types used by both client and server
Use only these libraries. Any other dependency needs my approval first.

## Structure
- npm workspace: the root package.json lists client/, server/ and shared/, each
  with its own package.json. One node_modules install and one package-lock.json,
  both at the root.
- shared/ is the internal package @zfw/shared. Client and server import it by
  that name. It is used as TypeScript source, with no build step.
- In development, Vite forwards every request starting with /api to the server
  on port 3000.
- windows.mjs and the Start and Stop ZeroFoodWaste files (.command for macOS, .cmd
  for Windows) run the site with a local database (docs/plan/24). They are outside
  the three workspaces, so ESLint does not check them.
- Client folders inside client/src/: a component used by only one page lives in
  that page's folder under pages/; a component used by several pages lives in
  components/.
  - components/layout/: Layout, Navbar, Footer
  - components/ui/: small shared pieces (Button, Logo, Steps)
  - pages/home/: the homepage and its parts, including Hero.css
  - pages/role/: the three role pages and their shared RolePage
  - pages/auth/: the login and signup pages and their shared parts
  - pages/settings/: the Settings page, its sections and their shared parts
  - pages/packages/: the main page with the map and the list of packages
  - pages/dashboard/: the dashboard, with its content by role
  - pages/notifications/: the list of notifications
  - pages/: pages made of a single file
  - hooks/: shared React hooks
  - utils/: shared code without React, such as api.ts, which talks to the server
- Server follows MVC inside server/src/: models, controllers, routes, services,
  middleware, validators, config, utils, types. Controllers stay thin;
  business logic lives in services.

## Server conventions
- Configuration comes only from server/src/config/config.ts, which loads
  server/.env and checks it with Zod at startup. Nothing else reads process.env.
- Expected errors are thrown as AppError (server/src/utils/AppError.ts) with an
  HTTP status code and a message. Controllers never build error answers.
- The central errorHandler middleware answers every error as JSON:
  {"message": "..."}. Zod validation errors answer 400 and add
  "errors": [{"field": "...", "message": "..."}]. Unexpected errors are logged,
  answer 500 and never show internal details.
- A request body is checked in the route with validateBody
  (server/src/validators/validateBody.ts) and a rule from @zfw/shared, and the
  service receives the cleaned data. Only a rule that depends on the user is built
  later, as validateProfile and the admin's edit do.
- An answer is wrapped by name, such as { packages } or { user }. Its entries have
  `id`, never `_id`, and go through a to...Answer function in server/src/utils/.

## Authentication
- Login sets an httpOnly cookie with a JWT that holds only the user's id.
- A route that needs a logged-in user puts the requireAuth middleware
  (server/src/middleware/requireAuth.ts) before its controller. It loads the user
  from the database on every request and answers 401 when nobody is logged in
  and 403 when the user is blocked.
- The controller gets that user with getCurrentUser(req), from the same file.
- A route for certain roles only adds requireRole
  (server/src/middleware/requireRole.ts) right after requireAuth, for example
  requireAuth, requireRole('donator', 'admin'). Any other role gets 403.
- A route only for verified volunteers adds requireVerified
  (server/src/middleware/requireVerified.ts) after requireRole('volunteer').
  "My deliveries" (GET /api/deliveries/mine) and "delivered"
  (POST /api/reservations/:id/delivered) do not use it, because the service lets a
  volunteer who is no longer verified finish a package In delivery.
- A user in an answer always goes through toUserAnswer
  (server/src/utils/toUserAnswer.ts), as {"user": {...}}.
- On the client, a page for logged-in users only is placed inside ProtectedRoute in
  client/src/App.tsx.

## Testing
- Server tests live in server/tests/ and use Vitest and Supertest on the Express
  app, without starting a real server.
- Tests use only the temporary in-memory database, never the real one. The setup
  in server/tests/setup/ starts it, stops the run if the configuration points to
  any other database, and empties it after every test.
- Every new server feature comes with tests for its rules.
- The client has no tests. The one exception is server/tests/distance.test.ts,
  which tests client/src/utils/distance.ts.

## Styling
- Tailwind classes for everything normal. Custom CSS only where Tailwind
  cannot express an effect cleanly (first case: the homepage hero).
- Colors come from the Tailwind theme, never hard-coded. Brand palette
  "pumpkin-spice": 50 #fff0e5, 100 #ffe0cc, 200 #ffc299, 300 #ffa366,
  400 #ff8533, 500 #ff6600, 600 #cc5200, 700 #993d00, 800 #662900,
  900 #331400, 950 #240e00.
- Two more theme colours: `danger` only for errors and for actions that cannot be
  undone, and `position` only for "you are here" on the maps.
- Font: Mona Sans variable from its npm package. No CDN links.
- The app is dark and in English. The homepage is the visual reference for
  every other page.
- Every Leaflet map shows the credit "© OpenStreetMap contributors". The Google map
  shows Google's own credit.
- Map components are loaded with lazy(), only where they are shown, so that other
  pages do not download Leaflet.
- Brand SVG files are in the folder "brand-assets".
- A question before an action uses components/ui/CancelQuestion.tsx, in the place of
  the button that was pressed, never window.confirm.

## Decision rule
Never make a meaningful decision for me. Stop and ask, with options and a
recommendation, for anything about: architecture, libraries or dependencies,
data model, API design, UI/UX, roles and permissions, or scope. Small details
(naming, file placement, formatting) follow the conventions already in the code.

## Working rules
- Do exactly what the prompt's scope says. Nothing listed as out of scope.
- Never commit or push on your own. Commit only when I say a step is approved.
- Secrets live in .env files, which are never committed and never printed.
  There is a .env.example for the server (server/.env.example) and for the client
  (client/.env.example). Keep both up to date with the variable names and safe
  example values, never real secrets.
- npm is the package manager. ESLint and Prettier check and format the code.
- End every task with a summary of the files created or changed.

## Commands
Run at the repository root:
- npm install: install the dependencies of all three packages (only run it here)
- npm run dev:client: start the client development server
- npm run dev:server: start the server on port 3000 and restart it on changes
- npm run lint: check the code of all three packages with ESLint
- npm run typecheck: check the TypeScript types of all three packages
- npm run test: run the server tests

The launchers (Start and Stop ZeroFoodWaste) are not npm commands: see "Local
launchers" in README.md.

Run inside client/:
- npm run dev: start the development server
- npm run build: type-check and build for production into client/dist/
- npm run lint: check the code with ESLint
- npm run format: format the code with Prettier
- npm run typecheck: check the TypeScript types only

Run inside server/:
- npm run dev: start the server on port 3000 and restart it on changes
- npm run start: start the server without watching for changes
- npm run create-admin: create the admin account from ADMIN_NAME, ADMIN_EMAIL and
  ADMIN_PASSWORD in server/.env; if the email already has an account, change nothing
- npm run demo-data: fill the database of server/.env with the demo accounts and
  packages; if they already exist, keep the accounts and replace the packages
- npm run remove-demo-data: remove the demo accounts and packages from the database of
  server/.env, and nothing else
- npm run lint: check the code with ESLint
- npm run format: format the code with Prettier
- npm run typecheck: check the TypeScript types only
- npm run test: run the tests with the in-memory database

Run inside shared/:
- npm run lint: check the code with ESLint
- npm run format: format the code with Prettier
- npm run typecheck: check the TypeScript types only
