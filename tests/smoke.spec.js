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

test("first visit opens onboarding in Dark mode and skipping lands on the Focus timer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("#onboarding-backdrop")).toBeVisible();
  await page.locator("#onboarding-skip-button").click();
  await expect(page.locator("#onboarding-backdrop")).toBeHidden();
  await expect(page.locator("#focus-heading")).toBeVisible();
  await expect(page.locator("#primary-timer-button")).toBeEnabled();
  await expect(page.locator("#subject-selector-label")).toHaveText("General");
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

  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
  await startAndSaveSession(page);
  await page.locator('[data-nav="settings"]').first().click();

  const downloadPromise = page.waitForEvent("download");
  await page.locator("#export-button").click();
  const download = await downloadPromise;
  const backupPath = await download.path();

  const cleanContext = await browser.newContext();
  const cleanPage = await cleanContext.newPage();
  await cleanPage.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");

  // Dismiss onboarding if shown on fresh visit
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }

  // Navigate to Settings, verify feedback link inside Data & Shortcuts, and apply GATE CS preset
  await page.locator('[data-nav="settings"]').first().click();
  const ctaLink = page.locator("a.setting-link-btn");
  await expect(ctaLink).toHaveText("Share Feedback & Early Access");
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
    await page.goto("/");
    await skipOnboardingIfVisible(page);

    // Default explicit active mode pill on Focus (Learn)
    await expect(page.locator('[data-mode="learn"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator('[data-mode="practice"]').click();
    await expect(page.locator('[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");

    // Sequence mode: presets separated from + Study / + Break, disabled first ↑ and last ↓
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#sequence-builder")).toBeVisible();
    await expect(page.locator(".sequence-presets-row button")).toHaveCount(3);
    await expect(page.locator(".sequence-add-row button")).toHaveCount(2);
    await expect(page.locator(".sequence-step-row").first().locator('button:has-text("↑")')).toBeDisabled();
    await expect(page.locator(".sequence-step-row").last().locator('button:has-text("↓")')).toBeDisabled();
    await page.locator("#sequence-add-study-btn").click();
    await expect(page.locator(".sequence-step-row").last().locator('button:has-text("↓")')).toBeDisabled();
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
    await expect(page.locator("#stamp-note-input")).toHaveValue("Initial note");
    await page.locator('[data-stamp-mode="revise"]').click();
    await page.locator("#stamp-note-input").fill("Edited post-session note");
    await page.locator("#block-complete-done-button").click();

    // Verify Study Balance & Overview show updated mode & total
    await page.locator('[data-nav="insights"]').first().click();
    await expect(page.locator("#session-modes-panel")).toBeVisible();
    await expect(page.locator("#session-modes-legend")).toContainText("Revise");
    await expect(page.locator("#stat-best-streak")).toContainText("≥15m/day");

    // Verify Study Log timed session edit locks date, time, duration, and source (Timed)
    // while allowing subject, mode, and note edits
    await page.locator('[data-insights-tab="log"]').click();
    const editTimedBtn = page.locator("#study-log-groups .session-action-btn").first();
    await expect(editTimedBtn).toBeVisible();
    await editTimedBtn.click();
    await expect(page.locator("#session-dialog-backdrop")).toBeVisible();
    await expect(page.locator("#manual-session-date")).toBeDisabled();
    await expect(page.locator("#manual-session-time")).toBeDisabled();
    await expect(page.locator("#manual-session-minutes")).toBeDisabled();
    await expect(page.locator('[data-manual-source="timed"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-manual-source="timed"]')).toBeDisabled();
    await expect(page.locator('[data-manual-source="offline"]')).toBeDisabled();
    await expect(page.locator("#manual-session-lock-note")).toBeVisible();
    await page.locator("#manual-session-note").fill("Updated in modal");
    await page.locator("#manual-session-save-button").click();
    await expect(page.locator("#study-log-groups")).toContainText("Updated in modal");

    // Verify offline session allows editing duration/date/time/note while keeping source locked to Offline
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

    // Verify Settings storage status row & unambiguous date trigger
    await page.locator('[data-nav="settings"]').first().click();
    await expect(page.locator("#storage-backup-status")).toContainText("Storage: IndexedDB");
    await expect(page.locator("#storage-backup-status")).toContainText("Last JSON backup:");
    await expect(page.locator("#exam-date-display")).toHaveText("Set date");

    // Reload and verify persisted edits
    await page.reload();
    await skipOnboardingIfVisible(page);
    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="log"]').click();
    await expect(page.locator("#study-log-groups")).toContainText("Updated in modal");
    await page.locator('[data-insights-tab="revisions"]').click();
    await expect(page.locator("#mock-tests-list")).toContainText("Mock A Edited");

    expect(errors).toEqual([]);
  });

  test("mobile (390x844): Due for Revision + Log offline visible, no horizontal overflow, heatmap & Daily Trend clean", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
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

    // Insights Overview: explicitly select Overview sub-tab (Insights remembers last-visited sub-tab)
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="overview"]').click();
    await expect(page.locator("#heatmap-panel")).toBeVisible();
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
