# 02 — Homepage (rewrite of the prototype)

Status: plan approved by the team on 2026-12-16. Navbar text style gets its final check
on screen. The hero's side decorations and headline sizing were added on 2026-12-21
(step 19). The navbar's Donate button and the 980px width were approved on 2026-12-26
(step 21, 29).
Source: `ZeroFoodWaste/landing-hero.html` (plain HTML, one file). The rewritten page must
look the same as the prototype, plus the approved additions below. It is the visual
reference for every other page.

## Sections, top to bottom
1. **Navbar** — logo (fruit mark + wordmark), links, auth buttons, phone menu.
2. **Hero** — eyebrow "Surplus food, shared before closing"; three-line headline
   ZERO / FOOD / WASTE; paper-bag illustration; glowing planet; tagline
   "Surprise packages. Symbolic prices. Nothing wasted."
3. **How it works** — intro text, steps, call-to-action buttons.
4. **Footer** — new.

## Approved additions (not in the prototype)
- **Footer**: logo, links (How it works, For businesses, For organizations,
  For volunteers, Log in), copyright line. All three role pages are reachable from
  every page.
- **Third "How it works" step**: title "Can't get there?", text "A volunteer picks up
  the package and brings it to you."
- **How it works layout**: the intro on top, then the three steps in one full-width
  row, then the buttons. (The prototype had the intro on the left and two steps on
  the right.) At 980px and below the steps are in one column, the same point where
  the navbar switches to the Menu button.
- **Button text**: every button, large and small, uses the navbar button style:
  semibold, slightly condensed.
- **"Become a volunteer" button** next to "Reserve a package" and "Announce a package".
- **Login and signup buttons in the navbar.**
- **Better-looking navbar button text** (the team: the current button font does not
  look good).
- **Side decorations** (2026-12-21): fruit, leaves and sparks drawn at both sides of the
  headline, on desktop only, in the style of the bag. They drift slowly up and down,
  stand still with reduced motion, and are hidden from screen readers.
- **Headline sizing** (2026-12-21): on desktop the letters of the three lines are wider,
  and the headline's size also follows the height of the screen, so that the headline
  and the whole picture fit on the first screen below the navbar.

## Components
| Component | Contains | Reused on other pages |
|---|---|---|
| `Layout` | Navbar + page content + Footer | yes |
| `Navbar` | logo, links, auth buttons, phone menu (React state replaces the script) | yes |
| `Logo` | mark and wordmark SVGs, colour from the theme | yes |
| `Button` | primary and ghost variants, two sizes | yes |
| `Footer` | logo, links, copyright | yes |
| `Hero` | eyebrow, `SideDecorations`, `HeroHeadline`, `BagIllustration`, `Planet`, tagline | no |
| `HowItWorks` | intro, three steps, three buttons | no |
| `HomePage` | assembles Hero + HowItWorks | no |

## Logo (approved 2026-12-16)
The `Logo` component is built from the prototype's own drawing (the fruit mark and the
wordmark in `landing-hero.html`), so it takes its colours from the theme: mark in
ps-500, wordmark in ps-50. The files in `brand-assets/` have fixed colours and are not
used in the navbar; the icon file stays the favicon.

## Styling
- Tailwind classes for navbar, buttons, How it works, footer and all layout.
- Small custom CSS block only for the hero: the `--title` and `--planet` size variables,
  the per-line headline widths, the picture shadow and glow, the planet, and the
  `rise` / `twinkle` / `float` animations. Since 2026-12-21 also the variables for the
  space above and below the eyebrow.
- Keep from the prototype: phone layout at 720px and below, visible focus outline,
  reduced-motion rule (animations off), aria labels on logo, menu button and illustration.

## Navbar (approved 2026-12-16)
- **Contents**: links "How it works", "For businesses", "For organizations", then
  "Log in" (ghost button), "Sign up" (primary button) and, since 2026-12-26, "Donate"
  (primary button, the last one). "Reserve a package" leaves the navbar and stays in
  the How it works buttons. In the Menu panel the order is the same.
- **Text style**: links at 15px, medium weight; buttons at 15px, semibold, slightly
  condensed width to match the headline. The team confirms or adjusts it on screen
  after it is built.
- **Menu button** (changed 2026-12-26): the navbar switches to the Menu button at 980px
  and below, because its content needs about 975px to fit on one line with the Donate
  button. Everything else on the page, including the logo size, keeps the 720px phone
  layout.

## Open points (settled in the page-structure plan)
- Decided 2026-12-16: "Log in" leads to `/login`, "Sign up" to `/signup`; "Reserve a
  package" and "Announce a package" lead to signup with the Recipient or Donator role
  preselected; "Become a volunteer" leads to `/for-volunteers`.
- Decided 2026-12-16: "For businesses" and "For organizations" are short separate pages
  with a signup button for that role; a humanitarian organisation is a type of Recipient
  account (see 03 — Pages and features).
- Decided 2026-12-16: remove the word "verified" from the first step. The text becomes
  "...or as a free donation for humanitarian organizations and citizens."

## Acceptance criteria for the build
- Side by side with the prototype, hero and How it works look the same at desktop and
  phone widths.
- Palette comes from the Tailwind theme, not hard-coded colours (illustration gradients
  excepted).
- No CDN links; font loads from the npm package.
- Phone menu opens and closes and updates `aria-expanded`.
- Footer, third step and the three buttons are present.
