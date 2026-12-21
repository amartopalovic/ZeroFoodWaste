# 22 — Reusable meal templates

Status: built by a colleague as step 15, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## How it works

1. A business with a pickup pin opens Dashboard → Announce a package.
2. Fill in the meal and choose Save as template. This does not publish anything.
3. Choose Use beside a saved title to fill the form. Review the time, price
   and quantity before selecting Announce.
4. Save with the same title to replace after confirmation. A different title
   creates another template. Delete removes the template only.

## Rules and implementation

- Templates store title, description, category, price type, price, quantity
  and local pickup time. The existing form calculates the next occurrence
  of that time on posting. No stale date, pickup code or reservation is saved.
- AnnounceSection uses useSubmitForm and shared package validation.
  The MealTemplate model has a unique owner and title index.
- The template controller, routes and service expose GET and POST /api/templates
  plus DELETE /api/templates/:id. Ownership comes from the authenticated account.
  Account deletion removes its templates.

## Checks

giving.test.ts checks role enforcement, quantity validation, updating a title,
owner isolation, deletion and saving without creating packages.

The full suite passed all 826 tests in 19 files. The four giving tests also passed separately. Type checking, lint and the client build passed. Browser interactions were not tested.
