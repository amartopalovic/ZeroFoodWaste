# 25 — Public Donate page

Status: built by a colleague as step 14, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

The visitor navigation omitted Donate and the route redirected visitors to login.
Navbar now shows Donate directly on desktop and beside Menu on small screens.
App exposes /donate. DonatePage explains both options to visitors and returns
them to Donate after authentication. Only signed-in users load packages, fund
details and receipts or submit payments. API permissions are unchanged.

The client build passed. In the signed-out browser, Donate beside Menu opened both options without a login redirect.
