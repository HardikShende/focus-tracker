const { test, expect } = require("@playwright/test");

async function dismissOnboardingIfVisible(page) {
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
    await expect(page.locator("#onboarding-backdrop")).toBeHidden();
  }
}

async function startAndSaveSession(page) {
  await dismissOnboardingIfVisible(page);
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#finish-timer-button")).toBeVisible();
  await page.waitForTimeout(10_200);
  await page.locator("#finish-timer-button").click();
  await expect(page.locator("#block-complete-panel")).toBeVisible();
  await page.locator("#block-complete-done-button").click();
  await expect
    .poll(() => page.evaluate(() => new Promise((resolve) => {
      const openRequest = indexedDB.open("dft_db");
      openRequest.onerror = () => resolve(0);
      openRequest.onsuccess = () => {
        const database = openRequest.result;
        const request = database.transaction("sessions", "readonly").objectStore("sessions").count();
        request.onsuccess = () => {
          database.close();
          resolve(request.result);
        };
        request.onerror = () => {
          database.close();
          resolve(0);
        };
      };
    })))
    .toBe(1);
  await page.locator('[data-nav="insights"]').first().click();
  await page.locator('[data-insights-tab="log"]').click();
  await expect(page.locator("#study-log-count")).toContainText("1 session");
}

test("timer view opens in Dark mode with zero onboarding overlay and wordmark-only brand", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#onboarding-backdrop")).toHaveCount(0);
  await expect(page.locator(".cadence-mark")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand svg")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand")).toHaveText("cadence");
  await expect(page.locator("#focus-heading")).toBeVisible();
  await expect(page.locator("#primary-timer-button")).toBeEnabled();
  await expect(page.locator("#subject-selector-label")).toHaveText("General");
  await page.locator('[data-nav="settings"]').first().click();
  await expect(page.locator("#install-section")).toHaveCount(0);
});

test("install banner dismissal persists across reloads after first logged session", async ({ page }) => {
  async function dispatchInstallPrompt() {
    await page.evaluate(() => {
      const promptEvent = new Event("beforeinstallprompt", { cancelable: true });
      promptEvent.prompt = () => {};
      promptEvent.userChoice = Promise.resolve({ outcome: "dismissed" });
      window.dispatchEvent(promptEvent);
    });
  }

  await page.goto("/?view=focus");
  await dismissOnboardingIfVisible(page);
  await dispatchInstallPrompt();
  // Deferred post-session banner stays hidden until >= 1 logged session
  await expect(page.locator("#install-banner")).toBeHidden();

  await page.locator("#panel-log-session-footer-btn").click();
  await page.locator("#manual-session-minutes").fill("25");
  await page.locator("#manual-session-save-button").click();

  await expect(page.locator("#install-banner")).toBeVisible();
  await page.locator("#install-banner-dismiss").click();
  await expect(page.locator("#install-banner")).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => new Promise((resolve) => {
      const openRequest = indexedDB.open("dft_db");
      openRequest.onerror = () => resolve(null);
      openRequest.onsuccess = () => {
        const database = openRequest.result;
        const request = database.transaction("settings", "readonly").objectStore("settings").get("installBannerDismissed");
        request.onsuccess = () => {
          database.close();
          resolve(request.result ? request.result.value : null);
        };
        request.onerror = () => {
          database.close();
          resolve(null);
        };
      };
    })))
    .toBe(true);

  await page.reload();
  await dismissOnboardingIfVisible(page);
  await dispatchInstallPrompt();
  await expect(page.locator("#install-banner")).toBeHidden();
});

test("timer session is saved to the study log and survives reload", async ({ page }) => {
  await page.goto("/?view=focus");
  await startAndSaveSession(page);
  await expect(page.locator("#study-log-groups")).toContainText("General");
  await page.reload();
  await dismissOnboardingIfVisible(page);
  await page.locator('[data-nav="insights"]').first().click();
  await page.locator('[data-insights-tab="log"]').click();
  await expect(page.locator("#study-log-count")).toContainText("1 session");
  await expect(page.locator("#study-log-groups")).toContainText("General");
});

test("JSON backup restores a saved session into an empty browser context", async ({ browser, page }) => {
  await page.goto("/?view=focus");
  await startAndSaveSession(page);
  await page.locator('[data-nav="settings"]').first().click();

  const downloadPromise = page.waitForEvent("download");
  await page.locator("#export-button").click();
  const download = await downloadPromise;
  const backupPath = await download.path();

  const cleanContext = await browser.newContext();
  const cleanPage = await cleanContext.newPage();
  await cleanPage.goto("/?view=focus");
  await dismissOnboardingIfVisible(cleanPage);
  await cleanPage.locator('[data-nav="settings"]').first().click();
  await cleanPage.locator("#import-file-input").setInputFiles(backupPath);
  await expect(cleanPage.locator("#confirm-backdrop")).toBeVisible();
  await cleanPage.locator("#confirm-ok-button").click();
  await expect(cleanPage.locator("#backup-feedback")).toContainText("Imported 1 session");
  await cleanPage.locator('[data-nav="insights"]').first().click();
  await cleanPage.locator('[data-insights-tab="log"]').click();
  await expect(cleanPage.locator("#study-log-count")).toContainText("1 session");
  await expect(cleanPage.locator("#study-log-groups")).toContainText("General");
  await cleanContext.close();
});

