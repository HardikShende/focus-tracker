const { test, expect } = require("@playwright/test");

async function startAndSaveSession(page) {
  await page.locator("#primary-timer-button").click();
  await expect(page.locator("#finish-timer-button")).toBeVisible();
  await page.waitForTimeout(10_200);
  await page.locator("#finish-timer-button").click();
  await expect(page.locator("#study-log-count")).toContainText("1 session");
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
}

test("first visit opens the Focus timer immediately in Dark mode", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#onboarding-backdrop")).toHaveCount(0);
  await expect(page.locator("#focus-heading")).toBeVisible();
  await expect(page.locator("#primary-timer-button")).toBeEnabled();
  await expect(page.locator("#label-chips")).toContainText("General");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("install banner dismissal persists across reloads", async ({ page }) => {
  async function dispatchInstallPrompt() {
    await page.evaluate(() => {
      const promptEvent = new Event("beforeinstallprompt", { cancelable: true });
      promptEvent.prompt = () => {};
      promptEvent.userChoice = Promise.resolve({ outcome: "dismissed" });
      window.dispatchEvent(promptEvent);
    });
  }

  await page.goto("/");
  await dispatchInstallPrompt();
  await expect(page.locator("#install-banner")).toBeVisible();
  await page.getByRole("button", { name: "Not now" }).click();
  await expect(page.locator("#install-banner")).toBeHidden();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("dft_install_dismissed")))
    .toBe("true");

  await page.reload();
  await dispatchInstallPrompt();
  await expect(page.locator("#install-banner")).toBeHidden();
});

test("timer session is saved to the study log and survives reload", async ({ page }) => {
  await page.goto("/");
  await startAndSaveSession(page);
  await expect(page.locator("#study-log-groups")).toContainText("General");
  await page.reload();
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
  await cleanPage.locator('[data-nav="settings"]').first().click();
  await cleanPage.locator("#import-file-input").setInputFiles(backupPath);
  await expect(cleanPage.locator("#confirm-backdrop")).toBeVisible();
  await cleanPage.locator("#confirm-ok-button").click();
  await expect(cleanPage.locator("#backup-feedback")).toContainText("Imported 1 session");
  await cleanPage.locator('[data-nav="insights"]').first().click();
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

  // Navigate to Settings, verify updated feedback CTA, and apply GATE CS preset
  await page.locator('[data-nav="settings"]').first().click();
  const ctaLink = page.locator("a.cloud-cta-btn");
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
  await expect(page.locator("#timer-ring-meta")).toHaveText("0 / 6h");
  await expect(page.locator("#label-chips .chip")).toHaveCount(8);

  // Desktop (1440x900): every GATE CS chip is visible with zero horizontal clipping
  const desktopBounds = await page.evaluate(() => {
    const wrapper = document.getElementById("label-strip-wrapper").getBoundingClientRect();
    const chips = Array.from(document.querySelectorAll("#label-chips .chip")).map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    });
    const addBtn = document.getElementById("open-add-label-button").getBoundingClientRect();
    return { wrapperLeft: wrapper.left, wrapperRight: wrapper.right, chips, addRight: addBtn.right };
  });
  for (const chip of desktopBounds.chips) {
    expect(chip.left).toBeGreaterThanOrEqual(desktopBounds.wrapperLeft - 2);
    expect(chip.right).toBeLessThanOrEqual(desktopBounds.wrapperRight + 2);
  }
  expect(desktopBounds.addRight).toBeLessThanOrEqual(desktopBounds.wrapperRight + 2);
  // Wraps cleanly into at most 2 rows
  const rowTops = new Set(desktopBounds.chips.map((c) => Math.round(c.top / 8)));
  expect(rowTops.size).toBeLessThanOrEqual(2);

  // Mobile (390x844): keeps horizontal scroll with right-edge fade cue and scrolls active chip into view
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const scroller = document.getElementById("label-chips-scroll");
    scroller.scrollLeft = 0;
    scroller.dispatchEvent(new Event("scroll"));
  });
  await expect
    .poll(() => page.evaluate(() => {
      const scroller = document.getElementById("label-chips-scroll");
      return scroller.scrollWidth > scroller.clientWidth;
    }))
    .toBe(true);
  await expect(page.locator("#label-strip-wrapper")).toHaveClass(/has-overflow-right/);

  await page.locator("#label-chips .chip", { hasText: "Aptitude" }).click();
  await expect
    .poll(() => page.evaluate(() => {
      const scroller = document.getElementById("label-chips-scroll").getBoundingClientRect();
      const active = document.querySelector("#label-chips .chip.is-selected").getBoundingClientRect();
      return active.left >= scroller.left - 2 && active.right <= scroller.right + 2;
    }))
    .toBe(true);
});
