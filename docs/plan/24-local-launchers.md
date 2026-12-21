# 24 — Local launchers for Windows and macOS

Status: built by a colleague as step 17, outside this Project. Reviewed on 2026-12-21.
Amar decided the same day that the launchers for both systems stay, because the team
works on Windows and on macOS (27). The points under "Open points" are fixed in step 18.5.

## Usage
- **macOS**: double-click `Start ZeroFoodWaste.command`.
- **Windows**: double-click `Start ZeroFoodWaste.cmd`.

Leave the terminal of Start open. Visit http://127.0.0.1:5188 if the browser does not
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
- The MongoDB server program in a folder `runtime` next to the project folder, outside
  the repository: `../runtime/mongod` on macOS, `..\runtime\mongod.exe` on Windows.
- `server/.env`, for the administrator's name, email and password and the other
  settings. Only the database address, the port and the website address are replaced.

## Open points (step 18.5)
- The repository holds only the macOS `.command` files. The Windows `.cmd` files are
  not in it yet.
- Nothing says where a teammate gets the `runtime` folder.
- `windows.mjs` is not formatted with Prettier and is outside the three workspaces, so
  ESLint does not check it.
- The README does not mention the launchers.

## Checks
By the colleague: started and stopped twice with automatic browser opening disabled,
with HTTP 200, a connected database and a clean exit on each run. On Amar's Mac the
launcher could not be started on 2026-12-21, because the `runtime` folder is missing.
