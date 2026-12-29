# Paperlamp

See your whole UPSC Prelims syllabus on one screen, know what is fading, and study it. Everything stays on your device.

Live app: **https://cadencelog.vercel.app**

---

## Key Features

- **Map:** one tile per syllabus topic. A tile fills with colour as you put in the hours a topic needs, and fades with time. Beside it is your own plan: pick topics or whole subjects for any day, once or repeating, or let the app fill the week from your weekly hours. Topics you are starting to forget are listed under it, with an optional daily reminder that works while the app is open. Subjects and topics can be added, renamed and removed. You can share what you studied as an image.
- **Timer:** a Stopwatch or Pomodoro in a box that wears the subject's colour, with an adjustable size and a full-screen mode. A Pomodoro can be any sequence of study and break blocks. Time comes from the wall clock, so it survives pauses and reloads.
- **Progress:** whether you will finish the syllabus before the exam, which topics to fix first, the last 7 days by subject, and every day as a dot. Tap a day to see what you did.
- **Mocks and revision:** log a score and the topics you got wrong. Those topics dim on the map until you study them again.
- **Study log:** timed and offline sessions are kept apart. Timed sessions cannot be edited.
- **Your data:** stored in IndexedDB on your device, with JSON backup and restore (`paperlamp-backup-YYYY-MM-DD.json`) and CSV export. No account or tracking.
- **Works offline** as an installable app, following your device's light or dark mode unless you pick one.

Shortcuts: `Space` start or pause, `F` full screen, `?` all shortcuts.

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
├── app.js                      # UI state, rendering, timer loop, audio, Wake Lock, SW registration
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

Paperlamp must be served from the site root over HTTP(S) for the Service Worker and manifest to work (`file://` renders the app without PWA caching). `package.json` has no `dev`/`start` script; you can reuse the bundled local server:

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
