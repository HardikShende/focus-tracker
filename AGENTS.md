# AGENTS.md — Paperlamp

## Project
Paperlamp (formerly Cadence) is a vanilla JavaScript syllabus map, focus timer and session tracker. Internal `dft_*` keys and the `cadence_sync` channel keep their old names so saved data survives. Keep the app dependency-free: no frameworks, runtime packages, build step, CDNs, or ES modules. Write app code only in the existing project files; do not add or remove files without asking.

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
- `#timer-ring-shell` is a faint box in the subject's colour that holds the time and nothing else, and fills as you study. All words and buttons sit outside it, and it must not move when Start is pressed. `--clock-scale` (saved as `clockScale`, 70 to 140) resizes it.
- `#subject-popover` is the one place to pick subject, topic, Learn/Revise/Practice and a note. Nothing else goes on the idle timer: no suggestions, no offline logging, no countdown.
- UPSC Prelims is the only exam on offer. `exam-packs.js` still holds other packs for old data, but nothing in the interface may offer them.
- Background sound is removed for now. The saved `audioPrefs` setting stays so old backups still load.
- `state.timerMode` is only what the student picked. What is running decides the rest (`getActiveTimerMode`), so never set it from a session or break.
- A Pomodoro in progress is saved as `sequenceRun`; change it only through `setSequenceRun`. Each step starts when the one before it ended, not when the app noticed, so rounds that end during sleep or a closed tab are counted once.
- Open tabs share one timer: after a "timer" sync a tab shows what is stored. Timed session ids come from the start time, so two tabs cannot save the same session twice.
- Rounds are blocks with no buttons on them. Tapping one makes the clock and pickers edit it; with nothing selected they edit every round.
- Progress opens with `getCoverageForecast` in `core.js`: topics started, and whether the current pace finishes before the revision weeks. Then what to fix first, the last 7 days, and every day. Tapping a day in either chart opens `renderDayDetail`.
- Colour: the interface is ink on paper with no accent colour. The only colours are the eight subject colours (`--ink-*`, read as `--tile`), soft in both themes, always with the subject's name nearby.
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
1. **Name:** lowercase `paperlamp` wordmark, no logo mark beside it. The app icon is a "p" on a lit tile.
2. **Every day dots:** circular dots only, never rounded squares. Dot size is study time in four steps; colour is the subject studied most.
3. **Timed vs. offline sessions:** no Edit button on timed sessions (delete only; timed entries are verified focus proof). Offline sessions can be edited, and can never become timed.
4. **No onboarding wizard:** a fresh install lands on the map in light mode with no overlay. Playwright Test 1 enforces it.
5. **No "Install app" card in Settings:** keep only the deferred post-session install banner.
6. **Look:** light by default, dark supported. No serif fonts, gradients, badges or accent colour. The feedback link is `https://tally.so/r/2jkqp9`. No paid or Pro copy.
