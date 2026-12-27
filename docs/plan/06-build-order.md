# 06 — Build order

Status: approved by the team on 2026-12-16. There is no time pressure: every step is
built, nothing is dropped. All thirteen steps, 0 to 12, were built and reviewed by
2026-12-18. Steps 13 to 17 were built by the team, reviewed on 2026-12-21 and committed
as built. Step 18 fixes what the review found (27). Step 19 brought the finished hero of
the homepage over from a team member's own folder (02). The details of each step are in
the other plan documents.

Each step is built through several small Claude Code prompts (one prompt = one small,
testable step) and reviewed here before the next one starts.

| # | Step | What exists when it is done |
|---|---|---|
| 0 | Scaffold and CLAUDE.md | Git repo; `client/` (Vite, React, TypeScript, Tailwind v4 with the palette, React Router, Mona Sans), `server/` (Express, TypeScript, the MVC folders), `shared/`; environment files; CLAUDE.md written from the plan documents |
| 1 | Homepage and public pages | Layout, Navbar, Footer, Button, Logo, Hero, How it works; then For businesses, For organizations, For volunteers |
| 2 | Server base | Configuration, Atlas connection, central error handling, a health check route, test setup |
| 3 | Authentication | User model; signup, login, logout, current user; JWT cookie; role and blocked checks; admin setup script; login tests. Client: login and signup pages, protected routes, navbar for logged-in users |
| 4 | Settings | Profile, password change, delete account; donator's business profile with the map pin; recipient's delivery pin |
| 5 | Packages and main page | Package model; post one or several; map with pins and the list; package details; donator's part of the dashboard |
| 6 | Reservations | Reserve with the limits, cancel, pickup code, status changes, status bar; recipient's part of the dashboard; tests for the reservation rules |
| 7 | Delivery | "I need delivery", open requests, accept, Delivered; volunteer's part of the dashboard |
| 8 | Notifications | Notifications created at each event; bell and list; preferences in Settings; repeated checks for updates |
| 9 | Timed actions | node-cron: expiry of unreserved packages and the 10-minute "no volunteer" notice |
| 10 | Password reset | Forgot and reset password with Nodemailer and a test inbox |
| 11 | Admin | Admin's part of the dashboard: users (edit, block), packages (edit, remove), statistics |
| 12 | Finish | Not-found page, loading, empty and error states, phone layout check, README with run instructions, demo data script (sample businesses and packages so the map is not empty at the demo) |
| 13 | Volunteer verification | The admin verifies volunteers in person; only verified volunteers see requests and deliver (18) |
| 14 | Donations | The Donate page, open to visitors: meal sponsorship, the volunteer support fund and simulated payments (19, 20, 21, 25) |
| 15 | Meal templates | A business saves and reuses meals in the announce form (22) |
| 16 | Nearby meals | "Use my location", the distance filter, Google Maps directions and the optional Google map (23) |
| 17 | Local launchers | Start and Stop files that run the site with a local database (24, 26) |
| 18 | Fixes after the review | The decisions of 2026-12-21 and the fixes that bring steps 13 to 17 back to the conventions (27) |
| 19 | Homepage hero | The decorations at both sides of the headline, wider letters on desktop and a headline that fits the first screen (02) |
| 20 | Hosting | The site and the API run as one web service on Render. The code was built on 2026-12-24 (20.1), and the site has been live since 2026-12-26. The README describes it |
| 21 | Navbar and deleting notifications | The orange Donate button, the logo that leads to the homepage, and deleting one or all notifications (29). Built and reviewed on 2026-12-26 |

## Why this order
- The homepage comes first because it sets the look every other page copies.
- Authentication comes before everything else on the server because every later
  feature depends on knowing who the user is and their role.
- Packages, then reservations, then delivery follow the life of a package, so each
  step can be tried by hand as soon as it is built.
- Notifications and timed actions come after the events they react to exist.

## Working rhythm
- After each step the team approves: a git commit, pushed to the public GitHub repo.
