# Cadence

Calm, minimal, local-first focus timer and study log for daily sessions and exam preparation.

Live app: **https://cadencelog.vercel.app**

---

## Key Features

- **Timed Focus Sessions & Offline Logging**
  - **Stopwatch** and **Study Block** countdown modes (`25m`, `50m`, `90m`, `3h` presets, or custom `1–240` min) with wall-clock timing that survives pauses, reloads, and tab backgrounding.
  - Sessions shorter than 10 seconds are discarded on Finish. Finished sessions open a completion debrief with daily goal progress, Undo, **Keep going (+15m)**, and break timers (`5m`, `10m`, `15m`).
  - Dedicated **Log offline session** flow (`1–720` min, date, subject, optional mode and note) for pen-and-paper or away-from-screen study. Timed and offline durations are tracked separately, and duration/date remain locked when editing timed sessions.
  - Optional session modes (`Learn`, `Revise`, `Practice`), 1-line session notes, and custom subjects assigned from 8 archival ink colors.

- **Focus Aids**
  - **Zen Mode** (`F` to toggle, `Esc` to exit) and keyboard shortcuts (`Space` start/pause/resume, `F` Zen Mode, `L` focus subject, `?` shortcuts dialog, `Esc` exit/close).
  - Built-in Web Audio API ambient soundscapes (`Off`, `Brown Noise`, `Soft Rain`, `Library Hum`) with volume control and auto-pause during breaks or idle.
  - Optional completion sound chime and Screen Wake Lock ("Keep screen on during sessions").

- **Exam Target & Pace Tracking**
  - Built-in exam presets (`UPSC Prelims`, `JEE Advanced`, `NEET UG`, `CAT`, `USMLE Step 1`, `GATE CS`) plus custom exam name, target date, daily goal (`h:m`), and weekly per-subject hour targets.
  - Exam countdown, pace readout, and a skippable 2-step first-visit onboarding overlay.

- **Insights & Study Tools**
  - **KPI summary**: Exam Countdown, Last 7 Days total/sessions, Daily Average, and Streak / Best Streak.
  - **Study Consistency** goal-ring dot matrix (`30` weeks default, up to `38` weeks) and 7-day **Daily Trend** SVG bar chart.
  - **Subject Targets** breakdown and **Study Balance** (`Learn` / `Revise` / `Practice`) for the last 7 days.
  - **Mock Tests** tracker with score, max score, optional cutoff, accuracy %, notes, summary stats (Latest, Best, Average, Trend), and trend chart.
  - **Revision Queue** for spaced repetition (`+1d`, `+3d`, `+7d` scheduling from the completion debrief or manual topic entry), surfacing due items in the desktop Today rail.
  - **Study Log** grouped by local date with subject filter pills, date filter, and pagination.
  - **Daily Study Ticket** shareable PNG card rendered via HTML5 Canvas (`Night` / `Paper` themes; copy or download).

- **Local-First Storage & Portable Backups**
  - Stores all data locally in IndexedDB with automatic `localStorage` fallback when IndexedDB is unavailable. No backend, account, or telemetry is required for tracking.
  - Versioned JSON backup export/import (`cadence-backup-YYYY-MM-DD.json`, schema `v4`) covering goals, subjects, sessions, exam target, weekly subject targets, mock tests, and revision queue—with validation, legacy backup migration, and duplicate-free merge on import.
  - RFC-4180 CSV export (`date,start_time,end_time,subject,mode,source,duration_minutes,note`) with formula-injection neutralization.

- **Themes, Cross-Tab Sync & Offline PWA**
  - `System`, `Light` ("Archival Paper"), and `Dark` ("Night Desk") themes (fresh installs default to dark).
  - Cross-tab sync via `BroadcastChannel("cadence_sync")`.
  - Installable Progressive Web App with self-hosted fonts and Service Worker offline caching.

---

## Tech Stack

