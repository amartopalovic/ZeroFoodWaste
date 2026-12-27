# 07 — Role pages (For businesses, For organizations, For volunteers)

Status: structure and texts approved by the team on 2026-12-16. Step 1 of "For volunteers"
was changed in step 13 and accepted on 2026-12-21 (18).

Three short public pages, each explaining the platform to one kind of user and ending
in a signup button for that role. Routes: `/for-businesses`, `/for-organizations`,
`/for-volunteers`.

## Shared structure
1. Eyebrow line (the page name).
2. Large title.
3. Intro paragraph.
4. Three steps, in the same style as "How it works" on the homepage.
5. One signup button, with the role preselected.

No claims about tax or marketing benefits appear on these pages.

## For businesses
- **Eyebrow**: For businesses
- **Title**: Turn surplus into support
- **Intro**: Bakeries, restaurants and shops end the day with good food left over.
  Offer it as a surprise package before closing, at a symbolic price or as a free
  donation.
- **Step 1**: Announce a package / Post it in a few seconds, 30–60 minutes before closing.
- **Step 2**: Someone reserves it / You prepare the package and mark it ready.
- **Step 3**: Hand it over / The recipient or a volunteer shows a pickup code and you
  confirm it.
- **Button**: Sign up as a business → `/signup?role=donator`

## For organizations
- **Eyebrow**: For organizations
- **Title**: Good food for the people you support
- **Intro**: Humanitarian organizations can reserve donated and discounted packages
  from local businesses for the people they care for.
- **Step 1**: Find packages nearby / See what local businesses are offering on the map.
- **Step 2**: Reserve with one click / Choose to collect it or ask for delivery.
- **Step 3**: Collect it or get it delivered / Show your pickup code at the location,
  or a volunteer brings it.
- **Button**: Sign up as an organization → `/signup?role=recipient&type=organization`

## For volunteers
- **Eyebrow**: For volunteers
- **Title**: Bring a package to someone who can't come
- **Intro**: Some people cannot reach the pickup location. As a volunteer, you pick up
  their package and bring it to their door.
- **Step 1**: Get verified / Request a review on your dashboard. Show your photo ID in
  person to an administrator to unlock the delivery map.
- **Step 2**: Accept one / You take one delivery at a time.
- **Step 3**: Pick up and deliver / Show the pickup code at the business, then bring
  the package.
- **Button**: Sign up as a volunteer → `/signup?role=volunteer`
