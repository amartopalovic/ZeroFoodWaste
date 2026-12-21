# 18 — Volunteer verification

Status: built by a colleague as step 13, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## Purpose

Open requests show a recipient’s map pin. Accepting a request also reveals contact
details and a pickup code. Only volunteers who have passed an administrator’s
in-person identity check can use these features.

## Workflow

1. A new or existing volunteer starts **unverified** when no review is recorded.
   This includes demo accounts, except the demo volunteer, which `demo-data` marks as
   verified (27). Review existing active assignments before rollout.
2. The volunteer checks the name and email on Dashboard and selects **Request
   verification**. The request uses their existing account and becomes **pending**.
3. In Dashboard → Users, filter by Volunteer. Check the person against their
   photo ID and confirm the account name and email in person. Select **Approve**
   and confirm the check, or **Reject**. A rejected volunteer may correct their
   name and apply again. No ID image or number is collected.
4. **Verified** volunteers can see requests, receive new request alerts, and
   manage deliveries. A pending or verified name is locked. Reject a pending
   application or suspend an approved account before correcting the name.
5. **Suspend delivery access** makes the volunteer **suspended**. Only an admin
   can reopen the review. The account must be approved again.

## Rules and limitations

- The app relies on the administrator to perform the check. It does not validate
  an ID automatically or perform a background check.
- Suspension reopens waiting deliveries, changes the code, and notifies the
  recipient. A collected package stays assigned, and the volunteer can still see
  that one delivery and mark it delivered, so that it is not stuck (decided by Amar on
  2026-12-21, built in step 18.2). Everything else stays blocked until approved again.
- The server checks access on each new request. An open volunteer page checks
  status every 30 seconds while active. Previously seen information cannot be
  recalled. Refresh the admin user list to see new requests.
- Use an isolated database for this copy. The original server configuration was
  copied with V1. Do not assume the two installations have independent data.

## Implementation

- Shared roles and the User model define the optional verification field.
  toUserAnswer returns the status to volunteers and the admin user list.
- POST /api/users/me/verification requests a review. PATCH
  /api/admin/users/:id/verification accepts approve, reject, suspend or reopen.
  Approval also requires checkedName to match the current account.
- verificationController and verificationService handle the requests and check
  transitions atomically. requireVerified protects delivery and reservation routes.
  The delivery, notification and user services handle claims, alerts and name edits.
- VolunteerVerification and VerificationReview appear in DashboardPage and
  UserRow. The auth and admin hooks carry status. PackagesPage, PackagePage and
  ForVolunteersPage explain or enforce the new access rules.

## Checks

The adminUsers and auth tests cover transitions, role restrictions, attempted
self-approval, blocked delivery endpoints, notification filtering and pickup code
rotation. The delivery, admin package, settings, notification, timed action and
demo tests use the corresponding account states.

All 820 tests in 18 files passed using a temporary MongoDB database. After adding
two more checks and updating the database return option, all 124 tests in the
two affected suites passed. Type checking, lint and the production client build
passed. Browser interactions were not tested.
