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
The app is being rebuilt for UPSC Prelims aspirants. The home screen is the syllabus map with today's plan beside it: one tile per topic that fills up with the hours studied and fades with time.
- Memory, suggestions and pace are pure functions in `core.js` (`getTopicMemory`, `buildSyllabusMap`, `getTopicsToRevise`, `getSyllabusPace`). The screen is `renderMap` in `syllabus.js`.
- The map's right side is the student's own plan (`fillDay` in `syllabus.js`): seven days and one list for the chosen day: the newspaper, what is planned, then at most three faded topics as suggestions (`getTopicsToRevise`). This is the only place for revision; there is no separate revision queue any more. Old `revisionQueue` items still load, show in that list and can be marked or removed there. The app adds to the plan only when "Plan my week for me" is tapped (`fillPlanWeek`), and Undo takes it back. It plans two or three subjects a day, in days of about the same length. That is the strong button of an empty day; once the daily goal is reached the day says so instead.
- "How many hours can you study a day?" is asked once, inline on the map (`isGoalAsked`). The daily goal is the one answer: `setDailyGoal` scales the weekly hours (`labelTargets`) with it, and the app speaks of pace in hours a day (`getHoursPerDay`).
- Current Affairs is a daily habit (`isDailySubject`): its hours count in no total, pace or forecast. The newspaper is one tick a day (`planner.news.days`), and `fillPlanWeek` leaves its time free. It can be switched off in Profile.
- Once a week the map suggests saving a copy (`isBackupDue`). On touch devices `saveCopy` shares a .txt file through the share sheet, because phones do not share .json; elsewhere it downloads. Both restore.
- The plan is the `planner` setting: `items` (a topic or a whole subject on a day, once, daily or weekly), `reminder` and `remindedAt`. Whether an item is done is never stored; `getDayPlan` works it out from that day's sessions. Change it only through `savePlanner`.
- Reminders (`checkReminder`) need the app open in some tab, because there is no server. Say so wherever they are offered. They never interrupt a running session.
- Subjects are added, renamed and removed under "Edit subjects" on the map. Removing one hides its topics and keeps its sessions.
- The timer has two modes: Stopwatch and Pomodoro. A countdown is a Pomodoro with one round. Pomodoro is stored as `sequence` in code and saved data; keep that key.
- Every page follows the map: same left and right edge (1280px wide, 32px padding), a wide left side with a 300px right side, one big number on top, 4px corners, no cards. Text is 12, 14, 16, 22 or the big number. A browser test checks this.
- `#timer-ring-shell` is the clock: one big map tile in the subject's colour that holds the time and nothing else, and fills as you study. All words and buttons sit outside it, and it must not move when Start is pressed. When a session ends it lights up fully. `--clock-scale` (saved as `clockScale`, 70 to 140) resizes it.
- `#up-next` under the clock (under Start on phones) shows today's plan, then what to revise (`renderUpNext`, `getUpNext` in `core.js`). A tap loads the topic; Start stays a separate tap. It is hidden while a session or break runs.
- Filled is study, outlined is something to press. A filled tile always stands for a subject, a topic or time. Buttons are a thin outline (`--button-line`), a choice between a few things is one outline with the chosen part in ink, and each screen has one strong (filled ink) button at most. No bare text buttons, except rows of a list and the navigation.
- Navigation is words, never boxes: a line with a thick stroke of ink on the page you are on. On wide screens the wordmark is left, the four tabs are in the centre and tools right; on phones the wordmark is on top and the tabs at the bottom.
- An untouched map tile carries a faint tint of its subject (`--rest`), so the map is never grey.
- The map's tools (Edit subjects, Mark what I know, Share) sit under the map.
- Restoring a backup joins topics that are the same on both sides (`matchTopicIds`), because every device gives them other ids. On an install where nothing was done yet, the backup takes over (`isNewInstall`).
- In full screen, `#zen-exit-pill` shows only after a move or a tap (`wakeZen`), then fades.
- Profile shows weekly hours as bars you drag (`createHoursBar`), saved in `labelTargets`. They move in half hours, like the saved numbers. On wide screens Your data and Help sit under the bars. Switches are "On"/"Off" tiles.
- `#subject-popover` is the one place to pick subject, topic, Learn/Revise/Practice and a note. Besides Up next, nothing else goes on the idle timer: no offline logging, no countdown.
- UPSC Prelims is the only exam on offer. `exam-packs.js` still holds other packs for old data, but nothing in the interface may offer them.
- Background sound is removed for now. The saved `audioPrefs` setting stays so old backups still load.
- `state.timerMode` is only what the student picked. What is running decides the rest (`getActiveTimerMode`), so never set it from a session or break.
- A Pomodoro in progress is saved as `sequenceRun`; change it only through `setSequenceRun`. Each step starts when the one before it ended, not when the app noticed, so rounds that end during sleep or a closed tab are counted once.
- While running, the timer shows the topic, the time, small round marks and Pause. Finish and Discard appear when paused. The round caption stays for screen readers only.
- Open tabs share one timer: after a "timer" sync a tab shows what is stored. Timed session ids come from the start time, so two tabs cannot save the same session twice.
- A Pomodoro is any list of study and break blocks. With nothing selected you see ready plans; Custom, or a tap on the clock, opens the Study, Break and Rounds numbers that shape all of it; tapping a block swaps them for that block's minutes and type. Plus adds one block after the selected one. Changes go through `setPomodoroSteps`; the list logic is in `core.js` (`addSequenceBlock`, `setSequenceRounds`, `setSequenceBreaks`, `setSequenceStepType`).
- A topic is covered by hours, never by one session: `getTopicMemory` returns `coverage` (hours studied out of hours needed) and `strength` (how well it is remembered). A tile fills with coverage and fades with strength. Hours needed are twice the topic's weight, an estimate, unless the student sets `targetMinutes`. A topic marked as known counts as covered. "Done" after a session only adds its minutes, it never marks the topic as covered. A day under 10 minutes adds hours but does not refresh the topic.
- Progress opens with `getCoverageForecast` in `core.js`: the share of the syllabus covered, in hours, and whether the current pace finishes before the revision weeks. In the first week it gives no verdict (status `early`). Beside it is what to fix first (`getFixFirst`: wrong in a mock, subjects never opened, then the most faded). The forecast names subjects that were never started (`getUntouchedSubjects`).
- Progress is four words in 16px, never boxed tabs and never as big as the wordmark: Syllabus, Days, Mocks and Log (`insightsTab`: overview, week, revisions, log). Each opens like the map: one big number, one line, then the picture, with a 300px right side. Do not put two of them on one page.
- Days (the last 7 days, then "Every day") is drawn like the map (`getWeekGrid`, `renderWeekGrid`): a row per subject in syllabus order, a column per day, tiles that fill with time. No stacked or rainbow bars: a colour belongs to one row. "How you studied" is ink because it is not a subject. Tapping a day here or in "Every day" opens `renderDayDetail`.
- Colour: the interface is ink on paper with no accent colour. The only colours are the eight subject colours (`--ink-*`, read as `--tile`), soft in both themes, always with the subject's name nearby.
- A mock is GS or CSAT (`paper`), and the two are never shown together. CSAT is measured against 33%, the mark that qualifies.
- After a session the clock itself stays, fully lit, with the time studied (on phones too). Beside or under it: one line of words, "How clear was it?", a break, Done and Undo. No second goal bar: Today is already on the page.
- Mocks store the topics answered wrong in `weakTopicIds`. They are tapped on the map itself (`pickWrongTopics`). `getTopicMemory` dims those topics until they are studied again.
- The share image says how long you studied (today or the last 7 days), which subjects and which topics. Its content is `buildShareCard` in `core.js`, drawn by `renderShareCanvas` in `app.js`. No web address on it.
- A topic you can start is always the same row (`.plan-row` with `.plan-start`), on the map and in "Fix these first". Dates are written "18 Dec" or "Fri, 18 Dec", never with a dot between.
- Between 1024px and 1239px long subjects use two rows on the map, so no topic name is cut. A browser test checks this.
- On a connection that hangs, `sw.js` opens the saved copy after 3 seconds, and takes the other files from it too, so old and new never mix.
- Topic history comes from sessions that carry a `topicId`. Do not store a second copy of it.
- `officialExamDate` in `exam-packs.js` may only hold a date the exam body has announced.
- `/?view=focus` (or `syllabus`, `insights`, `settings`) opens a view directly.
- This replaces locked decision 4: a fresh install lands on the map, still with no onboarding wizard. Whoever opens another page first gets the UPSC subjects quietly (`switchView`), so the app is never empty. Decision 3 (timed sessions stay honest) still holds; the visual decisions are open for redesign.

