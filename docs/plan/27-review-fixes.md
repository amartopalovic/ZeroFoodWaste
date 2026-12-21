# 27 — Fixes after the review of steps 13 to 17 (step 18)

Status: decisions 1 to 8 approved by Amar on 2026-12-21. The points under "Open points"
are not decided. The build order is the working order; every prompt is approved on its
own. All six prompts of step 18 were built and reviewed on 2026-12-21.

## What happened
Steps 13 to 17 (documents 18 to 26) were built by a colleague in a copy of the project,
without this Project. On 2026-12-21 the work was reviewed here and by Claude Code: lint,
type check, the client build and all 828 tests in 20 files pass. It is committed as
built, as Steps 13.1 to 17.1, on top of Step 12.8. The checks ran on the final state
only, so the commits in between were not checked one by one. Step 18 fixes what the
review found.

## Approved decisions
| # | Subject | Decision |
|---|---|---|
| 1 | Google Maps | Approved as a new service. The embedded Google map of the main page stays, shown only when a key is set, with Leaflet as the default and the fallback. The directions links stay. |
| 2 | A volunteer who loses the verification while a package is In delivery | They can still see that one delivery and mark it Delivered, so that the package is not stuck. Everything else stays blocked. |
| 3 | The sponsor's notification | It gets its own switch, for every role except the admin. The admin gets no notifications, as in 13. |
| 4 | Editing a sponsored package | Blocked for everyone, also for the admin, because a price change after the payment makes the receipt wrong. This changes decision 10 of 16. |
| 5 | Who can sponsor a package | Every role except the admin. |
| 6 | The demo volunteer | `demo-data` marks volunteer1 as verified, so that the demo delivery of 17 works. |
| 7 | Launchers | The team works on Windows and on macOS, so the launchers for both systems stay in the repository and are documented (24). |
| 8 | The distance test | `server/tests/distance.test.ts` keeps testing the client's distance functions from the server tests, as a documented exception (01). |

## What follows from the decisions
- **Decision 1**: CLAUDE.md lists Google Maps in the stack. Its map rule becomes: every
  Leaflet map shows "© OpenStreetMap contributors", and the Google map shows Google's
  own credit. `client/.env.example` gets `VITE_GOOGLE_MAPS_API_KEY` and
  `VITE_GOOGLE_MAP_ID`. Verified volunteers keep the Leaflet map, so that private
  delivery pins never reach Google (23).
- **Decision 2**: a volunteer who is not verified and has a package In delivery gets
  that delivery from `GET /api/deliveries/mine` and can call
  `POST /api/reservations/:id/delivered` for it. Open requests, accepting, giving up,
  alerts about new requests and claims from the fund stay for verified volunteers only.
  The dashboard and the package's page show that one delivery. With nothing In
  delivery, "mine" answers with an empty list.
- **Decision 3**: the notification is written the same way as every other one, so a
  switch that is off creates no notification, and a blocked sponsor gets none. The
  switch is on for a new account, and Settings shows it as the third switch of the
  donator, the recipient and the volunteer. Its wording, approved on 2026-12-21:
  "Sponsored packages" with the hint "When a package you sponsored is collected."
- **Decision 5**: the server refuses a sponsorship by the admin, and the Donate page
  does not show the admin the "Sponsor a meal" part. The admin still sees the fund and
  every receipt.
- **Decision 6**: only `demo-data` sets the status. A volunteer who signs up still
  starts unverified.
- **Decision 7** (details approved 2026-12-21): the Windows `.cmd` files are written
  new, doing the same as the macOS ones. The launcher uses the `runtime` folder when it
  exists and otherwise the MongoDB that the tests download, so nothing outside the
  repository is needed (24).

## Fixes that follow the existing conventions
These need no decision. They bring the new code back to rules that were already
approved.
- **Answers**: `GET /api/templates` answers `{ templates }` and each template has `id`.
  `POST /api/donations` answers `{ receipt }`. `GET /api/donations` stays as it is,
  with named parts like the notifications list and the statistics (2026-12-21).
- **Validation**: the new Zod rules move to `shared/`, and the routes check the request
  bodies with `validateBody`.
- **Confirmations**: the browser's `window.confirm` boxes in the announce form and in
  the verification review are replaced by the in-page questions the app already uses.
  Their texts (approved 2026-12-21):
  - "Replace the saved template for Bread bag?" with "Yes, replace" and "Keep it"
  - "Delete the template for Bread bag?" with "Yes, delete" and "Keep it"
  - "Have you checked the photo ID of Amar T. in person and confirmed their account
    amar@example.com?" with "Yes, approve" and "Not yet"
  - "Suspend Amar T.? Deliveries they have not collected yet will be open again. A
    package they already collected can still be delivered." with "Yes, suspend" and
    "Keep"
- **Colours**: the "your position" marker uses theme colours, not hard-coded blue and
  white. One theme colour named `position` (#2563eb, a blue) is only for "you are
  here" on the maps, with its ring and text in ps-50 (approved 2026-12-21).
- **Small client fixes**: no `<main>` inside the one of Layout on the Donate page; the
  signup link on Donate and the links in the Google map's box do not reload the page.
- **The name lock**: an admin who edits the name of a pending or verified volunteer does
  not see the message written for the volunteer, but "Reject or suspend this
  volunteer's verification before changing the name." The lock is checked before a
  block, so a request that blocks and renames at once changes nothing.
- **Imports** follow the usual order, and `useAuth.ts` imports the type normally.
- **Tests** for the rules that have none:
  - Sponsorship: a sponsor who is the admin or blocked; the notification when a
    volunteer collects; a cancelled sponsored package is refunded; a collected one that
    the admin removes stays "Collected"; the admin sees every receipt; a free, reserved
    or expired package cannot be sponsored.
  - Fund: a claim from an empty fund; a claim for someone else's delivery.
  - Templates: a bad id; templates deleted with the account; a free template.
  - Verification: the check when a volunteer is suspended while accepting; the name
    lock while pending; approving a blocked volunteer; a suspended volunteer with a
    collected package.

## Open points
1. **The admin and the fund**: as built, the admin can contribute to the volunteer
   fund. Decision 5 covers sponsoring only.
2. **The Windows launchers** were written on a Mac in step 18.5 and have not been run
   on Windows yet (24).
3. **The client changes of step 18.4** have not been checked in a browser yet.

## Build order inside step 18
| Prompt | Builds |
|---|---|
| 18.1 | Server: sponsoring by the admin is refused; the sponsor's notification with its switch, which Settings shows at once; the missing sponsorship tests. Built and reviewed on 2026-12-21 |
| 18.2 | Server: finishing a collected delivery without the verification; the verified demo volunteer; the admin's name-lock message; the missing verification tests. Built and reviewed on 2026-12-21 |
| 18.3 | Server and client: the answers and the validation of templates, donations and the verification review; the missing fund and template tests. Built and reviewed on 2026-12-21 |
| 18.4 | Client: the in-page questions; the theme colours; the small client fixes; no "Sponsor a meal" for the admin; the delivery of a volunteer who is no longer verified. Built and reviewed on 2026-12-21, not yet checked in a browser |
| 18.5 | The launchers for Windows and macOS, and what they need. Built and reviewed on 2026-12-21; the Windows files are not yet run on Windows |
| 18.6 | CLAUDE.md, the README and `client/.env.example`. Built and reviewed on 2026-12-21 |
