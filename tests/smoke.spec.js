const { test, expect } = require("@playwright/test");
const http = require("node:http");

async function dismissOnboardingIfVisible(page) {
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
    await expect(page.locator("#onboarding-backdrop")).toBeHidden();
  }
}

// Right after setup the map asks one question: how many hours a day.
async function answerHours(page, hours = 4) {
  await page.getByRole("button", { name: hours + " hours a day" }).click();
}

async function logMock(page, title, score) {
  await page.locator("#log-mock-button").click();
  await page.locator("#mock-title-input").fill(title);
  await page.locator("#mock-score-input").fill(String(score));
  await page.locator("#mock-save-button").click();
}

async function addPlannedRevision(page, topic) {
  await page.evaluate((name) => {
    const today = Core.getLocalDateString(new Date());
    const made = Core.createRevisionItem({ subject: "Polity", topic: name, dueDate: today }, { nowMs: Date.now(), referenceDate: new Date() });
    state.revisionQueue.push(made.item);
    saveRevisionQueue(state.revisionQueue);
  }, topic);
}

async function startAndSaveSession(page) {
  await dismissOnboardingIfVisible(page);
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#primary-timer-button")).toHaveText("Pause");
  await page.waitForTimeout(10_200);
  await page.locator("#primary-timer-button").click();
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

test("timer view opens with zero onboarding overlay and wordmark-only brand", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  await expect(page.locator("#onboarding-backdrop")).toHaveCount(0);
  await expect(page.locator(".cadence-mark")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand svg")).toHaveCount(0);
  await expect(page.locator(".top-nav-brand")).toHaveText("paperlamp");
  await expect(page.locator("#focus-heading")).toBeVisible();
  await expect(page.locator("#primary-timer-button")).toBeEnabled();
  // Whoever skips the map still gets the UPSC subjects.
  await expect(page.locator("#subject-selector-label")).toHaveText("Polity");
  await expect(page.locator("#toast")).toBeHidden();
  await page.locator('[data-nav="settings"]').first().click();
  await expect(page.locator("#exam-name")).toHaveText("UPSC Prelims");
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
  await expect(page.locator("#study-log-groups")).toContainText("Polity");
  await page.reload();
  await dismissOnboardingIfVisible(page);
  await page.locator('[data-nav="insights"]').first().click();
  await page.locator('[data-insights-tab="log"]').click();
  await expect(page.locator("#study-log-count")).toContainText("1 session");
  await expect(page.locator("#study-log-groups")).toContainText("Polity");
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
  await expect(cleanPage.locator("#study-log-groups")).toContainText("Polity");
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

test("UPSC is set up from the first visit, survives a reload, and no other exam can be picked", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?view=focus");

  // Dismiss onboarding if shown on fresh visit
  const skipBtn = page.locator("#onboarding-skip-button");
  if (await skipBtn.isVisible().catch(() => false)) {
    await skipBtn.click();
  }

  // UPSC is there without asking, also when the first page is the timer
  await page.locator('[data-nav="settings"]').first().click();
  const ctaLink = page.locator("a.setting-link-btn");
  await expect(ctaLink).toHaveText("Send");
  await expect(ctaLink).toHaveAttribute("href", "https://tally.so/r/2jkqp9");

  await expect(page.locator("body")).not.toContainText("Change exam");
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
  await expect(page.locator("#panel-goal-ratio-button")).toHaveText("0 / 4h");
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

  test("desktop: active mode pill, timer finish with its note and mode, Study Balance, Sequence edge states, CRUD modals & reload persistence", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?view=focus");
    await skipOnboardingIfVisible(page);

    // Default explicit active mode pill on Focus (Learn)
    await expect(page.locator('[data-mode="learn"]')).toHaveAttribute("aria-pressed", "true");
    await page.locator("#subject-selector-button").click();
    await page.locator('[data-mode="practice"]').click();
    await expect(page.locator('[data-mode="practice"]')).toHaveAttribute("aria-pressed", "true");

    // Pomodoro: ready plans first, the numbers only under Custom
    await page.locator('[data-timer-mode="sequence"]').click();
    await expect(page.locator("#pomodoro-presets [data-seq-preset]")).toHaveCount(2);
    await expect(page.locator("#sequence-auto-plan-btn")).toBeVisible();
    await expect(page.locator("#pomodoro-numbers")).toBeHidden();
    await expect(page.locator("#subject-popover")).toBeHidden();

    // Back to Stopwatch -> start, run >10s and finish
    await page.locator('[data-timer-mode="stopwatch"]').click();
    await page.locator("#subject-selector-button").click();
    await expect(page.locator("#mode-selector")).toBeVisible();
    await page.locator("#session-note-input").fill("Timed note");
    await page.keyboard.press("Escape");
    await page.locator("#primary-timer-button").click();
    await expect(page.locator("#primary-timer-button")).toHaveText("Pause");
    await page.waitForTimeout(10_200);
    await page.locator("#primary-timer-button").click();
    await page.locator("#finish-timer-button").click();

    await expect(page.locator("#block-complete-panel")).toBeVisible();
    await expect(page.locator(".stamp-break-label")).toHaveText("Start break");
    await expect(page.locator('[data-break-minutes="5"]')).not.toHaveClass(/is-recommended/);
    // Only what matters: how clear it was, a break, Done, and Undo.
    await expect(page.locator("#block-complete-panel button:visible")).toHaveText(["Undo", "Unclear", "Partial", "Clear", "5m", "10m", "15m", "Done"]);
    await page.locator("#block-complete-done-button").click();

    // Verify Study Balance & Overview show the mode & total
    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="week"]').click();
    await expect(page.locator("#session-modes-panel")).toBeVisible();
    await expect(page.locator("#session-modes-bar")).toContainText("Practice");
    await expect(page.locator("#stat-streak")).toContainText("Study 15 minutes in a day to start a streak");

    // Timed sessions are strictly immutable in Study Log: NO Edit button, Delete only
    await page.locator('[data-insights-tab="log"]').click();
    const timedRow = page.locator("#study-log-groups .session-row", { hasText: "Timed note" });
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
    await expect(page.locator("#map-heading")).toHaveText("What went wrong?");
    await page.getByRole("button", { name: "Done", exact: true }).click();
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
    await expect(page.locator("#exam-date-display")).toHaveText("23 May 2027");

    // Reload and verify persisted edits
    await page.reload();
    await skipOnboardingIfVisible(page);
    await page.locator('[data-nav="insights"]').first().click();
    await page.locator('[data-insights-tab="log"]').click();
    await expect(page.locator("#study-log-groups")).toContainText("Offline edited");
    await expect(page.locator("#study-log-groups")).toContainText("Timed note");
    await page.locator('[data-insights-tab="revisions"]').click();
    await expect(page.locator("#mock-tests-list")).toContainText("Mock A Edited");

    expect(errors).toEqual([]);
  });

  test("mobile (390x844): due revision, no horizontal overflow, heatmap & Daily Trend clean", async ({ page }) => {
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

    await addPlannedRevision(page, "Operating Systems Scheduling");
    await page.locator('[data-nav="focus"]').last().click();
    const focusOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(focusOverflow).toBe(true);

    // Week: the grid of the last 7 days & circular dots
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="week"]').click();
    await expect(page.locator("#heatmap-panel")).toBeVisible();
    const isCircularDot = await page.locator(".heat-cell").first().evaluate((el) => getComputedStyle(el).borderRadius === "50%");
    expect(isCircularDot).toBe(true);
    await expect(page.locator(".week-day").last()).toContainText("10h30");
    const insightsOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(insightsOverflow).toBe(true);

    // Tapping a day in the week or the dots shows what was studied
    await page.locator(".week-day").last().click();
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

  test("desktop: an old planned revision stays on the day and in the auto-planned Pomodoro", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

    await addPlannedRevision(page, "Fake news");
    await addPlannedRevision(page, "Deadlocks and Bankers algorithm");

    // The map offers a revision planned for today before its own suggestions
    await page.locator('[data-nav="map"]').first().click();
    await answerHours(page);
    const rows = page.locator(".plan-row:not(.is-daily)");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("You planned to revise this");

    // One can be taken off or marked as revised right there.
    await rows.filter({ hasText: "Fake news" }).locator(".plan-words").click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(rows).toHaveCount(1);
    await rows.first().locator(".plan-words").click();
    await page.getByRole("button", { name: "I’ve revised this" }).click();
    await expect(rows).toHaveCount(0);
    await page.locator("#toast-undo-button").click();
    await expect(rows).toHaveText([/Deadlocks and Bankers algorithm/]);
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

  test("mobile (390x844): a mock without topics, and Auto-plan, have zero horizontal overflow", async ({ page }) => {
    const errors = attachErrorListeners(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/?view=focus");
    await dismissOnboardingIfVisible(page);

    // Someone who removed every topic has none to tap, so the mock is simply saved.
    await page.evaluate(() => { state.topics = []; });
    await page.locator('[data-nav="insights"]').last().click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await logMock(page, "Sectional Mock", 40);
    await expect(page.locator("#mock-tests-list")).toContainText("Sectional Mock");
    await expect(page.locator(".mock-wrong-btn")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator('[data-nav="focus"]').last().click();
    const focusOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(focusOverflow).toBe(true);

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
  await expect(page.locator("#primary-timer-button")).toHaveText("Pause");
  await page.waitForTimeout(10_200);
  await page.locator("#primary-timer-button").click();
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
  await expect(page.locator("#syllabus-heading")).toHaveText("Subjects and topics");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 of 50 topics covered");
  await page.evaluate(() => { state.topics = []; state.labels = ["General"]; renderAll(); });

  // Add two topics under General
  await page.locator("#syllabus-topic-input").fill("Linear Algebra");
  await page.locator("#syllabus-add-btn").click();
  await page.locator("#syllabus-topic-input").fill("Probability");
  await page.locator("#syllabus-add-btn").click();
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 of 2 topics covered");

  // Change Linear Algebra status: Covered -> Proficient
  const laRow = page.locator(".syllabus-topic-row", { hasText: "Linear Algebra" });
  await laRow.locator(".syllabus-topic-info").click();
  await laRow.locator('[data-topic-status="covered"]').click();
  await expect(laRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 of 2 topics covered");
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
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 of 1 topics covered");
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
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => startUpscMap());

  await expect(page.locator("#syllabus-pack-meta")).toContainText("UPSC Prelims");
  await expect(page.locator(".syllabus-topic-row")).toHaveCount(50);
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 of 50 topics covered");

  // Mark one topic Covered and wait for IndexedDB commit
  const targetRow = page.locator(".syllabus-topic-row", { hasText: "Courts & Writs" });
  await targetRow.locator(".syllabus-topic-info").click();
  await targetRow.locator('[data-topic-status="covered"]').click();
  await expect(targetRow.locator('[data-topic-status="covered"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#syllabus-coverage-summary")).toHaveText("1 of 50 topics covered");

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
    const known = page.locator("#map-root .map-tile").first();
    await known.click();
    await expect(known).toHaveAttribute("data-memory", "fresh");
    await page.locator(".map-side .btn-primary").click();

    const target = page.locator("#map-root .map-tile", { hasText: "Inflation & Jobs" });
    if (size.width < 1024) {
      // Subjects are colour strips on a phone; tapping one shows its topic names.
      await expect(page.locator("#map-root .map-tile-name", { hasText: "Inflation & Jobs" })).toBeHidden();
      await page.locator(".map-subject-btn", { hasText: "Economy" }).click();
      await expect(page.locator("#map-root .map-tile-name", { hasText: "Inflation & Jobs" })).toBeVisible();
    }
    await target.click();
    await page.getByRole("button", { name: "Study this now" }).click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "focus");
    await page.clock.runFor(12 * 60000);
    await expect(page.locator("#timer-status-text")).toHaveText("Inflation & Jobs");
    await page.locator("#primary-timer-button").click();
    await page.locator("#finish-timer-button").click();
    await expect(page.locator("#stamp-subject-name")).toHaveText("Inflation & Jobs");
    await expect(page.locator("#stamp-memory-line")).toContainText("12 min of 8 hours done. Starts fading in about 3 days");
    await page.locator('[data-confidence="low"]').click();
    await expect(page.locator("#stamp-memory-line")).toContainText("2 days");
    await page.locator('[data-confidence="high"]').click();
    await expect(page.locator("#stamp-memory-line")).toContainText("5 days");
    await page.locator("#block-complete-done-button").click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "map");
    await expect(target).toHaveAttribute("data-memory", "fresh");
    // One session adds its minutes. It never finishes a topic.
    expect(await page.evaluate(() => getTopicMemoryNow(state.topics.find((topic) => topic.name === "Inflation & Jobs")).studiedMinutes)).toBe(12);
    await expect(page.locator(".map-row", { hasText: "Economy" }).first().locator(".map-count")).toHaveText("0 of 64h");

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
  await page.clock.runFor(12 * 60000);
  await page.reload();
  await expect(page.locator("#timer-status-text")).toHaveText("Courts & Writs");
  await page.locator("#primary-timer-button").click();
  await page.locator("#finish-timer-button").click();
  await page.locator("#block-complete-done-button").click();
  await expect(page.locator("#map-root .map-tile", { hasText: "Courts & Writs" })).toHaveAttribute("data-memory", "fresh");
  await page.locator('.top-nav-links [data-nav="insights"]').click();
  await page.locator('[data-insights-tab="log"]').click();
  await page.locator("#log-session-button").click();
  await page.locator("#manual-session-subject").selectOption("Geography");
  await page.locator("#manual-session-topic").selectOption({ label: "Climate & Oceans" });
  await page.locator("#manual-session-date").fill("2027-01-10");
  await page.locator("#manual-session-save-button").click();
  // Studied ten days ago, so it is on the map but already fading, and stays so after a reload.
  const offlineTile = page.locator("#map-root .map-tile", { hasText: "Climate & Oceans" });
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
    const blocks = page.locator("#pomodoro-strip .pomodoro-block:not(.is-add)");
    const clock = page.locator("#timer-display");

    // Custom, or a tap on the clock: three numbers shape the whole Pomodoro.
    await expect(page.locator("#pomodoro-study")).toBeHidden();
    await clock.click();
    await expect(page.locator("#pomodoro-study")).toBeFocused();
    await page.keyboard.type("50");
    await page.locator("#pomodoro-break").fill("5");
    await page.locator("#pomodoro-rounds").fill("3");
    await expect(blocks).toHaveText(["50", "5", "50", "5", "50"]);
    await page.locator("#minutes-minus").click();
    await expect(blocks).toHaveText(["45", "5", "45", "5", "45"]);

    // One block: its own length and topic.
    await blocks.nth(2).click();
    await clock.click();
    await expect(page.locator("#block-minutes")).toBeFocused();
    await page.keyboard.type("37");
    await page.locator("#subject-selector-button").click();
    await page.locator("#subject-popover-list [role=option]", { hasText: "Geography" }).click();
    await page.locator(".topic-option", { hasText: "Climate & Oceans" }).click();
    await expect(page.locator("#subject-popover")).toBeHidden();
    await page.locator("#round-earlier").click();
    await expect(blocks).toHaveText(["37", "5", "45", "5", "45"]);
    await blocks.nth(1).click();
    await page.locator("#round-done").click();
    await page.locator("#pomodoro-break").fill("10");
    await expect(page.locator("#pomodoro-study")).toHaveValue("");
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
    await expect(page.locator("#map-root .map-tile", { hasText: "Climate & Oceans" })).toHaveAttribute("data-memory", "fresh");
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
  await page.locator("#map-root .map-tile", { hasText: "Ancient India" }).click();
  await page.getByRole("button", { name: "Study this now" }).click();
  await expect(page.locator("#timer-status-text")).toHaveText("Ancient India");
  await expect(page.locator("#sequence-step-indicator")).toContainText("Round 1 of 4");
  await page.locator("#primary-timer-button").click();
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
    await expect(page.locator("#coverage-heading")).toHaveText("0%");
    await expect(page.locator("#coverage-verdict")).toContainText("4 hours a day");
    await expect(page.locator("#insights-empty-card")).toBeVisible();

    await page.locator("#insights-empty-log-btn").click();
    await page.locator("#manual-session-topic").selectOption({ label: "Courts & Writs" });
    await page.locator("#manual-session-save-button").click();
    await expect(page.locator("#coverage-heading")).toHaveText("0.2%");
    await expect(page.locator("#coverage-line")).toHaveText("of the syllabus covered, about 1 of 368 hours");
    // One day says nothing about a pace. After a week the verdict comes.
    await expect(page.locator("#coverage-verdict")).toContainText("Good start.");
    await page.evaluate(() => {
      state.sessions.forEach((session) => { session.createdAt -= 8 * 86400000; session.date = Core.addLocalDays(session.date, -8); });
      invalidateTodayLoggedCache();
      renderInsights();
    });
    await expect(page.locator("#coverage-verdict")).toContainText("won’t finish before the exam");
    await expect(page.locator("#coverage-chart svg")).toBeVisible();
    for (const view of ["insights", "settings"]) {
      await page.locator(`[data-nav="${view}"]:visible`).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }

    // The topic editor agrees with Progress.
    await page.locator('[data-nav="map"]:visible').click();
    await page.getByRole("button", { name: "Edit subjects" }).click();
    await expect(page.locator("#syllabus-coverage-summary")).toHaveText("0 of 50 topics covered");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.locator("#syllabus-back-btn").click();
    await expect(page.locator("body")).toHaveAttribute("data-view", "map");
    expect(errors).toEqual([]);
  });
}

for (const width of [1280, 360]) {
  test(`mocks (${width}px): wrong topics dim on the map`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.locator("#map-root .map-tile", { hasText: "Courts & Writs" }).click();
    await page.getByRole("button", { name: "Done", exact: true }).click();

    await page.locator('[data-nav="insights"]:visible').click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator("#log-mock-button").click();
    await page.locator("#mock-title-input").fill("Full mock 1");
    await page.locator("#mock-score-input").fill("84");
    await page.locator("#mock-save-button").click();
    // The wrong topics are tapped on the map. A second tap takes one back.
    await expect(page.locator("#map-heading")).toHaveText("What went wrong?");
    await expect(page.locator(".map-row")).toHaveCount(7);
    await page.locator("#map-root .map-tile", { hasText: "Ancient India" }).click();
    await page.locator("#map-root .map-tile", { hasText: "Courts & Writs" }).click();
    await page.locator("#map-root .map-tile", { hasText: "Ancient India" }).click();
    await expect(page.locator(".map-side-title")).toHaveText("1 topic wrong");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await expect(page.locator("#toast-message")).toHaveText("Mock saved. 1 topic needs another look.");
    await expect(page.locator("#mock-tests-list")).toContainText("Wrong: Courts & Writs");
    await page.waitForTimeout(200);

    await page.reload();
    await answerHours(page);
    const suggested = page.locator(".plan-row:not(.is-daily)");
    await expect(suggested).toContainText(["Courts & Writs"]);
    await expect(suggested.first()).toContainText("Wrong in a mock, study it again");

    // Leaving through the navigation ends the marking.
    await page.locator('[data-nav="insights"]:visible').click();
    await page.locator('[data-insights-tab="revisions"]').click();
    await page.locator(".mock-wrong-btn").click();
    await expect(page.locator("#map-heading")).toHaveText("What went wrong?");
    await page.locator('[data-nav="map"]:visible').click();
    await expect(page.locator("#map-heading")).not.toHaveText("What went wrong?");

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
    expect(await inside()).toBe(true);

    const polity = await colour();
    await page.locator("#subject-selector-button").click();
    await page.locator("#subject-popover-list [role=option]", { hasText: "Geography" }).click();
    await page.locator(".topic-option", { hasText: "Climate & Oceans" }).click();
    await expect.poll(colour).not.toBe(polity); // The colour fades over, so give it a moment.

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
    // The way out fades, and comes back when the pointer moves.
    const exit = page.locator("#zen-exit-pill");
    await expect(exit).toHaveCSS("opacity", "0", { timeout: 5000 });
    await page.mouse.move(120, 120);
    await page.mouse.move(140, 160);
    await expect(exit).toHaveCSS("opacity", "1");
    await exit.click();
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
    await page.locator("#primary-timer-button").click();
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
    await page.locator("#primary-timer-button").click();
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
    await expect(other.locator("#primary-timer-button")).toHaveText("Pause");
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

test("a running timer shows only the topic, the time, round marks and Pause", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-29T18:00:00") });
  await page.goto("/?view=focus");
  await page.locator('[data-timer-mode="sequence"]').click();
  await page.locator('[data-seq-preset="25-5-4"]').click();
  const box = page.locator("#timer-ring-shell");
  const before = await box.boundingBox();
  await page.locator("#primary-timer-button").click();
  await page.mouse.move(5, 700);
  await page.clock.runFor(4500);
  await expect(page.locator("#timer-actions button:visible")).toHaveText(["Pause"]);
  await expect(page.locator("#pomodoro-strip .pomodoro-block:visible")).toHaveCount(4);
  await expect(page.locator(".right-panel")).toBeHidden();
  await expect(page.locator("#timer-context-sub")).toBeHidden();
  await expect(page.locator(".top-nav")).toHaveCSS("opacity", "0");
  expect((await box.boundingBox()).y).toBeCloseTo(before.y, 0);
  await page.mouse.move(200, 600);
  await expect(page.locator(".top-nav")).not.toHaveCSS("opacity", "0");
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#timer-actions button:visible")).toHaveText(["Resume", "Finish", "Discard"]);
});

for (const width of [1280, 360]) {
  test(`share image (${width}px): hours for today or 7 days, and it can be saved`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/?view=insights");
    await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
    await expect(page.locator("#share-button")).toBeHidden();
    await page.evaluate(() => {
      startUpscMap();
      const add = (id, daysAgo, minutes) => {
        const when = new Date();
        when.setDate(when.getDate() - daysAgo);
        const topic = state.topics.find((item) => item.name === "Courts & Writs");
        state.sessions.push({ id, label: topic.subject, topicId: topic.id, date: Core.getLocalDateString(when), createdAt: when.getTime(), durationSeconds: minutes * 60, mode: "learn", note: "" });
      };
      add("a", 0, 90);
      add("b", 2, 60);
      switchView("insights");
      renderAll();
    });
    await page.locator("#share-button").click();
    const image = page.locator("#share-preview");
    await expect(image).toHaveAttribute("alt", "1h 30m studied today for UPSC Prelims. Polity 1h 30m");
    await page.locator('[data-share-scope="week"]').click();
    await expect(image).toHaveAttribute("alt", "2h 30m studied in 7 days for UPSC Prelims. Polity 2h 30m");
    expect(await page.locator("#share-dialog").evaluate((box) => box.scrollWidth <= box.clientWidth)).toBe(true);
    await expect(page.locator("#share-save-button")).toBeInViewport({ ratio: 1 });
    const download = page.waitForEvent("download");
    await page.locator("#share-save-button").click();
    expect((await download).suggestedFilename()).toMatch(/^paperlamp-\d{4}-\d{2}-\d{2}\.png$/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#share-backdrop")).toBeHidden();
    await page.locator('[data-nav="map"]:visible').click();
    await page.locator(".map-links").getByRole("button", { name: "Share", exact: true }).click();
    await expect(page.locator("#share-dialog")).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("every page shares one left edge, one set of text sizes and one corner", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => startUpscMap());
  for (const view of ["map", "focus", "insights", "settings", "syllabus"]) {
    await page.evaluate((name) => switchView(name), view);
    const look = await page.evaluate(() => {
      const sizes = new Set();
      const corners = new Set();
      const edges = [];
      for (const node of document.querySelectorAll(".workspace-shell *, .top-nav *")) {
        const box = node.getBoundingClientRect();
        if (!box.width || !node.checkVisibility({ visibilityProperty: true }) || node.closest(".visually-hidden, #timer-display, svg, .minutes-btn")) continue;
        const style = getComputedStyle(node);
        if ([...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim())) sizes.add(parseFloat(style.fontSize));
        if (style.backgroundColor !== "rgba(0, 0, 0, 0)" && style.borderTopLeftRadius !== "50%") corners.add(style.borderTopLeftRadius);
        if (box.width > 40) edges.push(Math.round(box.left));
      }
      const brand = Math.round(document.querySelector(".brand-name").getBoundingClientRect().left);
      return { sizes: [...sizes], corners: [...corners], isAligned: edges.includes(brand) };
    });
    expect(look.sizes.filter((size) => ![12, 14, 16, 22].includes(size) && size < 40), view).toEqual([]);
    expect(look.corners.filter((corner) => !["0px", "2px", "4px"].includes(corner)), view).toEqual([]);
    expect(look.isAligned, view).toBe(true);
  }
});

test("under the clock: today's plan and what to revise, gone while the timer runs", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: new Date("2026-12-29T12:00:00") });
  await page.goto("/?view=focus");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => startUpscMap());
  await page.evaluate(() => switchView("focus"));
  const tiles = page.locator(".up-next-tile");

  // With nothing to show it offers to plan the day.
  await page.getByRole("button", { name: "Plan today" }).click();
  await expect(page.locator("#map-heading")).toHaveText("Plan today");
  await page.locator("#map-root .map-tile", { hasText: "Courts & Writs" }).click();
  await page.evaluate(() => {
    const topic = state.topics.find((item) => item.name === "Ancient India");
    const at = Date.now() - 10 * 86400000;
    state.sessions.push({ id: "s1", label: "History", topicId: topic.id, date: Core.getLocalDateString(new Date(at)), createdAt: at, durationSeconds: 3600, mode: "learn", note: "" });
    state.revisionQueue = [Core.createRevisionItem({ subject: "Economy", topic: "RBI tools", dueDate: "2026-12-29" }).item];
  });
  await page.locator('.top-nav-links [data-nav="focus"]').click();
  await expect(tiles).toHaveCount(3);
  await expect(tiles.nth(0)).toContainText("Courts & Writs");
  await expect(tiles.nth(1)).toContainText("Revise, Economy");
  await expect(tiles.nth(2)).toContainText("Ancient India");

  // A dated revision started as a Pomodoro is still ticked off at the end.
  await page.locator('[data-timer-mode="sequence"]').click();
  await tiles.nth(1).click();
  await expect(page.locator("#subject-selector-label")).toHaveText("Economy");
  await tiles.nth(0).click();
  await expect(tiles.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(tiles.nth(1)).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#topic-selector-label")).toHaveText("Courts & Writs");
  await tiles.nth(1).click();
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#up-next")).toBeHidden();
  expect(await page.evaluate(() => state.activeSession.note)).toBe("RBI tools");
  await page.clock.fastForward(1200 * 1000);
  await page.clock.runFor(500);
  await page.locator("#primary-timer-button").click();
  await page.locator("#finish-timer-button").click();
  expect(await page.evaluate(() => state.revisionQueue[0].completedAt)).toBeGreaterThan(0);

  // After a session the next topic is one tap away.
  await expect(tiles).toHaveCount(2);
  await tiles.nth(0).click();
  await expect(page.locator("#block-complete-panel")).toBeHidden();
  await expect(page.locator("#topic-selector-label")).toHaveText("Courts & Writs");

  // With a break block selected, Start is still readable.
  await page.locator(".pomodoro-block").nth(1).click();
  const [text, background] = await page.locator("#primary-timer-button").evaluate((node) => {
    const style = getComputedStyle(node);
    return [style.color, style.backgroundColor];
  });
  expect(text).not.toBe(background);
});

test("weekly hours can be dragged or typed, and are kept", async ({ page }) => {
  await page.goto("/?view=settings");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => startUpscMap());
  await page.evaluate(() => switchView("settings"));
  await expect(page.locator("#plan-hours")).toHaveText("28 hours");
  const bar = page.getByLabel("Weekly hours for Polity");
  const number = page.getByLabel("Weekly target hours for Polity");
  await bar.fill("12");
  await expect(number).toHaveValue("12");
  await expect(page.locator("#plan-hours")).toHaveText("35.5 hours");
  await expect(page.locator("#plan-line")).toContainText("7.5 more than your 4h a day");
  await number.fill("6.5");
  await number.press("Enter");
  await expect(page.locator("#plan-hours")).toHaveText("30 hours");
  await bar.fill("0");
  await expect(number).toHaveValue("");
  await number.fill("30");
  await number.press("Enter");
  await expect(bar).toHaveValue("20");
  await page.waitForTimeout(200);
  await page.reload();
  await expect(number).toHaveValue("30");
});

test("a custom sequence can be typed block by block, and it runs in that order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.locator('.top-nav-links [data-nav="focus"]').click();
  await page.locator('[data-timer-mode="sequence"]').click();
  const blocks = page.locator("#pomodoro-strip .pomodoro-block:not(.is-add)");
  const add = page.locator("#round-add");

  await page.locator("#pomodoro-custom").click();
  await page.locator("#pomodoro-rounds").fill("1");
  await page.locator("#pomodoro-study").fill("40");
  await expect(blocks).toHaveText(["40"]);
  // Plus adds a block and waits for its minutes: a break, study, then a break at the end.
  for (const minutes of ["7", "22", "15"]) {
    await add.click();
    await expect(page.locator("#block-minutes")).toBeFocused();
    await page.keyboard.type(minutes);
  }
  await expect(blocks).toHaveText(["40", "7", "22", "15"]);
  await page.keyboard.press("Enter");
  await expect(page.locator("#pomodoro-edit")).toBeHidden();
  await blocks.nth(1).click();
  await page.locator('[data-block-type="study"]').click();
  await expect(blocks.nth(1)).toHaveAttribute("aria-label", /Round 2 of 3/);
  await page.locator('[data-block-type="break"]').click();
  await page.locator("#round-done").click();
  // Typing 12 passes through 1 without losing the blocks that were there.
  await page.locator("#pomodoro-rounds").pressSequentially("2");
  await expect(blocks).toHaveText(["40", "7", "22", "15"]);

  await page.locator("#primary-timer-button").click();
  await page.clock.runFor(40 * 60000 + 1500);
  await expect(page.locator("#timer-status-text")).toHaveText("Break");
  await page.clock.runFor(7 * 60000 + 1500);
  await expect(page.locator("#sequence-step-indicator")).toContainText("Round 2 of 2");
  await page.clock.runFor(22 * 60000 + 1500);
  await expect(page.locator("#timer-status-text")).toHaveText("Break");
  await page.clock.runFor(15 * 60000 + 1500);
  expect(await page.evaluate(() => [state.sequenceRun, state.breakSession, state.sessions.length])).toEqual([null, null, 2]);
});

for (const width of [1280, 360]) {
  test(`timer (${width}px): minus and plus are equally far from the number`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto("/?view=focus");
    await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
    await page.locator('[data-timer-mode="sequence"]').click();
    await page.locator("#pomodoro-custom").click();
    for (const minutes of ["50", "25", "5", "100"]) {
      await page.locator("#pomodoro-study").fill(minutes);
      const [left, right] = await page.evaluate(() => {
        const middle = (box) => (box.left + box.right) / 2;
        const digits = document.querySelectorAll("#timer-display > span");
        const range = document.createRange();
        range.selectNodeContents(digits[0]);
        const start = range.getBoundingClientRect().left;
        range.selectNodeContents(digits[digits.length - 1]);
        const end = range.getBoundingClientRect().right;
        return [
          start - middle(document.querySelector("#minutes-minus").getBoundingClientRect()),
          middle(document.querySelector("#minutes-plus").getBoundingClientRect()) - end,
        ];
      });
      expect(left, minutes).toBeGreaterThan(14);
      expect(Math.abs(left - right), minutes).toBeLessThan(5);
    }
  });
}

test("a topic fills with hours, can be finished by hand, and its hours can be changed", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const tile = page.locator("#map-root .map-tile", { hasText: "Courts & Writs" });
  const study = (minutes) =>
    page.evaluate((length) => {
      const topic = state.topics.find((item) => item.name === "Courts & Writs");
      state.sessions.push({ id: "s" + state.sessions.length, label: topic.subject, topicId: topic.id, date: Core.getLocalDateString(new Date()), createdAt: Date.now(), durationSeconds: length * 60, mode: "learn", note: "" });
      renderAll();
    }, minutes);
  await study(25);
  await expect(tile).toHaveAttribute("aria-label", /25 min of 8 hours/);
  expect(await tile.evaluate((node) => parseFloat(node.style.getPropertyValue("--covered")))).toBeLessThan(10);
  await tile.click();
  await expect(page.locator(".map-side")).toContainText("25 min of 8 hours done.");

  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Edit subjects" }).click();
  await page.locator(".syllabus-topic-info", { hasText: "Courts & Writs" }).click();
  await page.getByLabel("Hours needed for Courts & Writs").fill("5");
  await page.getByLabel("Hours needed for Courts & Writs").press("Tab");
  await expect(page.locator(".syllabus-topic-info", { hasText: "Courts & Writs" })).toContainText("25 min of 5 hours");
  await page.locator("#syllabus-back-btn").click();

  await tile.click();
  await page.getByRole("button", { name: "I’ve finished this topic" }).click();
  expect(await tile.evaluate((node) => node.style.getPropertyValue("--covered"))).toBe("100%");
  await expect(page.locator(".map-row", { hasText: "Polity" }).locator(".map-count")).toHaveText("5 of 63h");
});