## Data and time
IndexedDB is the primary persistent store. `storage.js` migrates legacy `dft_*` localStorage data and falls back to localStorage when IndexedDB is unavailable. Route persistence through the storage client; do not add parallel storage paths. Timer elapsed time must come from `Date.now()` timestamps, not interval tick counts. Format session dates using the user's local calendar date, not UTC.

## Hosting and PWA
The app is intended to be hosted at the site root over HTTP(S). Service workers do not run from `file://`; opening `index.html` directly can show the app but does not provide PWA caching. The manifest and service worker use root-absolute URLs and root scope, so root hosting is required. When changing app-shell assets, update the service worker cache version in `sw.js`.

## Tests
Run unit and storage tests with `npm test` (Vitest only). Run browser smoke tests with `npm run test:e2e` (much faster: `npm run test:e2e -- --workers=8 --fully-parallel`); the Playwright config starts the local HTTP server automatically. Install the browser once with `npx playwright install chromium`. Add core logic and storage tests in `tests/focus-tracker.test.js`, and browser flow tests in `tests/smoke.spec.js`.

## Locked Product Decisions
1. **Name:** lowercase `paperlamp` wordmark, no logo mark beside it. The app icon is a "p" on a lit tile.
2. **Every day dots:** circular dots only, never rounded squares. Dot size is study time in four steps; colour is the subject studied most.
3. **Timed vs. offline sessions:** no Edit button on timed sessions (delete only; timed entries are verified focus proof). Offline sessions can be edited, and can never become timed.
4. **No onboarding wizard:** a fresh install lands on the map with no overlay, in the device's own light or dark mode. Playwright Test 1 enforces it.
5. **No "Install app" card in Settings:** keep only the deferred post-session install banner.
6. **Look:** Appearance starts on System; Light and Dark can be chosen in Profile. No serif fonts, gradients, badges or accent colour. The feedback link is `https://tally.so/r/2jkqp9`. No paid or Pro copy.
