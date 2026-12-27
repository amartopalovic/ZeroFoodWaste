# 25 — Public Donate page

Status: built by the team as step 14. Reviewed on 2026-12-21 and accepted by the team
the same day, with the changes written in 27.

The visitor navigation omitted Donate and the route redirected visitors to login.
Navbar shows Donate as a solid orange button, the last item in the bar and in the
Menu (changed 2026-12-26, step 21; before, it was a link, and beside Menu on small
screens). See 29.
App exposes /donate. DonatePage explains both options to visitors and returns
them to Donate after authentication. Only signed-in users load packages, fund
details and receipts or submit payments. API permissions are unchanged.

The client build passed. In the signed-out browser, Donate beside Menu (its place at that time) opened both options without a login redirect.