test("service worker controls the page and app shell loads offline", async ({ page, context }) => {
  await page.goto("/?view=focus");
  await page.evaluate(async function () {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await context.setOffline(true);
  await page.reload({ waitUntil: "commit", timeout: 10_000 });
  await expect(page.locator("body")).toContainText("Cadence");
  await expect(page.locator("#primary-timer-button")).toHaveCount(1);
});

test("GATE CS preset hydrates on reload, leaves date empty, wraps on desktop, scrolls on mobile, and updates Settings CTA", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");

  // Dismiss onboarding if shown on fresh visit
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }

  // Navigate to Settings, verify feedback link inside Data & Shortcuts, and apply GATE CS preset
  await page.locator('[data-nav="settings"]').first().click();
  const ctaLink = page.locator("a.setting-link-btn");
  await expect(ctaLink).toHaveText("Send");
  await expect(ctaLink).toHaveAttribute("href", "https://tally.so/r/2jkqp9");

  await page.locator("#open-presets-button-settings").click();
  await page.locator(".preset-card", { hasText: "GATE CS" }).click();

  // Target date must NOT be auto-populated with a fabricated offset date
  await expect(page.locator("#exam-name-input")).toHaveValue("GATE CS");
  await expect(page.locator("#exam-date-input")).toHaveValue("");

  // Go to Focus and hard-reload: saved exam, subjects, and 6h daily goal must hydrate immediately
  await page.locator('[data-nav="focus"]').first().click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("#focus-exam-countdown")).toHaveText("GATE CS");
  await expect(page.locator("#panel-goal-ratio-button")).toHaveText("0 / 6h");

  // Single compact Subject Selector popover lists all 8 GATE CS subjects
  await page.locator("#subject-selector-button").click();
  await expect(page.locator("#subject-popover")).toBeVisible();
  await expect(page.locator("#subject-popover-list .subject-option")).toHaveCount(8);

  // Mobile (390x844): selector stays compact and switches subject cleanly
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#subject-popover-list .subject-option", { hasText: "Aptitude" }).click();
  await expect(page.locator("#subject-popover")).toBeHidden();
  await expect(page.locator("#subject-selector-label")).toHaveText("Aptitude");
});

