# AGENTS.md — Daily Focus Tracker

## Project
Cadence is a vanilla JavaScript focus timer and session tracker. Keep the app dependency-free: no frameworks, runtime packages, build step, CDNs, or ES modules. Write app code only in the existing project files; do not add or remove files without asking.

## Main files
- `index.html`: app structure, dialogs, and script loading.
- `style.css`: responsive dark/light theme and layout.
- `app.js`: UI state, rendering, browser events, timer interaction, and app startup.
- `core.js`: reusable timer, date, validation, statistics, and backup logic.
- `storage.js`: IndexedDB storage, one-time legacy localStorage migration, and localStorage fallback.
- `sw.js`: hosted app-shell and static-asset caching.
- `tests/focus-tracker.test.js`: Vitest coverage for core logic and storage.

Use plain, descriptive JavaScript and short focused functions. Keep user-provided text out of `innerHTML`; build elements and assign `textContent` instead. Preserve existing features unless the task asks to change them.

## Data and time
IndexedDB is the primary persistent store. `storage.js` migrates legacy `dft_*` localStorage data and falls back to localStorage when IndexedDB is unavailable. Route persistence through the storage client; do not add parallel storage paths. Timer elapsed time must come from `Date.now()` timestamps, not interval tick counts. Format session dates using the user's local calendar date, not UTC.

## Hosting and PWA
The app is intended to be hosted at the site root over HTTP(S). Service workers do not run from `file://`; opening `index.html` directly can show the app but does not provide PWA caching. The manifest and service worker use root-absolute URLs and root scope, so root hosting is required. When changing app-shell assets, update the service worker cache version in `sw.js`.

## Tests
Run the existing suite with `npm test` (equivalent to `npx vitest run`). Add or update tests in `tests/focus-tracker.test.js` for pure core logic and storage behavior. The suite does not replace browser checks for UI, install, or offline behavior.
