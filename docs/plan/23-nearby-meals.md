# 23 — Nearby meals and Google Maps

Status: built by a colleague as step 16, outside this Project. Reviewed on
2026-12-21 and accepted by Amar the same day, with the changes written in 27.

## Finding food

On Packages, choose Use my location and allow the browser to locate the device.
The map marks the current position. Cards show distance and sort nearest first.
Choose 500 m, 1, 2, 5, 10, 20 or 50 km. Any distance keeps the nearest-first
order. Clear location removes the marker and restores deadline order. The
filters stand above the map, with a line such as "8 of 12 packages · Nearest first".

Category and free-only filters apply alongside the distance limit, including
sponsored meals. Cards and pins use the same available packages. Existing
reservation eligibility rules still apply at checkout. Delivery requests are
separate and the meal radius does not restrict them.

## Location and privacy

The browser requests a single fix on demand over HTTPS or localhost. Update
location requests another fix. Denial and timeout leave browsing available.
The coordinate stays in page state and is not saved to the account. The map
provider renders the selected area. Google directions links include only the
pickup destination. The distance is a straight-line estimate calculated with
the haversine formula, independent of walking or driving routes.

## Map configuration

Google Maps was approved as a service by Amar on 2026-12-21 (27). The two variables
below are added to `client/.env.example` in step 18.6.

Google Maps directions work without a site API key. The embedded pickup map
uses OpenStreetMap by default. To enable the Google map, create a browser key
for Maps JavaScript API in a billing-enabled Google Cloud project. Restrict it
to the app's websites and that API. Set VITE_GOOGLE_MAPS_API_KEY in
client/.env.local and optionally VITE_GOOGLE_MAP_ID. Restart Vite or rebuild.
Browser keys appear in the client bundle. The demo map ID is for testing.

The map falls back to Leaflet if the script or authentication fails. Verified
volunteers keep the existing delivery map so private delivery pins are not sent
to the Google pickup map.

## Files and checks

PackagesPage and LocationFilter manage the location and combined filters.
GooglePickupMap and PackagesMap render the pickup points. groupPackages keeps
different pickup coordinates separate. PackageCard and PackagePage link to
directions. client/src/utils/distance.ts contains distance and sorting functions.

Both tests in server/tests/distance.test.ts passed, covering known distances,
the date line, exact radius boundary, sorting, no location and directions.
Browser location permission and a live Google Maps key were not tested.
Workspace type checks, lint and the production client build passed.