- **App runtime**: Vanilla HTML5, CSS3, and ES6+ classic-script JavaScript — no frameworks, runtime dependencies, build step, ES modules, or CDNs.
- **Browser APIs**: IndexedDB, `localStorage`, Service Worker & Cache API, Web Audio API, Screen Wake Lock API, HTML5 Canvas, `BroadcastChannel`, `requestAnimationFrame`.
- **Fonts (self-hosted)**: `Geist`, `Geist Mono`, and `Newsreader` (`.woff2`).
- **Hosting**: Static root hosting configured via `vercel.json` (headers for `/sw.js` and `/manifest.webmanifest`).
- **Dev & test tooling** (`devDependencies` only):
  - [Vitest](https://vitest.dev/) (`^5.1.2`) + `fake-indexeddb` (`^6.2.9`) for unit and storage tests.
  - [Playwright](https://playwright.dev/) (`^1.66.1`) for Chromium browser smoke tests.
  - [sharp](https://sharp.pixelplumbing.com/) (`^0.34.5`) for PNG icon generation.

---

## Project Structure

```text
.
├── index.html                  # App shell, views (Focus, Insights, Settings), dialogs, and script tags
├── style.css                   # Responsive dark/light theme tokens and layout
├── core.js                     # Pure timer, date, validation, stats, CSV, and backup logic (no DOM)
├── storage.js                  # IndexedDB persistence, legacy localStorage migration, and fallback
├── app.js                      # UI state, rendering, timer loop, audio, Wake Lock, Canvas ticket, SW registration
├── sw.js                       # Service Worker for app-shell and static-asset caching
├── manifest.webmanifest        # PWA web app manifest (root scope)
├── vercel.json                 # Hosting headers for sw.js and manifest.webmanifest
├── favicon.svg                 # Vector favicon
├── fonts/                      # Self-hosted variable fonts (Geist, Geist Mono, Newsreader)
├── icons/                      # SVG/PNG app icons, maskable icons, Apple touch icon, 32px favicon
├── scripts/
│   └── generate-icons.js       # Regenerates SVG/PNG icons using sharp
├── tests/
│   ├── focus-tracker.test.js   # Vitest unit & IndexedDB storage test suite
│   ├── smoke.spec.js           # Playwright E2E smoke tests (timer, backup, SW offline, presets)
│   └── e2e-server.js           # Minimal local static HTTP server used by Playwright
├── playwright.config.js        # Playwright configuration (auto-starts tests/e2e-server.js)
├── package.json                # Dev dependencies and npm scripts
└── AGENTS.md                   # Repository conventions and engineering guidelines
```

---

## Local Development & Testing

Install dev dependencies (only needed for tests and icon generation):

```bash
npm install
```

### Run locally

Cadence must be served from the site root over HTTP(S) for the Service Worker and manifest to work (`file://` renders the app without PWA caching). `package.json` has no `dev`/`start` script; you can reuse the bundled local server:

```bash
node tests/e2e-server.js
```

Open `http://127.0.0.1:4173` (override the port with `PORT`).

### Run unit & storage tests (Vitest)

```bash
npm test
```

Runs `vitest run tests/focus-tracker.test.js`, covering timer math, local date formatting, UUID generation, IndexedDB schema migration/idempotency/fallback, backup v4 and legacy merge, exam targets, study log filtering/pagination, mock tests, revision queue, CSV export, audio prefs, and cross-tab sync guards.

### Run browser smoke tests (Playwright)

Install Chromium once, then run the suite:

```bash
npx playwright install chromium
npm run test:e2e
```

Playwright automatically starts `node tests/e2e-server.js` on `http://127.0.0.1:4173` and runs `tests/smoke.spec.js` (first-visit dark theme, install banner dismissal, timer persistence, JSON backup/restore across browser contexts, offline Service Worker loading, and the GATE CS preset layout).

### Regenerate icons

```bash
npm run icons
```

Runs `node scripts/generate-icons.js` to regenerate SVG and PNG icons in `icons/` and `favicon.svg` via `sharp`.

---

## Architecture Notes

- **Classic-script UMD modules**: `core.js` (`window.DFTCore`) and `storage.js` (`window.DFTStorage`) expose CommonJS exports in Node so Vitest imports the exact files shipped to browsers. Scripts load with `defer` in `index.html`; user-provided text is rendered via DOM nodes and `textContent` instead of `innerHTML`.
- **Local-first storage (`storage.js`)**:
  - Primary store is IndexedDB database `dft_db` (version `1`) with 5 object stores: `sessions` (indexed by `by_date`), `labels`, `settings`, `activeSession`, and `meta`.
  - Runs a one-time idempotent migration from legacy `dft_*` `localStorage` keys while leaving original keys untouched as a backup.
  - Mirrors `dft_theme` to `localStorage` so an inline `<head>` script can apply the saved theme before first paint.
  - Calls `navigator.storage.persist()` when supported and falls back to `localStorage` if IndexedDB is unavailable or fails.
- **Timestamps & local calendar dates**: Elapsed timer duration is calculated from `Date.now()` timestamps (`startedAt`, `startedAtOriginal`, `elapsedBeforePauseMs`) rather than interval tick counts. Session dates are always formatted as local `YYYY-MM-DD` strings, never UTC.
- **Service Worker caching (`sw.js`)**:
  - Registered at root scope (`/`) using versioned cache `dft-shell-v36` (old `dft-shell-*` caches are purged on activate, followed by `skipWaiting()` and `clients.claim()`).
  - Precaches core shell files and static assets on install with `cache: "reload"`.
  - Uses **network-first with cache fallback** for HTML navigations and core app-shell files (`/`, `/index.html`, `/style.css`, `/core.js`, `/storage.js`, `/app.js`, `/manifest.webmanifest`) so files never drift out of sync across deploys, and **cache-first** for same-origin fonts and icons.
  - `vercel.json` sets `Cache-Control: no-cache` and `Service-Worker-Allowed: /` on `/sw.js`, and `Content-Type: application/manifest+json` on `/manifest.webmanifest`.