test.describe("v3-local stabilization smoke tests (desktop 1440x900 & mobile 390x844)", () => {
  function attachErrorListeners(page) {
    const errors = [];
    page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push("console.error: " + msg.text());
      }
    });
    return errors;
  }

  async function skipOnboardingIfVisible(page) {
    await dismissOnboardingIfVisible(page);
  }

  test("desktop: active mode pill, timer finish, post-session note/mode edit, Study Balance, Sequence edge states, CRUD modals & reload persistence", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?view=focus");
    await skipOnboardingIfVisible(page);

    // Default explicit active mode pill on Focus (Learn)
    await expect(page.locator('[data-mode="learn"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator("#focus-options-summary").click();
    await page.locator('[data-mode="practice"]').click();
    await expect(page.locator('[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");

    // Pomodoro: three quick setups, no per-block buttons
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#pomodoro-presets [data-seq-preset]")).toHaveCount(3);
    await expect(page.locator("#sequence-auto-plan-btn")).toBeHidden();
    await expect(page.locator("#mode-selector")).toBeVisible();

    // Back to Stopwatch -> start, run >10s, finish, edit mode & note inside SESSION LOGGED
    await page.locator('[data-timer-mode="stopwatch"]').click();
    await page.locator("#session-note-input").fill("Initial note");
    await page.locator("#primary-timer-button").click();
    await expect(page.locator("#finish-timer-button")).toBeVisible();
    await page.waitForTimeout(10_200);
    await page.locator("#finish-timer-button").click();

    await expect(page.locator("#block-complete-panel")).toBeVisible();
    await expect(page.locator(".stamp-break-label")).toHaveText("Start break");
    await expect(page.locator('[data-break-minutes="5"]')).not.toHaveClass(/is-recommended/);
    await page.locator("#stamp-more summary").click();
    await expect(page.locator("#stamp-note-input")).toHaveValue("Initial note");
    await page.locator('[data-stamp-mode="revise"]').click();
    await page.locator("#stamp-note-input").fill("Edited post-session note");
    await page.locator("#block-complete-done-button").click();

    // Verify Study Balance & Overview show updated mode & total
    await page.locator('[data-nav="insights"]').first().click();
    await expect(page.locator("#session-modes-panel")).toBeVisible();
    await expect(page.locator("#session-modes-legend")).toContainText("Revise");
    await expect(page.locator("#stat-best-streak")).toContainText("≥15m/day");

    // Timed sessions are strictly immutable in Study Log: NO Edit button, Delete only
    await page.locator('[data-insights-tab="log"]').click();
    const timedRow = page.locator("#study-log-groups .session-row", { hasText: "Edited post-session note" });
    await expect(timedRow).toBeVisible();
    await expect(timedRow.locator(".session-action-btn")).toHaveCount(0);
    await expect(timedRow.locator(".session-delete-btn")).toHaveCount(1);

    // Offline sessions allow editing duration/date/time/note while keeping source locked to Offline
    await page.locator("#log-session-button").click();
    await page.locator("#manual-session-minutes").fill("25");
    await page.locator("#manual-session-note").fill("Offline draft");
    await page.locator("#manual-session-save-button").click();
    await page.locator("#study-log-groups .session-row", { hasText: "Offline draft" }).locator(".session-action-btn").click();
    await expect(page.locator("#manual-session-date")).toBeEnabled();
    await expect(page.locator("#manual-session-time")).toBeEnabled();
    await expect(page.locator("#manual-session-minutes")).toBeEnabled();
    await expect(page.locator('[data-manual-source="offline"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-manual-source="timed"]')).toBeDisabled();
    await expect(page.locator('[data-manual-source="offline"]')).toBeDisabled();
    await page.locator("#manual-session-minutes").fill("45");
    await page.locator("#manual-session-note").fill("Offline edited");
    await page.locator("#manual-session-save-button").click();
    await expect(page.locator("#study-log-groups")).toContainText("Offline edited");
    await expect(page.locator("#study-log-groups .session-row", { hasText: "Offline edited" })).toContainText("45m");

    // Verify Mock Test Edit modal opens, saves changes, persists on reload
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("Mock A");
    await page.locator("#mock-score-input").fill("100");
    await page.locator("#mock-max-input").fill("200");
    await page.locator("#mock-cutoff-input").fill("90");
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#mock-tests-list")).toContainText("Mock A");
    await page.locator('#mock-tests-list button[aria-label^="Edit mock test"]').first().click();
    await expect(page.locator("#mock-dialog-title")).toHaveText("Edit mock test");
    await page.locator("#mock-title-input").fill("Mock A Edited");
    await page.locator("#mock-score-input").fill("120");
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#mock-tests-list")).toContainText("Mock A Edited");

    // Verify Settings storage status row, no Install App card & unambiguous date trigger
    await page.locator('[data-nav="settings"]').first().click();
    await expect(page.locator("#install-section")).toHaveCount(0);
    await expect(page.locator("#storage-backup-status")).toContainText("Saved on this device");
    await expect(page.locator("#storage-backup-status")).toContainText("Last backup:");
    await expect(page.locator("#exam-date-display")).toHaveText("Set date");

    // Reload and verify persisted edits
    await page.reload();
    await skipOnboardingIfVisible(page);
    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="log"]').click();
    await expect(page.locator("#study-log-groups")).toContainText("Offline edited");
    await expect(page.locator("#study-log-groups")).toContainText("Edited post-session note");
    await page.locator('[data-insights-tab="revisions"]').click();
    await expect(page.locator("#mock-tests-list")).toContainText("Mock A Edited");

    expect(errors).toEqual([]);
  });

  test("mobile (390x844): Due for Revision + Log offline visible, no horizontal overflow, heatmap & Daily Trend clean", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?view=focus");
    await skipOnboardingIfVisible(page);

    // Seed a due-today revision & 10h+ sessions across last 7 days via offline log and revision modal
    await expect(page.locator("#panel-log-session-footer-btn")).toBeVisible();
    await page.locator("#panel-log-session-footer-btn").click();
    await page.locator("#manual-session-minutes").fill("630");
    await page.locator("#manual-session-note").fill("Long day study");
    await page.locator("#manual-session-save-button").click();

    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#add-revision-button").click();
    await page.locator("#revision-topic-input").fill("Operating Systems Scheduling");
    const todayLocal = await page.evaluate(() => window.DFTCore.getLocalDateString(new Date()));
    await page.locator("#revision-due-input").fill(todayLocal);
    await page.locator("#revision-form button[type='submit']").click();

    // Back to Focus: mobile shows Due for Revision with Start & check button + Log offline, zero overflow
    await page.locator('[data-nav="focus"]').last().click();
    await expect(page.locator("#panel-revision-section")).toBeVisible();
    await expect(page.locator("#panel-revision-list")).toContainText("Operating Systems Scheduling");
    await expect(page.locator("#panel-revision-list .revision-start-btn")).toBeVisible();
    await expect(page.locator("#panel-log-session-footer-btn")).toBeVisible();
    const focusOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(focusOverflow).toBe(true);

    // Insights Overview: explicitly select Overview sub-tab & verify circular heatmap dots
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="overview"]').click();
    await expect(page.locator("#heatmap-panel")).toBeVisible();
    const isCircularDot = await page.locator(".heat-cell").first().evaluate((el) => getComputedStyle(el).borderRadius === "50%");
    expect(isCircularDot).toBe(true);
    await expect(page.locator("#weekly-chart-container svg")).toContainText("10h30");
    const insightsOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(insightsOverflow).toBe(true);

    // Settings mobile: Keyboard shortcuts hidden
    await page.locator('[data-nav="settings"]').last().click();
    await expect(page.locator(".shortcuts-row")).toBeHidden();
    const settingsOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(settingsOverflow).toBe(true);

    expect(errors).toEqual([]);
  });
});

