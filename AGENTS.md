# AGENTS.md — Daily Focus Tracker

## Project Goal
Build "Daily Focus Tracker", a simple, reliable web app for timing and logging daily work sessions. The owner is a complete beginner learning from this codebase.

## Hard Technical Constraints
- Use ONLY plain HTML, CSS, and vanilla JavaScript.
- NEVER add frameworks, npm packages, build tools, CDNs, or external libraries (including chart or icon libraries).
- The app must work by opening `index.html` directly in a browser (`file://` protocol). Do NOT use ES modules (`type="module"`), `fetch()` for local files, or anything requiring a web server.
- Keep all code inside these three files: `index.html`, `style.css`, and `app.js`.
- Store all persistent data in `localStorage` using these exact keys:
  - `dft_sessions`: array of `{ id, date, label, durationSeconds, createdAt }`
  - `dft_labels`: array of strings (default `["Coding", "Study", "Editing", "Other"]`)
  - `dft_goal_minutes`: positive integer (default `60`)
  - `dft_active_session`: `null` or `{ label, status, startedAt, elapsedBeforePauseMs }`
- Always compute elapsed timer time using `Date.now()` timestamps, never by counting `setInterval` ticks.
- Always format dates using the user's local calendar date (`YYYY-MM-DD`), never UTC (`toISOString()`).
- Use a clean, accessible dark theme that works well on both desktop and mobile phone screens.

## Beginner-Friendly Coding Style
- Write clear, descriptive variable and function names (for example, `calculateStreakDays` instead of `calcStrk`).
- Keep functions short and focused on one job.
- Prefer straightforward `if/else` blocks and `for` loops or simple `.filter()` / `.reduce()` calls over clever one-liners or nested ternaries.
- Add brief comments explaining *why* non-obvious logic exists (especially timestamp math, date formatting, and `localStorage` safety checks).
- Never use `innerHTML` with untrusted user text (like custom labels); use `textContent` and `document.createElement()` to stay safe and clean.
- Group `app.js` into clearly labeled sections (Constants, State, Storage Helpers, Timer Logic, Rendering, Event Listeners, Init).

## Working Rules
- Work on ONLY ONE phase at a time, implementing strictly what the current prompt asks for.
- Do NOT rewrite or remove working features from earlier phases unless explicitly asked.
- Ask for permission before deleting or renaming any file.
- NEVER read, create, modify, or touch any files outside this project folder.
- After finishing each phase, briefly explain in plain, beginner-friendly English:
  1. What files you changed and what you added (without jargon).
  2. Step-by-step instructions for how to test the new features in the browser.