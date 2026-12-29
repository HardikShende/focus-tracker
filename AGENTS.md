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
- `tests/smoke.spec.js`: Playwright browser smoke coverage for timer, backup, and offline PWA flows.
- `tests/e2e-server.js`: tiny local HTTP server used by Playwright.
- `playwright.config.js`: Playwright test and local server configuration.

Use plain, descriptive JavaScript and short focused functions. Keep user-provided text out of `innerHTML`; build elements and assign `textContent` instead. Preserve existing features unless the task asks to change them.

## Direction: UPSC Prelims (v3)
The app is being rebuilt for UPSC Prelims aspirants. The home screen is the syllabus map: one tile per topic that lights up when studied and fades with time.
- Memory, suggestions and pace are pure functions in `core.js` (`getTopicMemory`, `buildSyllabusMap`, `pickNextTopics`, `getSyllabusPace`). The screen is `renderMap` in `syllabus.js`.
- The timer has two modes: Stopwatch and Pomodoro. A countdown is a Pomodoro with one round. Pomodoro is stored as `sequence` in code and saved data; keep that key.
- Rounds are blocks with no buttons on them. Tapping one makes the clock and pickers edit it; with nothing selected they edit every round.
- Progress opens with `getCoverageForecast` in `core.js`: topics started, and whether the current pace finishes before the revision weeks. Charts use one colour; subject colours appear only beside the subject's name.
- Mocks store the topics answered wrong in `weakTopicIds`. `getTopicMemory` dims those topics until they are studied again.
- The share image is the map, drawn by `renderMapShareCanvas` in `app.js`. Its printed address is `SHARE_ADDRESS` in `core.js`.
- Topic history comes from sessions that carry a `topicId`. Do not store a second copy of it.
- `officialExamDate` in `exam-packs.js` may only hold a date the exam body has announced.
- `/?view=focus` (or `syllabus`, `insights`, `settings`) opens a view directly.
- This replaces locked decision 4: a fresh install lands on the map, still with no onboarding wizard. Decision 3 (timed sessions stay honest) still holds; the visual decisions are open for redesign.

## Data and time
IndexedDB is the primary persistent store. `storage.js` migrates legacy `dft_*` localStorage data and falls back to localStorage when IndexedDB is unavailable. Route persistence through the storage client; do not add parallel storage paths. Timer elapsed time must come from `Date.now()` timestamps, not interval tick counts. Format session dates using the user's local calendar date, not UTC.

## Hosting and PWA
The app is intended to be hosted at the site root over HTTP(S). Service workers do not run from `file://`; opening `index.html` directly can show the app but does not provide PWA caching. The manifest and service worker use root-absolute URLs and root scope, so root hosting is required. When changing app-shell assets, update the service worker cache version in `sw.js`.

## Tests
Run unit and storage tests with `npm test` (Vitest only). Run browser smoke tests with `npm run test:e2e`; the Playwright config starts the local HTTP server automatically. Install the browser once with `npx playwright install chromium`. Add core logic and storage tests in `tests/focus-tracker.test.js`, and browser flow tests in `tests/smoke.spec.js`.

## Locked Product Decisions
1. **Logo / Brand:** Strictly lowercase `cadence` wordmark ONLY. Zero icons or geometric SVG marks.
2. **Study Consistency Heatmap:** Spaced circular dots ONLY (Cadence's visual signature). Never use GitHub-style rounded squares. Maintain locked month/column alignment, desktop 34-week proportions, and distinct 4-step contrast (`Rest`, `Light`, `Partial`, `Goal`).
3. **Timed vs. Offline Session Integrity:** Zero Edit (`✎`) buttons on timed sessions (delete only; timed entries are verified focus proof). Only offline sessions get an Edit (`✎`) button, and offline entries can never be converted to `Timed`.
4. **Zero First-Visit Onboarding Wizard:** Fresh installs must land directly on the Focus timer in Dark mode with no onboarding modal or overlay. Playwright Test 1 must enforce zero onboarding overlay.
5. **No Settings "Install App" Card:** Never place an "Install app / How to install" card inside Settings; keep only the deferred post-session install banner.
6. **Visual & Brand Discipline:** Dark mode default (Light mode supported), zero serif fonts, zero AI-slop gradients/badges, non-monetary Tally feedback link (`https://tally.so/r/2jkqp9`) with zero Pro/paid pricing copy.
