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

test("timer view opens in Light mode with zero onboarding overlay and wordmark-only brand", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator("#onboarding-backdrop")).toHaveCount(0);
  await expect(page.locator(".cadence-mark")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand svg")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand")).toHaveText("paperlamp");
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

  await page.locator('[data-nav="insights"]:visible').click();
  await page.locator('[data-insights-tab="log"]').click();
  await page.locator("#log-session-button").click();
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
  await expect(page.locator("body")).toContainText("paperlamp");
  await expect(page.locator("#primary-timer-button")).toHaveCount(1);
});

test("UPSC set-up from Profile survives a reload, and no other exam can be picked", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");

  // Dismiss onboarding if shown on fresh visit
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }

  // Navigate to Settings, verify feedback link inside Data & Shortcuts, and set up UPSC
  await page.locator('[data-nav="settings"]').first().click();
  const ctaLink = page.locator("a.setting-link-btn");
  await expect(ctaLink).toHaveText("Send");
  await expect(ctaLink).toHaveAttribute("href", "https://tally.so/r/2jkqp9");

  await expect(page.locator("body")).not.toContainText("Change exam");
  await page.locator("#upsc-setup-button").click();
  await expect(page.locator("#upsc-setup-row")).toBeHidden();

  // The date is the one UPSC announced
  await expect(page.locator("#exam-name")).toHaveText("UPSC Prelims");
  await expect(page.locator("#exam-date-input")).toHaveValue("2027-05-23");
  await page.locator("#exam-date-input").fill("2027-05-30");
  await expect(page.locator("#exam-date-display")).toContainText("30 May 2027");

  // Go to Focus and hard-reload: saved exam, subjects, and 6h daily goal must hydrate immediately
  await page.locator('[data-nav="focus"]').first().click();
  await page.reload();
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("#exam-name")).toHaveText("UPSC Prelims");
  await expect(page.locator("#panel-goal-ratio-button")).toHaveText("0 / 8h");
  await expect(page.locator("#exam-date-input")).toHaveValue("2027-05-30");

  // Single compact Subject Selector popover lists all 8 UPSC subjects
  await page.locator("#subject-selector-button").click();
  await expect(page.locator("#subject-popover")).toBeVisible();
  await expect(page.locator("#subject-popover-list .subject-option")).toHaveCount(8);

  // Mobile (390x844): selector stays compact and switches subject cleanly
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#subject-popover-list .subject-option", { hasText: "CSAT" }).click();
  await page.locator(".topic-option").first().click();
  await expect(page.locator("#subject-popover")).toBeHidden();
  await expect(page.locator("#topic-selector-label")).not.toHaveText("Choose a topic");
  await expect(page.locator("#subject-selector-label")).toHaveText("CSAT");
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
    await page.locator("#subject-selector-button").click();
    await page.locator('[data-mode="practice"]').click();
    await expect(page.locator('[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");

    // Pomodoro: three quick setups, no per-block buttons
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#pomodoro-presets [data-seq-preset]")).toHaveCount(3);
    await expect(page.locator("#sequence-auto-plan-btn")).toBeHidden();
    await expect(page.locator("#subject-popover")).toBeHidden();

    // Back to Stopwatch -> start, run >10s, finish, edit mode & note inside SESSION LOGGED
    await page.locator('[data-timer-mode="stopwatch"]').click();
    await page.locator("#subject-selector-button").click();
    await expect(page.locator("#mode-selector")).toBeVisible();
    await page.locator("#session-note-input").fill("Initial note");
    await page.keyboard.press("Escape");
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
    await expect(page.locator("#session-modes-bar")).toContainText("Revise");
    await expect(page.locator("#stat-streak")).toContainText("Study 15 minutes in a day to start a streak");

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

  test("mobile (390x844): due revision on Progress, no horizontal overflow, heatmap & Daily Trend clean", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?view=focus");
    await skipOnboardingIfVisible(page);

    // Seed a due-today revision & 10h+ sessions across last 7 days via offline log and revision modal
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="log"]').click();
    await page.locator("#log-session-button").click();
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

    await expect(page.locator("#revision-queue-list")).toContainText("Operating Systems Scheduling");
    await page.locator('[data-nav="focus"]').last().click();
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

    // Tapping a day in the chart or the dots shows what was studied
    await page.locator("#weekly-chart-container .chart-bar-group").last().click();
    await expect(page.locator("#day-detail")).toContainText("Long day study");
    await expect(page.locator(".heat-cell.is-selected")).toHaveCount(1);
    await page.locator(".heat-cell.is-selected").click();
    await expect(page.locator("#day-detail")).toBeHidden();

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

  test("desktop: mock to planned revision to auto-planned Pomodoro", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

    // Set up UPSC so subjects and weekly targets exist
    await page.locator('[data-nav="settings"]').first().click();
    await page.locator("#upsc-setup-button").click();

    // Log a mock test
    const tomorrowLocal = await page.evaluate(() => {
      const today = window.DFTCore.getLocalDateString(new Date());
      return window.DFTCore.addLocalDays(today, 1);
    });
    const todayLocal = await page.evaluate(() => window.DFTCore.getLocalDateString(new Date()));

    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("Mock 1");
    await page.locator("#mock-score-input").fill("58");
    await page.locator("#mock-max-input").fill("100");
    await page.locator("#mock-note-input").fill("Deadlocks and Bankers algorithm");
    // With a syllabus, wrong topics come from the topic list instead of a typed one.
    await expect(page.locator("#mock-weak-field")).toBeVisible();
    await expect(page.locator(".mock-queue-summary")).toBeHidden();
    await page.locator("#mock-save-button").click();
    await expect(page.locator("#toast-message")).toHaveText("Logged Mock 1");

    // Click "+ Queue" on the Mock Test row -> modal pre-fills mock note & +1d due date
    await page.locator("#mock-tests-list .mock-queue-btn").first().click();
    await expect(page.locator("#revision-dialog-backdrop")).toBeVisible();
    await expect(page.locator("#revision-topic-input")).toHaveValue("Deadlocks and Bankers algorithm");
    await expect(page.locator("#revision-due-input")).toHaveValue(tomorrowLocal);
    // Change to today so it is due immediately
    await page.locator("#revision-subject-select").selectOption("Polity");
    await page.locator("#revision-due-input").fill(todayLocal);
    await page.locator("#revision-form button[type='submit']").click();
    await expect(page.locator("#revision-queue-counts")).toContainText("1 due · 0 upcoming");

    // The map offers a revision planned for today before its own suggestions
    await page.locator('[data-nav="map"]').first().click();
    await expect(page.locator(".map-next-btn").first()).toContainText("Deadlocks and Bankers algorithm");
    await expect(page.locator(".map-next-btn").first()).toContainText("You planned to revise this");
    await page.locator('[data-nav="focus"]').first().click();

    // Auto-plan builds backlog sequence with valid arrow states
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#sequence-auto-plan-btn")).toBeEnabled();
    await page.locator("#sequence-auto-plan-btn").click();
    const blocks = page.locator("#pomodoro-strip .pomodoro-block:not(.is-add)");
    await expect(blocks).toHaveText(["25", "5", "50", "10", "50"]);
    await expect(blocks.nth(0)).toHaveAttribute("aria-label", /Polity/);
    await blocks.nth(2).click();
    await expect(page.locator("#subject-selector-label")).toHaveText("Economy");
    await expect(page.locator("#toast-message")).toContainText("Planned 3 blocks from due revision & weekly targets");

    expect(errors).toEqual([]);
  });

  test("mobile (390x844): Auto-plan & Mock + revision have zero horizontal overflow", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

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

    await expect(page.locator("#revision-queue-list")).toContainText("Sectional Mock");
    await page.locator('[data-nav="focus"]').last().click();
    const focusOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(focusOverflow).toBe(true);

    // Set up UPSC so there are weekly targets to plan from
    await page.locator('[data-nav="settings"]').last().click();
    await page.locator("#upsc-setup-button").click();
    await page.locator('[data-nav="focus"]').last().click();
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

test("UPSC set-up fills the topic editor, preserves Covered status on re-apply and reload with zero duplicates", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await dismissOnboardingIfVisible(page);

  await page.locator('.top-nav-links [data-nav="map"]').click();
  await page.goto("/?view=syllabus");
  await page.evaluate(() => startUpscMap());

  await expect(page.locator("#syllabus-pack-meta")).toContainText("UPSC Prelims");
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(50);
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 / 50 covered · 0%");

  // Mark one topic Covered and wait for IndexedDB commit
  const targetRow = page.locator(".syllabus-topic-row", { hasText: "Courts & Writs" });
  await targetRow.locator(".syllabus-topic-info").click();
  await targetRow.locator('[data-topic-status="covered"]').click();
  await expect(targetRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 / 50 covered · 2%");

  // Set up UPSC again and verify zero duplicates and Covered status preserved
  await page.evaluate(() => startUpscMap());
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(50);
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
          const match = all.find((t) => t.name === "Courts & Writs");
          resolve(all.length === 50 && Boolean(match && match.status === "covered"));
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
  await expect(page.locator("#syllabus-pack-meta")).toContainText("UPSC Prelims");
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(50);
  await expect(
    page.locator(".syllabus-topic-row", { hasText: "Courts & Writs" }).locator('[data-topic-status="covered"]')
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

  await page.locator("#subject-selector-button").click();
  await page.locator(".topic-option", { hasText: "Courts & Writs" }).click();
  await expect(page.locator("#topic-selector-label")).toHaveText("Courts & Writs");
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
    await page.locator(".topic-option", { hasText: "Climate & Oceans" }).click();
    await expect(page.locator("#subject-popover")).toBeHidden();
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
    expect((await download).suggestedFilename()).toMatch(/^paperlamp-\d{4}-\d{2}-\d{2}\.png$/);
    expect(errors).toEqual([]);
  });
}

for (const size of [{ width: 1280, height: 800 }, { width: 360, height: 640 }]) {
  test(`timer (${size.width}px): only the time sits in the box, Start wears the subject's colour, and the size is kept`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize(size);
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.locator('[data-nav="focus"]:visible').click();
    const clock = page.locator("#timer-display");
    const start = page.locator("#primary-timer-button");
    const colour = () => start.evaluate((button) => getComputedStyle(button).backgroundColor);
    const inside = () =>
      page.evaluate(() => {
        const page = document.documentElement;
        const today = document.querySelector("#right-panel").getBoundingClientRect();
        const tabs = document.querySelector(".tab-bar").getBoundingClientRect();
        const floor = tabs.height > 0 ? tabs.top : window.innerHeight;
        return page.scrollWidth <= window.innerWidth && today.bottom <= floor + 1;
      });

    const box = page.locator("#timer-ring-shell");
    expect((await box.innerText()).trim()).toBe("00:00");
    expect((await box.boundingBox()).width).toBeLessThanOrEqual(660);
    expect(await inside()).toBe(true);

    const polity = await colour();
    await page.locator("#subject-selector-button").click();
    await page.locator("#subject-popover-list [role=option]", { hasText: "Geography" }).click();
    await page.locator(".topic-option", { hasText: "Climate & Oceans" }).click();
    expect(await colour()).not.toBe(polity);

    const before = (await clock.boundingBox()).height;
    await page.locator("#clock-size-button").click();
    await page.locator("#clock-size-slider").fill("70");
    await page.keyboard.press("Escape");
    expect((await clock.boundingBox()).height).toBeLessThan(before * 0.8);
    await page.waitForTimeout(300);
    await page.goto("/?view=focus");
    await expect(page.locator("#clock-size-slider")).toHaveValue("70");
    expect((await clock.boundingBox()).height).toBeLessThan(before * 0.8);

    await page.locator('[data-timer-mode="sequence"]').click();
    await page.locator('[data-seq-preset="25-5-4"]').click();
    expect(await inside()).toBe(true);
    // Starting leaves the box where it was, with nothing but the time in it.
    const boxBefore = await box.boundingBox();
    await start.click();
    await expect(page.locator("#timer-status")).toBeVisible();
    await expect(page.locator("#minutes-plus")).toBeHidden();
    expect(await box.evaluate((node) => node.contains(document.querySelector("#timer-status")))).toBe(false);
    expect(Math.abs((await box.boundingBox()).y - boxBefore.y)).toBeLessThan(3);
    await page.locator("#zen-toggle-button").click();
    await expect(page.locator("body")).toHaveClass(/is-zen/);
    await expect(page.locator("#top-nav")).toBeHidden();
    await page.locator("#zen-exit-pill").click();
    await expect(page.locator("body")).not.toHaveClass(/is-zen/);
    expect(errors).toEqual([]);
  });
}

test("someone who once picked another exam can move to UPSC, and only UPSC topics stay on the map", async ({ page }) => {
  await page.goto("/?view=settings");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => {
    const preset = window.DFTCore.EXAM_PRESETS.find((item) => item.id === "gate");
    applyExamPreset(Object.assign({ packId: "gate" }, preset));
  });
  await expect(page.locator("#exam-name")).toContainText("GATE");
  await page.locator("#upsc-setup-button").click();
  await expect(page.locator("#exam-name")).toHaveText("UPSC Prelims");
  await expect(page.locator("#upsc-setup-row")).toBeHidden();
  await page.locator('[data-nav="map"]:visible').click();
  await expect(page.locator("#map-root")).toContainText("Courts & Writs");
  await expect(page.locator("#map-root")).not.toContainText("Sorting, Searching & Hashing");
});

