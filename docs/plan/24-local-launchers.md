# 24 — Local launchers for Windows and macOS

Status: built by a colleague as step 17, outside this Project. Reviewed on 2026-12-21.
Amar decided the same day that the launchers for both systems stay, because the team
works on Windows and on macOS (27). Step 18.5 added the Windows files, removed the need
for a folder outside the repository and explained the launchers in the README.

## Usage
- **macOS**: double-click `Start ZeroFoodWaste.command`.
- **Windows**: double-click `Start ZeroFoodWaste.cmd`.

Leave the window of Start open. Visit http://127.0.0.1:5188 if the browser does not
open by itself. To stop the site, the background timer, the API and the database,
double-click `Stop ZeroFoodWaste` (`.command` or `.cmd`) in the same folder, or press
Enter in the Start window.

## How it works
- Both launchers run `windows.mjs` with Node and `tsx`. Despite its name, the file runs
  on both systems.
- It starts a local MongoDB on port 27179 with its data in `LocalData/`, the API on port
  3018 and the site on port 5188, all on 127.0.0.1.
- The database address comes from this process and overrides the one in `server/.env`,
  so the Atlas database is not touched.
- The site uses 127.0.0.1 so that its cookies stay apart from a site running on
  localhost.
- The first start creates the administrator and the demo data in `LocalData/`. Later
  starts reuse those files. Git ignores `/LocalData/`.
- Stop writes `LocalData/stop.request`, which the running Start notices within half a
  second. It stops only the site started from this folder.

## What it needs
- `npm install` at the root, because the launcher uses `tsx` and
  `mongodb-memory-server` from the server's development dependencies.
- `server/.env`, for the administrator's name, email and password and the other
  settings. Only the database address, the port and the website address are replaced.
- The MongoDB program (approved 2026-12-21): a folder `runtime` next to the project
  folder is used when it has one (`../runtime/mongod`, `..\runtime\mongod.exe` on
  Windows). Otherwise the launcher uses the MongoDB that the tests use, which
  `mongodb-memory-server` downloads once. The first line in the window says which one.
- When `LocalData/` was made by a MongoDB version that the current one cannot read, the
  start fails. The README says what to do: use that version through the `runtime`
  folder, or move `LocalData/` out of the project folder.

## Open points
- The Windows `.cmd` files were written on a Mac and have not been run on Windows yet.
- `windows.mjs` is outside the three workspaces, so ESLint does not check it. It is
  formatted with Prettier.

## Checks
- By the colleague: started and stopped twice with automatic browser opening disabled,
  with HTTP 200, a connected database and a clean exit on each run.
- In step 18.5, on Amar's Mac without a `runtime` folder: the launcher started with the
  tests' MongoDB (8.3.16) on the existing `LocalData/`, `/api/health` answered 200 with
  a connected database through the site and the API, and Stop ended it cleanly with the
  three ports free again.