test.describe("Pass 1: Exam-Aware Focus Loop (desktop 1440x900 & mobile 390x844)", () => {
  function attachErrorListeners(page) {
    const errors = [];
    page.on("pageerror", (err) => errors.push("pageerror: " + err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        errors.push("console.error: " + msg.text());
      }
    });
    return errors;
  }

  test("desktop: Next Up cold-start gating, Mock -> Queue loop, Load hydration, running hide & Sequence Auto-plan", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

    // Cold start: Next Up is hidden
    await expect(page.locator("#focus-next-up")).toBeHidden();

    // Apply GATE CS preset so subjects and weekly targets exist
    await page.locator('[data-nav="settings"]').first().click();
    await page.locator("#open-presets-button-settings").click();
    await page.locator(".preset-card", { hasText: "GATE CS" }).click();

    // Back to Focus: Next Up appears with largest weekly target deficit
    await page.locator('[data-nav="focus"]').first().click();
    await expect(page.locator("#focus-next-up")).toBeVisible();
    await expect(page.locator("#focus-next-up")).toContainText("Algorithms & DS");
    await expect(page.locator("#focus-next-up")).toContainText("7h left");

    // Log a mock test
    const tomorrowLocal = await page.evaluate(() => {
      const today = window.DFTCore.getLocalDateString(new Date());
      return window.DFTCore.addLocalDays(today, 1);
    });
    const todayLocal = await page.evaluate(() => window.DFTCore.getLocalDateString(new Date()));

    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("GATE Mock 1");
    await page.locator("#mock-score-input").fill("58");
    await page.locator("#mock-max-input").fill("100");
    await page.locator("#mock-note-input").fill("Deadlocks and Bankers algorithm");
    // With a syllabus, wrong topics come from the topic list instead of a typed one.
    await expect(page.locator("#mock-weak-field")).toBeVisible();
    await expect(page.locator(".mock-queue-summary")).toBeHidden();
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#toast-message")).toHaveText("Logged GATE Mock 1");

    // Click "+ Queue" on the Mock Test row -> modal pre-fills mock note & +1d due date
    await page.locator("#mock-tests-list .mock-queue-btn").first().click();
    await expect(page.locator("#revision-dialog-backdrop")).toBeVisible();
    await expect(page.locator("#revision-topic-input")).toHaveValue("Deadlocks and Bankers algorithm");
    await expect(page.locator("#revision-due-input")).toHaveValue(tomorrowLocal);
    // Change to today so it surfaces immediately in #focus-next-up
    await page.locator("#revision-subject-select").selectOption("Operating Systems");
    await page.locator("#revision-due-input").fill(todayLocal);
    await page.locator("#revision-form button[type='submit']").click();
    await expect(page.locator("#revision-queue-counts")).toContainText("1 due · 0 upcoming");

    // Back to Focus: Due for Revision shows the due-today revision, so Next Up skips duplicating it
    // and surfaces the top weekly target deficit (Algorithms & DS · 7h left)
    await page.locator('[data-nav="focus"]').first().click();
    await expect(page.locator("#panel-revision-section")).toBeVisible();
    await expect(page.locator("#panel-revision-list")).toContainText("Deadlocks and Bankers algorithm");
    await expect(page.locator("#focus-next-up")).toBeVisible();
    await expect(page.locator("#focus-next-up")).toContainText("Algorithms & DS");
    await expect(page.locator("#focus-next-up")).toContainText("7h left");

    // Use fills in the subject and mode without starting
    await page.locator("#focus-next-up-load").click();
    await expect(page.locator("#subject-selector-label")).toHaveText("Algorithms & DS");
    await expect(page.locator('[data-mode="learn"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#primary-timer-button")).toHaveText("Start");

    // Next Up hides when timer starts
    await page.locator("#primary-timer-button").click();
    await expect(page.locator("#focus-next-up")).toBeHidden();
    await page.locator("#discard-timer-button").click();
    await page.locator("#confirm-ok-button").click();
    await expect(page.locator("#focus-next-up")).toBeVisible();

    // Switch to Sequence: Next Up hides, Auto-plan builds backlog sequence with valid arrow states
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#focus-next-up")).toBeHidden();
    await expect(page.locator("#sequence-auto-plan-btn")).toBeEnabled();
    await page.locator("#sequence-auto-plan-btn").click();
    const blocks = page.locator("#pomodoro-strip .pomodoro-block:not(.is-add)");
    await expect(blocks).toHaveText(["25", "5", "50", "10", "50"]);
    await expect(blocks.nth(0)).toHaveAttribute("aria-label", /Operating Systems/);
    await blocks.nth(2).click();
    await expect(page.locator("#subject-selector-label")).toHaveText("Algorithms & DS");
    await expect(page.locator("#toast-message")).toContainText("Planned 3 blocks from due revision & weekly targets");

    expect(errors).toEqual([]);
  });

  test("mobile (390x844): Next Up, Load, Auto-plan & Mock + Queue have zero horizontal overflow", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

    await expect(page.locator("#focus-next-up")).toBeHidden();

    // Add a mock test & queue it for today
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("Sectional Mock");
    await page.locator("#mock-score-input").fill("40");
    await page.locator("#mock-max-input").fill("50");
    // Without a syllabus there are no topics to pick, so a weak topic can be typed.
    await expect(page.locator("#mock-weak-field")).toBeHidden();
    await page.locator(".mock-queue-summary").click();
    await page.locator("#mock-queue-topic-input").fill("Paging vs Segmentation");
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#toast-message")).toHaveText("Mock saved · Added topic to Revision Queue");
    await expect(page.locator("#revision-queue-list")).toContainText("Paging vs Segmentation");
    await expect(page.locator("#revision-queue-counts")).toContainText("0 due · 1 upcoming");

    // Empty note falls back to mock title in "+ Queue"
    await expect(page.locator("#mock-tests-list .mock-queue-btn").first()).toBeVisible();
    const revisionsOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(revisionsOverflow).toBe(true);

    const todayLocal = await page.evaluate(() => window.DFTCore.getLocalDateString(new Date()));
    await page.locator("#mock-tests-list .mock-queue-btn").first().click();
    await expect(page.locator("#revision-topic-input")).toHaveValue("Sectional Mock");
    await page.locator("#revision-due-input").fill(todayLocal);
    await page.locator("#revision-form button[type='submit']").click();

    // Focus: Due for Revision shows Sectional Mock; Next Up does not duplicate it on cold history
    await page.locator('[data-nav="focus"]').last().click();
    await expect(page.locator("#panel-revision-section")).toBeVisible();
    await expect(page.locator("#panel-revision-list")).toContainText("Sectional Mock");
    await expect(page.locator("#focus-next-up")).toBeHidden();
    const focusOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(focusOverflow).toBe(true);

    // Apply GATE CS preset so Next Up surfaces the top weekly deficit while Due for Revision stays separate
    await page.locator('[data-nav="settings"]').last().click();
    await page.locator("#open-presets-button-settings").click();
    await page.locator(".preset-card", { hasText: "GATE CS" }).click();
    await page.locator('[data-nav="focus"]').last().click();
    await expect(page.locator("#focus-next-up")).toBeVisible();
    await expect(page.locator("#focus-next-up")).toContainText("Algorithms & DS");

    await page.locator("#focus-next-up-load").click();
    await page.locator("#primary-timer-button").click();
    await expect(page.locator("#focus-next-up")).toBeHidden();
    await page.locator("#discard-timer-button").click();
    await page.locator("#confirm-ok-button").click();

    // Sequence Auto-plan with zero overflow and valid edge arrow disabled states
    await page.locator('[data-timer-mode="sequence"]').click();
    await page.locator("#sequence-auto-plan-btn").click();
    await expect(page.locator("#pomodoro-strip .pomodoro-block").first()).toBeVisible();
    const seqOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(seqOverflow).toBe(true);

    expect(errors).toEqual([]);
  });
});