for (const width of [1280, 360]) {
  test(`planner (${width}px): plan topics for a day, change one, study it, and see it done`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    const rows = page.locator(".plan-row:not(.is-daily)");
    const days = page.locator(".plan-box .plan-day");
    await answerHours(page);
    await expect(page.locator(".plan-box")).toContainText("Nothing planned for today yet.");

    // Pick a topic and a whole subject for today, and a topic for tomorrow.
    await page.getByRole("button", { name: "Choose topics" }).click();
    await expect(page.locator("#map-heading")).toHaveText("Plan today");
    await page.locator("#map-root .map-tile", { hasText: "Courts & Writs" }).click();
    await page.locator(".map-subject-btn", { hasText: "Geography" }).click();
    await expect(page.locator(".map-side-title")).toHaveText("2 planned");
    await page.locator(".plan-day").nth(1).click();
    await expect(page.locator("#map-heading")).toHaveText("Plan Thursday");
    await page.locator("#map-root .map-tile", { hasText: "Climate Change" }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await expect(rows).toHaveCount(1);
    await days.first().click();
    await expect(rows).toHaveCount(2);

    // Change the length and the time of one, and let the other repeat every day.
    await rows.first().locator(".plan-words").click();
    await page.locator(".plan-editor").getByLabel("Time").fill("18:30");
    await page.locator(".plan-editor").getByLabel("Min").fill("30");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(rows.first()).toContainText("6:30 pm, Polity, 30m");
    await rows.nth(1).locator(".plan-words").click();
    await page.getByRole("button", { name: "Daily" }).click();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByRole("button", { name: "Next week" }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows).toContainText("Geography");
    await page.waitForTimeout(200);
    await page.reload();
    await expect(rows).toHaveCount(2);

    // Studying it marks it done. Nothing has to be ticked by hand.
    await page.getByRole("button", { name: "Start Courts & Writs" }).click();
    await expect(page.locator("#timer-status-text")).toHaveText("Courts & Writs");
    await page.clock.runFor(26 * 60000);
    await page.locator("#primary-timer-button").click();
    await page.locator("#finish-timer-button").click();
    await page.locator("#block-complete-done-button").click();
    const done = rows.filter({ hasText: "Courts & Writs" });
    await expect(done).toContainText("30m, done");
    await expect(done.locator(".plan-start")).toHaveCount(0);

    // Removing can be undone.
    await done.locator(".plan-words").click();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(done).toHaveCount(0);
    await page.locator("#toast-undo-button").click();
    await expect(done).toHaveCount(1);

    // The app can fill the empty days, and Undo takes that back too.
    await page.getByRole("button", { name: "Plan my week for me" }).click();
    await days.nth(3).click();
    expect(await page.evaluate(() => {
      const plan = Core.getDayPlan(state.planner.items, Core.addLocalDays(Core.getLocalDateString(new Date()), 3), []);
      return new Set(plan.map((item) => item.subject)).size;
    })).toBeLessThanOrEqual(3);
    expect(await rows.count()).toBeGreaterThanOrEqual(2);
    expect(errors).toEqual([]);
  });

  test(`subjects (${width}px): add, rename and remove one from the map`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await page.getByRole("button", { name: "Edit subjects" }).click();
    await page.locator("#syllabus-new-subject").fill("Sociology");
    await page.locator(".syllabus-subject-form button").click();
    await page.locator("#syllabus-topic-input").fill("Karl Marx");
    await page.locator("#syllabus-add-btn").click();

    // A new name keeps the topics, the hours and the plan.
    await page.evaluate(() => {
      const topic = state.topics.find((item) => item.name === "Courts & Writs");
      state.sessions.push({ id: "s1", label: "Polity", topicId: topic.id, date: Core.getLocalDateString(new Date()), createdAt: Date.now(), durationSeconds: 7200, mode: "learn", note: "" });
      savePlanner({ items: Core.addPlanItem([], { date: Core.getLocalDateString(new Date()), subject: "Polity", topicId: topic.id, minutes: 300 }) });
    });
    await page.getByRole("button", { name: "Edit Polity" }).click();
    await page.getByLabel("Name of Polity").fill("Economy");
    await page.getByRole("button", { name: "Rename" }).click();
    await expect(page.locator(".syllabus-subject-editor .is-error")).toContainText("already");
    await page.getByLabel("Name of Polity").fill("Constitution");
    await page.getByRole("button", { name: "Rename" }).click();
    await expect(page.getByRole("button", { name: "Edit Polity" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.waitForTimeout(200);
    await page.locator("#syllabus-back-btn").click();
    const row = (name) => page.locator(".map-row", { hasText: name });
    await expect(row("Constitution").first().locator(".map-tile")).toHaveCount(8);
    await expect(row("Constitution").first().locator(".map-count")).toHaveText("2 of 66h");
    await expect(row("Sociology").locator(".map-tile")).toHaveCount(1);
    await expect(page.locator(".plan-row", { hasText: "Constitution, 2h of 5h" })).toHaveCount(1);

    // Removing takes it off the map, and Undo brings it back whole.
    await page.getByRole("button", { name: "Edit subjects" }).click();
    await page.getByRole("button", { name: "Edit Sociology" }).click();
    await page.getByRole("button", { name: "Remove subject" }).click();
    await expect(page.getByRole("button", { name: "Edit Sociology" })).toHaveCount(0);
    await page.locator("#toast-undo-button").click();
    await expect(page.getByRole("button", { name: "Edit Sociology" })).toHaveCount(1);
    await page.waitForTimeout(200);
    await page.reload();
    await expect(row("Sociology").locator(".map-tile")).toHaveCount(1);
  });
}

test("reminder: set from the map, shown once at its time, never while studying", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.clock.install({ time: new Date("2027-01-20T18:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.evaluate(() => {
    const topic = state.topics.find((item) => item.name === "Courts & Writs");
    const at = Date.now() - 10 * 86400000;
    state.sessions.push({ id: "s1", label: "Polity", topicId: topic.id, date: Core.getLocalDateString(new Date(at)), createdAt: at, durationSeconds: 3600, mode: "learn", note: "" });
    renderAll();
  });
  await expect(page.locator(".plan-box")).toContainText("Time to revise");
  await page.getByRole("button", { name: "Remind me every day" }).click();
  await expect(page.locator("#toast-message")).toContainText("Reminder set for");
  await page.locator('.top-nav-links [data-nav="settings"]').click();
  await expect(page.locator("#reminder-toggle")).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("#reminder-calendar")).toHaveAttribute("href", /RRULE/);
  await page.locator("#reminder-time").fill("18:30");
  await page.locator("#reminder-time").press("Tab");

  await page.clock.runFor(29 * 60000);
  await expect(page.locator("#toast")).toBeHidden();
  await page.clock.runFor(100000);
  expect(await page.evaluate(() => state.planner.remindedAt)).toBeGreaterThan(new Date("2027-01-20T18:29:00").getTime());
  expect(await page.locator("#toast-message").textContent()).toBe("Time to revise: Courts & Writs");
  const shownAt = await page.evaluate(() => state.planner.remindedAt);
  await page.clock.runFor(10 * 60000);
  expect(await page.evaluate(() => state.planner.remindedAt)).toBe(shownAt);

  // While the timer runs it stays quiet.
  await page.evaluate(() => {
    savePlanner({ remindedAt: 0 });
    switchView("focus");
  });
  await page.locator("#primary-timer-button").click();
  await page.clock.runFor(5 * 60000);
  expect(await page.evaluate(() => state.planner.remindedAt)).toBe(0);
});

test("a first visit follows the device's light or dark mode, and a choice is kept", async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/?view=settings");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await expect(page.locator('[data-theme-choice="system"]')).toHaveAttribute("aria-pressed", "true");
  const dark = await background();
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(background).not.toBe(dark); // The colour fades over.
  await page.locator('[data-theme-choice="dark"]').click();
  await expect.poll(background).toBe(dark);
  await page.waitForTimeout(200);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(background).toBe(dark);
});