test.describe("timer stays honest and never gets stuck", () => {
  async function openTimer(page) {
    await page.clock.install({ time: new Date("2026-12-29T18:00:00") });
    await page.goto("/?view=focus");
    await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  }

  async function startPomodoro(page) {
    await page.locator('[data-timer-mode="sequence"]').click();
    await page.locator('[data-seq-preset="25-5-4"]').click();
    await page.locator("#primary-timer-button").click();
  }

  async function passTime(page, seconds) {
    await page.clock.fastForward(seconds * 1000);
    await page.clock.runFor(1500);
  }

  test("a Pomodoro finished in the first seconds leaves Stopwatch free to pick", async ({ page }) => {
    await openTimer(page);
    await startPomodoro(page);
    await page.locator("#finish-timer-button").click();
    await expect(page.locator("#toast-message")).toHaveText("Too short to save");
    await page.locator('[data-timer-mode="stopwatch"]').click();
    await expect(page.locator('[data-timer-mode="stopwatch"]')).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#timer-display")).toHaveText("00:00");
  });

  test("Stopwatch is still picked after a session and its break", async ({ page }) => {
    await openTimer(page);
    await page.locator("#primary-timer-button").click();
    await passTime(page, 1500);
    await page.locator("#finish-timer-button").click();
    await page.locator("[data-break-minutes]").first().click();
    await passTime(page, 400);
    await expect(page.locator('[data-timer-mode="stopwatch"]')).toHaveAttribute("aria-pressed", "true");
  });

  test("a reload in the middle of a Pomodoro keeps the remaining rounds", async ({ page }) => {
    await openTimer(page);
    await startPomodoro(page);
    await passTime(page, 600);
    await page.waitForTimeout(200);
    await page.reload();
    await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
    await expect(page.locator("#sequence-step-indicator")).toContainText("Round 1 of 4");
    await passTime(page, 910);
    await expect(page.locator("#sequence-step-indicator")).toContainText("Break after round 1");
  });

  test("rounds that end while the phone sleeps are all counted, once each", async ({ page }) => {
    await openTimer(page);
    await startPomodoro(page);
    await passTime(page, 3 * 3600);
    await expect(page.locator("#toast-message")).toHaveText("4 rounds finished while you were away");
    const saved = await page.evaluate(() => state.sessions.map((session) => session.durationSeconds));
    expect(saved).toEqual([1500, 1500, 1500, 1500]);
  });

  test("two open tabs save a round once and stop together", async ({ context, page }) => {
    await openTimer(page);
    const other = await context.newPage();
    await other.goto("/?view=focus");
    await expect(other.locator("body")).toHaveAttribute("data-hydrated", "ready");
    await startPomodoro(page);
    const tick = async () => {
      for (let i = 0; i < 4; i += 1) {
        await page.clock.runFor(200);
        await page.waitForTimeout(60);
      }
    };
    await tick();
    await expect(other.locator("#finish-timer-button")).toBeVisible();
    await page.clock.fastForward(1510 * 1000);
    await tick();
    for (const tab of [page, other]) {
      expect(await tab.evaluate(() => state.sessions.length)).toBe(1);
      expect(await tab.evaluate(() => state.sequenceRun.currentIndex)).toBe(1);
    }
    await page.locator("#end-sequence-button").click();
    await tick();
    await expect(other.locator("#primary-timer-button")).toHaveText("Start");
    await expect(other.locator("#primary-timer-button")).toBeVisible();
  });
});