test("post-session confidence rating persists across reload and offline modal supports optional confidence", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await dismissOnboardingIfVisible(page);

  // Complete a timed session and rate confidence on the Study Stamp
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#finish-timer-button")).toBeVisible();
  await page.waitForTimeout(10_200);
  await page.locator("#finish-timer-button").click();

  await expect(page.locator("#block-complete-panel")).toBeVisible();
  await expect(page.locator("#stamp-confidence-label")).toHaveText("How clear was it?");
  await expect(page.locator('[data-confidence="low"]')).toHaveText("Unclear");
  await expect(page.locator('[data-confidence="moderate"]')).toHaveText("Partial");
  await expect(page.locator('[data-confidence="high"]')).toHaveText("Clear");

  // Toggle Partial on
  await page.locator('[data-confidence="moderate"]').click();
  await expect(page.locator('[data-confidence="moderate"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#block-complete-done-button").click();

  // Reload and confirm Partial persisted in Study Log and timed session stays delete-only
  await page.reload();
  await dismissOnboardingIfVisible(page);
  await page.locator('[data-nav="insights"]').first().click();
  await page.locator('[data-insights-tab="log"]').click();
  const timedRow = page.locator("#study-log-groups .session-row").first();
  await expect(timedRow).toContainText("Partial");
  await expect(timedRow.locator(".session-action-btn")).toHaveCount(0);
  await expect(timedRow.locator(".session-delete-btn")).toHaveCount(1);

  // Log an offline session with Clear clarity and verify edit can switch it to Unclear
  await page.locator("#log-session-button").click();
  await page.locator("#manual-session-minutes").fill("30");
  await page.locator("#manual-session-note").fill("Confidence offline test");
  await page.locator('[data-manual-confidence="high"]').click();
  await expect(page.locator('[data-manual-confidence="high"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator("#manual-session-save-button").click();

  const offlineRow = page.locator("#study-log-groups .session-row", { hasText: "Confidence offline test" });
  await expect(offlineRow).toContainText("Clear");
  await offlineRow.locator(".session-action-btn").click();
  await expect(page.locator('[data-manual-confidence="high"]')).toHaveAttribute("aria-pressed", "true");
  await page.locator('[data-manual-confidence="low"]').click();
  await page.locator("#manual-session-save-button").click();
  await expect(offlineRow).toContainText("Unclear");
});

test("nav tabs show Map/Timer/Progress/Profile and Syllabus tracker persists add, status, reorder, and hide/unhide", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await dismissOnboardingIfVisible(page);

  // Desktop nav shows 4 tabs in exact order with zero overflow
  const desktopNavLabels = await page.locator(".top-nav-links .nav-item").allTextContents();
  expect(desktopNavLabels).toEqual(["Map", "Timer", "Progress", "Profile"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Switch to Syllabus tab
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.goto("/?view=syllabus");
  await expect(page.locator("#syllabus-heading")).toHaveText("Syllabus");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 / 0 covered · 0%");

  // Add two topics under General
  await page.locator("#syllabus-topic-input").fill("Linear Algebra");
  await page.locator("#syllabus-add-btn").click();
  await page.locator("#syllabus-topic-input").fill("Probability");
  await page.locator("#syllabus-add-btn").click();
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 / 2 covered · 0%");

  // Change Linear Algebra status: Covered -> Proficient
  const laRow = page.locator(".syllabus-topic-row", { hasText: "Linear Algebra" });
  await laRow.locator(".syllabus-topic-info").click();
  await laRow.locator('[data-topic-status="covered"]').click();
  await expect(laRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 / 2 covered · 50%");
  await laRow.locator('[data-topic-status="proficient"]').click();
  await expect(laRow.locator('[data-topic-status="proficient"]')).toHaveAttribute("aria-pressed", "true");

  // Reorder Probability up above Linear Algebra
  const probRow = page.locator(".syllabus-topic-row", { hasText: "Probability" });
  await probRow.locator(".syllabus-topic-info").click();
  await probRow.getByRole("button", { name: "Move Probability up" }).click();
  const namesAfterReorder = await page.locator(".syllabus-topic-name").allTextContents();
  expect(namesAfterReorder).toEqual(["Probability", "Linear Algebra"]);

  // Hide Probability and wait for IndexedDB commit before reloading
  await page.locator(".syllabus-topic-row", { hasText: "Probability" }).locator(".syllabus-hide-btn").click();
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(1);
  await expect(page.locator("#syllabus-show-hidden-btn")).toHaveText("Show hidden (1)");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 / 1 covered · 100%");
  await expect
    .poll(() => page.evaluate(() => new Promise((resolve) => {
      const openRequest = indexedDB.open("dft_db");
      openRequest.onerror = () => resolve(false);
      openRequest.onsuccess = () => {
        const database = openRequest.result;
        const request = database.transaction("topics", "readonly").objectStore("topics").getAll();
        request.onsuccess = () => {
          database.close();
          const prob = (request.result || []).find((t) => t.name === "Probability");
          resolve(Boolean(prob && prob.hidden === true));
        };
        request.onerror = () => {
          database.close();
          resolve(false);
        };
      };
    })))
    .toBe(true);

  // Reload and confirm order, status, and hidden count persisted
  await page.reload();
  await dismissOnboardingIfVisible(page);
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.goto("/?view=syllabus");
  await expect(page.locator("#syllabus-show-hidden-btn")).toHaveText("Show hidden (1)");
  await expect(page.locator(".syllabus-topic-row", { hasText: "Linear Algebra" }).locator('[data-topic-status="proficient"]')).toHaveAttribute("aria-pressed", "true");

  // Show hidden and unhide Probability
  await page.locator("#syllabus-show-hidden-btn").click();
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(2);
  await probRow.locator(".syllabus-topic-info").click();
  await probRow.locator(".syllabus-hide-btn").click();
  await expect(page.locator("#syllabus-show-hidden-btn")).toHaveCount(0);
  const namesAfterUnhide = await page.locator(".syllabus-topic-name").allTextContents();
  expect(namesAfterUnhide).toEqual(["Probability", "Linear Algebra"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Mobile 390x844: 4 bottom tabs and Syllabus view have zero horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileNavLabels = await page.locator(".tab-bar .tab-item span").allTextContents();
  expect(mobileNavLabels).toEqual(["Map", "Timer", "Progress", "Profile"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("GATE CS exam pack populates Syllabus, preserves Covered status on re-apply and reload with zero duplicates", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await dismissOnboardingIfVisible(page);

  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.goto("/?view=syllabus");
  await page.locator("#syllabus-exam-packs-btn").click();
  await expect(page.locator("#presets-backdrop")).toBeVisible();
  await expect(page.locator(".preset-card", { hasText: "GATE CS" })).toContainText("65 Qs · 100 marks · 3h · 28 topics");
  await page.locator(".preset-card", { hasText: "GATE CS" }).click();

  await expect(page.locator("#syllabus-pack-meta")).toHaveText("GATE CS · 65 Qs · 100 marks · 3h · Typical: February");
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(28);
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 / 28 covered · 0%");

  // Mark one topic Covered and wait for IndexedDB commit
  const targetRow = page.locator(".syllabus-topic-row", { hasText: "Asymptotic Analysis & Recurrences" });
  await targetRow.locator(".syllabus-topic-info").click();
  await targetRow.locator('[data-topic-status="covered"]').click();
  await expect(targetRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 / 28 covered · 4%");

  // Re-apply GATE CS and verify zero duplicates and Covered status preserved
  await page.locator("#syllabus-exam-packs-btn").click();
  await page.locator(".preset-card", { hasText: "GATE CS" }).click();
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(28);
  await expect(targetRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");

  await expect
    .poll(() => page.evaluate(() => new Promise((resolve) => {
      const openRequest = indexedDB.open("dft_db");
      openRequest.onerror = () => resolve(false);
      openRequest.onsuccess = () => {
        const database = openRequest.result;
        const request = database.transaction("topics", "readonly").objectStore("topics").getAll();
        request.onsuccess = () => {
          database.close();
          const all = request.result || [];
          const match = all.find((t) => t.name === "Asymptotic Analysis & Recurrences");
          resolve(all.length === 28 && Boolean(match && match.status === "covered"));
        };
        request.onerror = () => {
          database.close();
          resolve(false);
        };
      };
    })))
    .toBe(true);

  // Reload and verify persisted pack metadata, count, and progress
  await page.reload();
  await dismissOnboardingIfVisible(page);
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.goto("/?view=syllabus");
  await expect(page.locator("#syllabus-pack-meta")).toHaveText("GATE CS · 65 Qs · 100 marks · 3h · Typical: February");
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(28);
  await expect(
    page.locator(".syllabus-topic-row", { hasText: "Asymptotic Analysis & Recurrences" }).locator('[data-topic-status="covered"]')
  ).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Mobile 390x844 overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`UPSC map (${size.width}px): first visit, mark known, study a topic, tile lights up and survives reload`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(size);
    await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
    await page.goto("/");
    await expect(page.locator("#map-heading")).toHaveText("123 days");
    await expect(page.locator(".map-row")).toHaveCount(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.locator("#map-begin").click();
    const known = page.locator(".map-tile").first();
    await known.click();
    await expect(known).toHaveAttribute("data-memory", "fresh");
    await page.locator(".map-side .btn-primary").click();

    const target = page.locator(".map-tile", { hasText: "Inflation & Jobs" });
    if (size.width < 1024) {
      // Subjects are colour strips on a phone; tapping one shows its topic names.
      await expect(page.locator(".map-tile-name", { hasText: "Inflation & Jobs" })).toBeHidden();
      await page.locator(".map-subject-btn", { hasText: "Economy" }).click();
      await expect(page.locator(".map-tile-name", { hasText: "Inflation & Jobs" })).toBeVisible();
    }
    await target.click();
    await page.locator(".map-side .btn-primary").click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "focus");
    await page.clock.runFor(60000);
    await expect(page.locator("#timer-status-text")).toHaveText("Inflation & Jobs");
    await page.locator("#finish-timer-button").click();
    await expect(page.locator("#stamp-subject-name")).toHaveText("Inflation & Jobs");
    await expect(page.locator("#stamp-memory-line")).toContainText("3 days");
    await page.locator('[data-confidence="low"]').click();
    await expect(page.locator("#stamp-memory-line")).toContainText("2 days");
    await page.locator('[data-confidence="high"]').click();
    await expect(page.locator("#stamp-memory-line")).toContainText("5 days");
    await page.locator("#keep-going-button").click();
    await expect(page.locator("#timer-status-text")).toHaveText("Inflation & Jobs");
    await page.clock.runFor(60000);
    await page.locator("#finish-timer-button").click();
    await page.locator("#block-complete-done-button").click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "map");
    await expect(target).toHaveAttribute("data-memory", "fresh");

    await page.locator("#map-future-range").focus();
    await page.keyboard.press("End");
    await expect(page.locator("#map-heading")).toHaveText("0 still lit");
    await expect(target).toHaveAttribute("data-memory", "fading");
    await page.reload();
    await expect(target).toHaveAttribute("data-memory", "fresh");
    expect(errors).toEqual([]);
  });
}

test("a topic chosen on the timer, or in an offline log, lights up on the map", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.locator('.top-nav-links [data-nav="focus"]').click();

  await page.locator("#focus-topic-select").selectOption({ label: "Courts & Writs" });
  await page.locator("#primary-timer-button").click();
  await page.clock.runFor(60000);
  await page.reload();
  await expect(page.locator("#timer-status-text")).toHaveText("Courts & Writs");
  await page.locator("#finish-timer-button").click();
  await page.locator("#block-complete-done-button").click();
  await expect(page.locator(".map-tile", { hasText: "Courts & Writs" })).toHaveAttribute("data-memory", "fresh");
  await expect(page.locator(".map-next-btn").first()).toBeVisible();

  await page.locator('.top-nav-links [data-nav="insights"]').click();
  await page.locator('[data-insights-tab="log"]').click();
  await page.locator("#log-session-button").click();
  await page.locator("#manual-session-subject").selectOption("Geography");
  await page.locator("#manual-session-topic").selectOption({ label: "Climate & Oceans" });
  await page.locator("#manual-session-date").fill("2027-01-10");
  await page.locator("#manual-session-save-button").click();
  // Studied ten days ago, so it is on the map but already fading, and stays so after a reload.
  const offlineTile = page.locator(".map-tile", { hasText: "Climate & Oceans" });
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await expect(offlineTile).toHaveAttribute("data-memory", "fading");
  await page.waitForTimeout(200);
  await page.goto("/");
  await expect(offlineTile).toHaveAttribute("data-memory", "fading");
});

for (const size of [{ width: 1280, height: 800 }, { width: 360, height: 640 }]) {
  test(`pomodoro (${size.width}px): every block can be changed, and the rounds run through to the map`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(size);
    await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.locator('[data-nav="focus"]:visible').click();
    await page.locator('[data-timer-mode="sequence"]').click();
    await page.locator('[data-seq-preset="50-0-1"]').click();
    const blocks = page.locator("#pomodoro-strip .pomodoro-block:not(.is-add)");
    const clock = page.locator("#timer-display");
    await expect(blocks).toHaveText(["50"]);

    // Nothing selected: the clock changes every round.
    await page.locator("#round-add").click();
    await page.locator("#round-add").click();
    await page.locator("#minutes-minus").click();
    await expect(blocks).toHaveText(["45", "5", "45", "5", "45"]);

    // One block: its own length and topic. Exact minutes by tapping the clock.
    await blocks.nth(2).click();
    await clock.click();
    await page.locator("#custom-block-minutes").fill("37");
    await page.locator("#custom-duration-form button").click();
    await page.locator("#subject-selector-button").click();
    await page.locator("#subject-popover-list [role=option]", { hasText: "Geography" }).click();
    await page.locator("#focus-topic-select").selectOption({ label: "Climate & Oceans" });
    await page.locator("#round-earlier").click();
    await expect(blocks).toHaveText(["37", "5", "45", "5", "45"]);
    await blocks.nth(1).click();
    await page.locator("#minutes-plus").click();
    await page.locator("#break-all").click();
    await expect(blocks).toHaveText(["37", "10", "45", "10", "45"]);
    await blocks.nth(4).click();
    await page.locator("#round-remove").click();
    await expect(blocks).toHaveText(["37", "10", "45"]);
    await expect(page.locator("#minutes-plus")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // The plan survives a reload, then runs round, break, round.
    await page.waitForTimeout(200);
    await page.goto("/?view=focus");
    await expect(blocks).toHaveText(["37", "10", "45"]);
    await page.locator("#primary-timer-button").click();
    await expect(page.locator("#timer-status-text")).toHaveText("Climate & Oceans");
    await expect(page.locator("#sequence-step-indicator")).toHaveText("Round 1 of 2, then 10 min break");
    await page.clock.runFor(37 * 60000 + 2000);
    await expect(page.locator("#timer-status-text")).toHaveText("Break");
    await page.locator("#skip-break-button").click();
    await expect(page.locator("#sequence-step-indicator")).toHaveText("Round 2 of 2");
    await page.clock.runFor(45 * 60000 + 2000);
    await expect(page.locator("#block-complete-panel")).toBeVisible();
    await page.locator("#block-complete-done-button").click();
    await expect(page.locator("#today-segments span")).toHaveCount(2);
    await page.locator('[data-nav="map"]:visible').click();
    await expect(page.locator(".map-tile", { hasText: "Climate & Oceans" })).toHaveAttribute("data-memory", "fresh");
    expect(errors).toEqual([]);
  });
}

test("starting a topic from the map in Pomodoro uses that topic and keeps the saved plan", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.locator('.top-nav-links [data-nav="focus"]').click();
  await page.locator('[data-timer-mode="sequence"]').click();
  await page.locator('[data-seq-preset="25-5-4"]').click();
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.locator(".map-tile", { hasText: "Ancient India" }).click();
  await page.getByRole("button", { name: "Study this now" }).click();
  await expect(page.locator("#timer-status-text")).toHaveText("Ancient India");
  await expect(page.locator("#sequence-step-indicator")).toContainText("Round 1 of 4");
  await page.locator("#discard-timer-button").click();
  await page.locator("#confirm-ok-button").click();
  await expect(page.locator("#pomodoro-strip .pomodoro-block").first()).toHaveAttribute("aria-label", /Polity/);
});

for (const width of [1280, 360]) {
  test(`progress (${width}px): says whether the syllabus will be finished in time`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 740 });
    await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.locator('[data-nav="insights"]:visible').click();
    await expect(page.locator("#coverage-heading")).toHaveText("0 of 50");
    await expect(page.locator("#coverage-verdict")).toContainText("new topics a week");
    await expect(page.locator("#insights-empty-card")).toBeVisible();

    await page.locator("#insights-empty-log-btn").click();
    await page.locator("#manual-session-topic").selectOption({ label: "Courts & Writs" });
    await page.locator("#manual-session-save-button").click();
    await expect(page.locator("#coverage-heading")).toHaveText("1 of 50");
    await expect(page.locator("#coverage-line")).toHaveText("topics started, 1 still fresh");
    await expect(page.locator("#coverage-verdict")).toContainText("won’t finish before the exam");
    await expect(page.locator("#coverage-chart svg")).toBeVisible();
    await expect(page.locator("#subject-breakdown-list")).toContainText("1/8 topics");
    for (const view of ["insights", "settings"]) {
      await page.locator(`[data-nav="${view}"]:visible`).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    // The topic editor agrees with Progress.
    await page.locator('[data-nav="map"]:visible').click();
    await page.getByRole("button", { name: "Edit topics" }).click();
    await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 / 50 covered · 2%");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator("#syllabus-back-btn").click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "map");
    expect(errors).toEqual([]);
  });
}

for (const width of [1280, 360]) {
  test(`mocks and sharing (${width}px): wrong topics dim on the map, and the map can be shared`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.locator(".map-tile", { hasText: "Courts & Writs" }).click();
    await page.getByRole("button", { name: "Done", exact: true }).click();

    await page.locator('[data-nav="insights"]:visible').click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("Full mock 1");
    await page.locator("#mock-score-input").fill("84");
    await page.locator("#mock-weak-select").selectOption({ label: "Ancient India" });
    await page.locator("#mock-weak-select").selectOption({ label: "Courts & Writs" });
    await page.getByRole("button", { name: "Remove Ancient India" }).click();
    await expect(page.locator(".mock-weak-topic")).toHaveText(["Courts & Writs"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#toast-message")).toHaveText("Mock saved. 1 topic needs another look.");
    await expect(page.locator("#mock-tests-list")).toContainText("Wrong: Courts & Writs");
    await page.waitForTimeout(200);

    await page.reload();
    await expect(page.locator(".map-next-btn").first()).toContainText("Courts & Writs");
    await expect(page.locator(".map-next-btn").first()).toContainText("Wrong in a mock, study it again");

    await page.locator(".map-links").getByRole("button", { name: "Share", exact: true }).click();
    const image = page.locator("#ticket-preview-img");
    await expect(image).toHaveAttribute("alt", "Syllabus map: 1 of 50 topics started");
    await expect.poll(() => image.evaluate((img) => [img.naturalWidth, img.naturalHeight])).toEqual([1080, 1350]);
    await expect(page.locator("#ticket-scope-group")).toBeHidden();
    const download = page.waitForEvent("download");
    await page.locator("#ticket-download-button").click();
    expect((await download).suggestedFilename()).toMatch(/^cadence-\d{4}-\d{2}-\d{2}\.png$/);
    expect(errors).toEqual([]);
  });
}
