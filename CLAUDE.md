# ZeroFoodWaste

Course project for web application development. ZeroFoodWaste connects
businesses with people in need through discounted or donated surplus food.
30–60 minutes before closing, a business posts a "surprise package" at a
symbolic price or as a free donation. A recipient reserves it with one click
and collects it, or a volunteer delivers it.

Roles: Admin, Donator, Recipient (citizen or organization), Volunteer.

## The plan is the source of truth
The approved plan is in docs/plan/. Read the relevant document before working:
- 01-project-setup.md: folders, stack, libraries, environment, conventions
- 02-homepage.md: homepage rewrite from landing-hero.html
- 03-pages-and-features.md: pages, routes, features, status flow
- 04-data-model.md: collections and the rules they enforce
- 05-permissions-and-api.md: who can do what, all API endpoints
- 06-build-order.md: build steps 0 to 12
Never edit docs/plan/. If the plan and a prompt disagree, stop and ask.

## Stack
TypeScript everywhere, strict mode.
- client/: React, Vite, React Router, Tailwind CSS v4, TanStack Query,
  React Hook Form, React Leaflet with OpenStreetMap
- server/: Express, Mongoose (MongoDB Atlas), Zod, JWT in an httpOnly cookie,
  bcrypt, node-cron, Nodemailer; tests with Vitest and Supertest
- shared/: Zod rules and TypeScript types used by both client and server
Use only these libraries. Any other dependency needs my approval first.

## Structure
- client/, server/, shared/ at the root, each app with its own package.json.
- Server follows MVC inside server/src/: models, controllers, routes, services,
  middleware, validators, config, utils, types. Controllers stay thin;
  business logic lives in services.

## Styling
- Tailwind classes for everything normal. Custom CSS only where Tailwind
  cannot express an effect cleanly (first case: the homepage hero).
- Colors come from the Tailwind theme, never hard-coded. Brand palette
  "pumpkin-spice": 50 #fff0e5, 100 #ffe0cc, 200 #ffc299, 300 #ffa366,
  400 #ff8533, 500 #ff6600, 600 #cc5200, 700 #993d00, 800 #662900,
  900 #331400, 950 #240e00.
- Font: Mona Sans variable from its npm package. No CDN links.
- The app is dark and in English. The homepage is the visual reference for
  every other page.
- Brand SVG files are in the folder "brand-assets".

## Decision rule
Never make a meaningful decision for me. Stop and ask, with options and a
recommendation, for anything about: architecture, libraries or dependencies,
data model, API design, UI/UX, roles and permissions, or scope. Small details
(naming, file placement, formatting) follow the conventions already in the code.

## Working rules
- Do exactly what the prompt's scope says. Nothing listed as out of scope.
- Never commit or push on your own. Commit only when I say a step is approved.
- Secrets live in .env files, which are never committed and never printed.
  Keep .env.example up to date with the variable names only.
- npm is the package manager. ESLint and Prettier check and format the code.
- End every task with a summary of the files created or changed.

## Commands
Run inside client/:
- npm install: install the dependencies
- npm run dev: start the development server
- npm run build: type-check and build for production into client/dist/
- npm run lint: check the code with ESLint
- npm run format: format the code with Prettier
- npm run typecheck: check the TypeScript types only

Run inside server/:
- npm install: install the dependencies
- npm run dev: start the server on port 3000 and restart it on changes
- npm run start: start the server without watching for changes
- npm run lint: check the code with ESLint
- npm run format: format the code with Prettier
- npm run typecheck: check the TypeScript types only