for (const width of [1024, 1536]) {
  test(`top bar (${width}px): tabs sit in the centre and stay put on every page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    const tabs = page.locator(".top-nav-links");
    const bar = await tabs.boundingBox();
    // Measured against the page's own frame, which leaves room for the scrollbar.
    const frame = await page.locator(".map").boundingBox();
    expect(Math.abs(bar.x + bar.width / 2 - (frame.x + frame.width / 2))).toBeLessThan(1);
    for (const view of ["focus", "insights", "settings"]) {
      await page.locator(`.top-nav-links [data-nav="${view}"]`).click();
      const box = await tabs.boundingBox();
      expect(Math.abs(box.x - bar.x), view).toBeLessThan(2);
      expect(box.width, view).toBe(bar.width);
      await expect(page.locator(".top-nav-links [aria-current]")).toHaveCount(1);
    }
  });
}

test("restoring a backup after starting the map keeps one tile per topic", async ({ browser, page }) => {
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.locator("#map-root .map-tile", { hasText: "Courts & Writs" }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.locator('[data-nav="settings"]').first().click();
  const downloading = page.waitForEvent("download");
  await page.locator("#export-button").click();
  const backupPath = await (await downloading).path();

  const context = await browser.newContext();
  const other = await context.newPage();
  await other.goto("/");
  await other.locator("#map-begin").click();
  await other.getByRole("button", { name: "Done", exact: true }).click();
  await other.locator('[data-nav="settings"]').first().click();
  await other.locator("#import-file-input").setInputFiles(backupPath);
  await other.locator("#confirm-ok-button").click();
  await expect(other.locator("#confirm-backdrop")).toBeHidden();
  await other.waitForTimeout(300);
  await other.goto("/");
  await expect(other.locator("#map-root .map-board .map-tile")).toHaveCount(50);
  await expect(other.locator("#map-root .map-tile", { hasText: "Courts & Writs" })).toHaveAttribute("data-memory", "fresh");
  await context.close();
});

test("a shared link has a title, a line about the app and a picture that exists", async ({ page, request }) => {
  await page.goto("/");
  const read = (name) => page.locator(`meta[property="og:${name}"]`).getAttribute("content");
  expect(await read("title")).toContain("UPSC Prelims");
  expect((await read("description")).length).toBeGreaterThan(20);
  const picture = new URL(await read("image"));
  expect((await request.get(picture.pathname)).ok()).toBe(true);
});

for (const size of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`first minutes (${size.width}px): nothing covers Done, and one button plans the week`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(page.locator(".brand-name")).toBeVisible();
    await page.locator("#map-begin").click();
    await expect(page.locator("#toast")).toBeHidden();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    // One question first, and the whole app follows the answer.
    await expect(page.locator(".plan-box .btn-primary")).toHaveCount(0);
    await answerHours(page, 6);
    await expect(page.locator(".plan-total")).toHaveText("0m of 6h");
    await expect(page.locator("#map-root .map-line")).toContainText("Your 6h a day finishes the syllabus in time.");
    expect(await page.evaluate(() => Object.values(state.labelTargets).reduce((sum, minutes) => sum + minutes, 0))).toBe(6 * 60 * 7);
    await expect(page.locator(".plan-box .btn-primary")).toHaveText(["Plan my week for me"]);
    // An empty topic already carries a tint of its subject, so two subjects never look the same.
    const colour = (name) =>
      page.locator("#map-root .map-tile", { hasText: name }).evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(await colour("Courts & Writs")).not.toBe(await colour("Climate & Oceans"));
    await page.getByRole("button", { name: "Plan my week for me" }).click();
    await expect(page.locator(".plan-box .btn-primary")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Plan my week for me" })).toHaveCount(0);
    await page.waitForTimeout(200);
    await page.reload();
    await expect(page.locator(".plan-total")).toHaveText("0m of 6h");
    await expect(page.locator(".goal-question")).toHaveCount(0);
  });
}

test("every page tells the same story: totals, topics, a finished goal and a forgotten subject", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install({ time: new Date("2027-01-20T20:00:00") });
  await page.goto("/?view=focus");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
  await page.evaluate(() => {
    const today = Core.getLocalDateString(new Date());
    // An hour and 59 seconds each time: rounding up would show another total on some pages.
    state.topics.filter((topic) => topic.subject !== "CSAT").forEach((topic, index) => {
      state.sessions.push({ id: "s" + index, label: topic.subject, topicId: topic.id, date: today, createdAt: Date.now() - index * 60000, durationSeconds: 3659, mode: "learn", note: "" });
    });
    invalidateTodayLoggedCache();
    renderAll();
  });
  const total = await page.evaluate(() => Core.fmtHours(state.sessions.reduce((sum, item) => sum + item.durationSeconds, 0)));
  await expect(page.locator("#panel-goal-ratio-button")).toContainText(total);
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await expect(page.locator(".plan-box")).toContainText(total);
  await expect(page.locator(".plan-box")).toContainText("You’ve done your 4h for today.");
  await expect(page.locator(".plan-box")).not.toContainText("Nothing planned");

  // After the first week, a subject that was never opened is named.
  await page.evaluate(() => {
    const at = Date.now() - 9 * 86400000;
    state.sessions.push({ id: "early", label: "Polity", topicId: state.topics[0].id, date: Core.getLocalDateString(new Date(at)), createdAt: at, durationSeconds: 1800, mode: "learn", note: "" });
  });
  await page.locator('.top-nav-links [data-nav="insights"]').click();
  await expect(page.locator("#coverage-verdict")).toContainText("haven’t started CSAT");
  await expect(page.locator("#attention-list")).toContainText("CSAT not started, 34h to cover");
  await expect(page.locator("#heatmap-panel")).toBeHidden();
  await page.locator('[data-insights-tab="week"]').click();
  await expect(page.locator(".week-day").last()).toContainText(total);
  await page.locator('[data-insights-tab="log"]').click();
  const row = page.locator("#study-log-groups .session-row").first();
  await expect(row.locator(".session-label")).toHaveText("Constitution & Preamble");
  await expect(row).toContainText("Polity, Learn");
});

test("the newspaper is one tick a day, and can be switched off", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-20T08:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await answerHours(page);
  const tick = page.getByRole("button", { name: "Newspaper read today" });
  const line = page.locator(".plan-row.is-daily");
  await tick.click();
  await expect(tick).toHaveAttribute("aria-pressed", "true");
  await expect(line).toContainText("Read on 1 of the last 7 days");
  await tick.click();
  await expect(line).toContainText("Every day");
  await tick.click();
  await page.waitForTimeout(200);

  // The next day starts open again, and yesterday still counts.
  await page.clock.setSystemTime(new Date("2027-01-21T08:00:00"));
  await page.reload();
  await expect(tick).toHaveAttribute("aria-pressed", "false");
  await expect(line).toContainText("Read on 1 of the last 7 days");
  await expect(page.locator(".map-row", { hasText: "Current Affairs" }).locator(".map-count")).toHaveText("every day");
  await page.locator('.top-nav-links [data-nav="settings"]').click();
  await page.locator("#news-toggle").click();
  await page.locator('.top-nav-links [data-nav="map"]').click();
  await expect(line).toHaveCount(0);
});

test("GS and CSAT mocks are kept apart, and CSAT is measured against 33%", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.locator('.top-nav-links [data-nav="insights"]').click();
  await page.locator('[data-insights-tab="revisions"]').click();
  await logMock(page, "GS 1", 92);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.locator("#log-mock-button").click();
  await page.locator('[data-mock-paper="csat"]').click();
  await expect(page.locator("#mock-cutoff-field")).toBeHidden();
  await page.locator("#mock-title-input").fill("Paper two");
  await page.locator("#mock-score-input").fill("60");
  await page.locator("#mock-save-button").click();
  await expect(page.locator(".map-row")).toHaveCount(1);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.locator("#mock-tests-list")).toContainText("Paper two");
  await expect(page.locator("#mock-tests-list")).not.toContainText("GS 1");
  await expect(page.locator("#mock-stat-line")).toHaveText("in your latest CSAT mock, below the 33% you need to qualify");
  await page.locator('[data-mock-view="gs"]').click();
  await expect(page.locator("#mock-tests-list")).toContainText("GS 1");
  await expect(page.locator("#mock-tests-list")).not.toContainText("Paper two");
});

test("once a week the map suggests saving a copy, and the copy can be restored", async ({ page }) => {
  await page.clock.install({ time: new Date("2027-01-20T10:00:00") });
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const note = page.locator(".map-note");
  const setSession = (daysAgo) => page.evaluate((days) => {
    const at = Date.now() - days * 86400000;
    const topic = state.topics.find((item) => item.name === "Courts & Writs");
    state.sessions = [{ id: "s1", label: "Polity", topicId: topic.id, date: Core.getLocalDateString(new Date(at)), createdAt: at, durationSeconds: 3600, mode: "learn", note: "" }];
    renderAll();
  }, daysAgo);
  await setSession(3);
  await expect(note).toHaveCount(0);
  await setSession(8);
  await expect(note).toContainText("saved only on this");
  await note.getByRole("button", { name: "Later" }).click();
  await expect(note).toHaveCount(0);
  await page.evaluate(() => { savePlanner({ backupAskedAt: 0 }); renderAll(); });
  const download = page.waitForEvent("download");
  await note.getByRole("button", { name: "Save a copy" }).click();
  expect((await download).suggestedFilename()).toBe("paperlamp-backup-2027-01-20.json");
  await expect(note).toHaveCount(0);

  // On a phone the copy goes through the share sheet, as a text file that restores the same.
  const shared = await page.evaluate(async () => {
    const files = [];
    window.matchMedia = () => ({ matches: true, addEventListener() {} });
    navigator.canShare = () => true;
    navigator.share = async (data) => { files.push(data.files[0]); };
    state.lastBackupAt = null;
    await saveCopy();
    return { name: files[0].name, sessions: JSON.parse(await files[0].text()).sessions.length, saved: Boolean(state.lastBackupAt) };
  });
  expect(shared).toEqual({ name: "paperlamp-backup-2027-01-20.txt", sessions: 1, saved: true });
});

test("Share stays in its place on a phone while Progress opens", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.locator("#map-begin").click();
  const tops = await page.evaluate(() => new Promise((resolve) => {
    const seen = new Set();
    const share = document.getElementById("share-button");
    switchView("insights");
    share.hidden = false;
    const startedAt = performance.now();
    const look = () => {
      seen.add(Math.round(share.getBoundingClientRect().top));
      performance.now() - startedAt < 500 ? requestAnimationFrame(look) : resolve([...seen]);
    };
    look();
  }));
  expect(tops).toEqual([6]);
});

for (const width of [1280, 360]) {
  test(`week (${width}px): one row per subject in map order, filled by the hours of each day`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.clock.install({ time: new Date("2027-01-20T20:00:00") });
    await page.goto("/");
    await page.locator("#map-begin").click();
    await page.evaluate(() => {
      const add = (id, label, daysAgo, hours) => {
        const at = Date.now() - daysAgo * 86400000;
        state.sessions.push({ id, label, topicId: null, date: Core.getLocalDateString(new Date(at)), createdAt: at, durationSeconds: hours * 3600, mode: "learn", note: "" });
      };
      add("a", "Economy", 0, 1);
      add("b", "Polity", 0, 3);
      add("c", "Polity", 1, 1.5);
      invalidateTodayLoggedCache();
    });
    await page.locator('[data-nav="insights"]:visible').click();
    await page.locator('[data-insights-tab="week"]').click();
    await expect(page.locator("#stat-week-total")).toHaveText("5h 30m");
    const rows = page.locator(".week-row[data-ink]");
    await expect(rows.locator(".week-subject")).toHaveText(["Polity", "Economy", "History", "Geography", "Environment", "Science & Tech", "Current Affairs", "CSAT"]);
    await expect(rows.first().locator(".week-total-time")).toHaveText("4h 30m of 4h 30m");
    const fills = await rows.first().locator(".week-cell").evaluateAll((cells) => cells.map((cell) => cell.style.getPropertyValue("--filled")));
    expect(fills).toEqual(["0%", "0%", "0%", "0%", "0%", "50%", "100%"]);
    // Day names stand exactly above their tiles.
    const lefts = (selector) => page.locator(selector).evaluateAll((nodes) => nodes.slice(0, 7).map((node) => Math.round(node.getBoundingClientRect().left)));
    expect(await lefts(".week-day")).toEqual(await lefts(".week-cell"));
    // A day opens by mouse or keyboard, keeps the focus, and closes again.
    await page.locator(".week-cell").nth(5).click();
    await expect(page.locator("#day-detail")).toContainText("19 Jan 2027, 1h 30m");
    await expect(page.locator(".week-day").nth(5)).toHaveAttribute("aria-pressed", "true");
    await page.locator(".week-day").nth(5).press("Enter");
    await expect(page.locator("#day-detail")).toBeHidden();
    await page.clock.runFor(100);
    await expect(page.locator(".week-day").nth(5)).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

test("on a connection that hangs, the page opens from the saved copy", async ({ page }) => {
  // Passes requests on to the test server, until the connection "hangs" and nothing is answered.
  let isHanging = false;
  const server = http.createServer((request, response) => {
    if (isHanging) return;
    http.get("http://127.0.0.1:4173" + request.url, (file) => {
      response.writeHead(file.statusCode, file.headers);
      file.pipe(response);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = "http://127.0.0.1:" + server.address().port + "/";
  try {
    await page.goto(address);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    isHanging = true;
    await page.goto(address, { timeout: 15_000 });
    await expect(page.locator("body")).toHaveAttribute("data-hydrated", "ready");
    await expect(page.locator("#map-begin")).toBeVisible();
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

for (const width of [1024, 1100, 1200, 1280]) {
  test(`map (${width}px): no topic name is cut`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await page.locator("#map-begin").click();
    const cut = await page.locator(".map-tile").evaluateAll((tiles) => tiles.filter((tile) => {
      const name = tile.querySelector(".map-tile-name");
      const words = document.createRange();
      words.selectNodeContents(name);
      return words.getBoundingClientRect().right > tile.getBoundingClientRect().right || name.scrollHeight > name.clientHeight + 1;
    }).map((tile) => tile.textContent));
    expect(cut).toEqual([]);
  });
}

test("weekly hours in halves: the handle sits at the end of its bar", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-begin").click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await answerHours(page, 4);
  await page.locator('[data-nav="settings"]:visible').click();
  const bars = await page.locator(".hours-bar").evaluateAll((nodes) =>
    nodes.map((bar) => [(Number(bar.value) / Number(bar.max)) * 100, parseFloat(bar.style.getPropertyValue("--filled"))])
  );
  expect(bars.length).toBe(8);
  bars.forEach(([handle, filled]) => expect(handle).toBeCloseTo(filled, 5));
});

for (const width of [390, 1280]) {
  test(`after a session (${width}px): the clock is lit, and everything below shares its edges`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.clock.install({ time: new Date("2027-01-20T09:00:00") });
    await page.goto("/?view=focus");
    await page.locator("#primary-timer-button").click();
    await page.clock.runFor(25 * 60000);
    await page.locator("#primary-timer-button").click();
    await page.locator("#finish-timer-button").click();
    await expect(page.locator("#timer-display")).toHaveText("25:00");
    await expect(page.locator("#timer-ring-shell")).toBeVisible();
    await expect(page.locator("#stamp-line")).toHaveText("25m logged");
    const edges = (selector) => page.locator(selector).evaluate((node) => {
      const box = node.getBoundingClientRect();
      return [Math.round(box.left), Math.round(box.right)];
    });
    const panel = await edges("#block-complete-panel");
    expect(await edges("#block-complete-done-button")).toEqual(panel);
    expect(await edges(".stamp-break-row")).toEqual(panel);
    if (width < 1024) {
      expect(await edges("#timer-ring-shell")).toEqual(panel);
    }
  });
}
