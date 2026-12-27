# 29 — Navbar changes and deleting notifications (step 21)

Status: decisions 1 to 6 approved by the team on 2026-12-26. 21.1 and 21.2 are built and
reviewed. The build order below tracks each prompt.

## Approved decisions
1. **Donate is a solid orange button**, the same as "Sign up". For visitors it stands
   right after "Sign up".
2. **Donate for logged-in users** is the same orange button at the end of the navbar,
   after "Log out", and no longer a link between Packages and Dashboard.
3. **On a phone** Donate is inside the Menu, after "Sign up". The small text link next
   to the Menu button is removed.
4. **The logo always leads to the homepage**, also for a logged-in user. This changes the
   decision of 2026-12-16 that it leads to `/packages` (08).
5. **The Menu button shows at 980px and below**, instead of 870px. Measured on
   2026-12-26: with the Donate button the visitor's navbar needs about 975px, and before
   the change "Log in" and "Sign up" already broke into two lines up to about 940px. The
   How it works steps switch to one column at the same width, as before.
6. **Notifications can be deleted** by every user, one at a time and all at once. Only
   "Delete all" asks first.

## What follows from the decisions
- For logged-in users on a phone, Donate is in the Menu after "Log out", the same order
  as on a computer.
- The package cards of the main page keep their own switch from three columns to two at
  870px, because only the navbar and the steps were to move. They have their own
  breakpoint for it, `--breakpoint-cards`.
- After logging in, the user still lands on `/packages`. Only the logo changes.
- The details of deleting notifications are in 13, and the two new routes in 05.

## Project folder
The current project, with every step so far, is the folder "Zero Food Waste V1" on
a team member's Mac (confirmed by the team on 2026-12-26). Step 21 is built there.

## Build order inside step 21
| Prompt | Builds | State |
|---|---|---|
| 21.1 | Client: the Donate button, the logo and the width of the Menu button | Built, reviewed and committed on 2026-12-26 (d3561c1) |
| 21.2 | Server and client: deleting one notification and all of them, with tests | Built and reviewed on 2026-12-26 |

## Review of 21.2
- All criteria are met. `QuestionButton` moved from `pages/packages/` to
  `components/ui/`, because a second page uses it now, as the folder rule says (01).
- Not checked: Safari, Firefox, real phones, a real screen reader, and the moved
  question button on the volunteer's delivery page.
- Known and left as it is (decided by the team on 2026-12-26): with a fast server,
  an accidental double-click on "Delete" also deletes the next notification, because the
  rows move up under the pointer.

## Review of 21.1
- All criteria are met, and nothing outside the prompt's scope was changed.
- Not checked: Safari, Firefox and real phones.
- Known small flaw, left as it is: with a scrollbar that takes 15px, the visitor's bar
  is about 6px too wide in a 981px window. It stays on one line and is fine a few pixels
  wider.
