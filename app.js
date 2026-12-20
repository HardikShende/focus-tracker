// ==========================================================================
// 1. Constants (delegated to core.js so tests run against the real logic)
// ==========================================================================
const Core = window.DFTCore;
const Storage = window.DFTStorage;

const STORAGE_KEYS = Core.STORAGE_KEYS;
const DEFAULT_LABELS = Core.DEFAULT_LABELS;
const DEFAULT_GOAL_MINUTES = Core.DEFAULT_GOAL_MINUTES;
const DEFAULT_TITLE = "Daily Focus Tracker";

// Sessions shorter than this are discarded on Finish with a notice toast.
const MIN_SESSION_DURATION_SECONDS = Core.MIN_SESSION_DURATION_SECONDS;
const TOAST_UNDO_DURATION_MS = 6000;
const TOAST_INFO_DURATION_MS = 3000;
const IMMERSIVE_IDLE_DELAY_MS = 3000;

// How often (in ms) we repaint the on-screen clock text.
// Elapsed time is always computed from Date.now(), never by counting ticks.
const DISPLAY_REFRESH_INTERVAL_MS = 250;

const SVG_NS = "http://www.w3.org/2000/svg";

// Cache DOM element references once on load.
const elements = {
  storageWarning: document.getElementById("storage-warning"),
  navButtons: document.querySelectorAll("[data-nav]"),
  views: {
    focus: document.getElementById("view-focus"),
    insights: document.getElementById("view-insights"),
    settings: document.getElementById("view-settings"),
  },

  // Sidebar
  sidebarFooter: document.getElementById("sidebar-footer"),
  sidebarStreak: document.getElementById("sidebar-streak"),
  sidebarStreakText: document.getElementById("sidebar-streak-text"),

  // Focus view
  focusExamCountdown: document.getElementById("focus-exam-countdown"),
  labelStripWrapper: document.getElementById("label-strip-wrapper"),
  labelChipsScroll: document.getElementById("label-chips-scroll"),
  labelChips: document.getElementById("label-chips"),
  activeSessionLabel: document.getElementById("active-session-label"),
  modeButtons: document.querySelectorAll("[data-mode]"),
  openAddLabelButton: document.getElementById("open-add-label-button"),
  inlineAddLabelForm: document.getElementById("inline-add-label-form"),
  inlineLabelInput: document.getElementById("inline-label-input"),
  cancelAddLabelButton: document.getElementById("cancel-add-label-button"),
  inlineLabelFeedback: document.getElementById("inline-label-feedback"),
  timerRingShell: document.getElementById("timer-ring-shell"),
  timerTickDotOrbit: document.getElementById("timer-tick-dot-orbit"),
  timerStatus: document.getElementById("timer-status"),
  timerDisplay: document.getElementById("timer-display"),
  timerRingMeta: document.getElementById("timer-ring-meta"),
  primaryTimerButton: document.getElementById("primary-timer-button"),
  finishTimerButton: document.getElementById("finish-timer-button"),
  discardTimerButton: document.getElementById("discard-timer-button"),
  focusStatusSummary: document.getElementById("focus-status-summary"),
  focusSummaryToday: document.getElementById("focus-summary-today"),
  focusSummaryStreak: document.getElementById("focus-summary-streak"),
  focusSummaryStreakText: document.getElementById("focus-summary-streak-text"),

  // Desktop right Today panel
  panelTodayDate: document.getElementById("panel-today-date"),
  panelTodayTotal: document.getElementById("panel-today-total"),
  panelGoalCurrent: document.getElementById("panel-goal-current"),
  panelGoalEditButton: document.getElementById("panel-goal-edit-button"),
  panelGoalInput: document.getElementById("panel-goal-input"),
  panelGoalFeedback: document.getElementById("panel-goal-feedback"),
  panelGoalBar: document.getElementById("panel-goal-bar"),
  panelGoalFill: document.getElementById("panel-goal-fill"),
  panelTodayEmpty: document.getElementById("panel-today-empty"),
  panelSessionsList: document.getElementById("panel-sessions-list"),

  // Insights view
  insightsExamCountdown: document.getElementById("insights-exam-countdown"),
  insightsStreak: document.getElementById("insights-streak"),
  statWeekTotal: document.getElementById("stat-week-total"),
  statWeekAverage: document.getElementById("stat-week-average"),
  statWeekBest: document.getElementById("stat-week-best"),
  chartGoalNote: document.getElementById("chart-goal-note"),
  weeklyChartContainer: document.getElementById("weekly-chart-container"),
  weeklyEmptyNote: document.getElementById("weekly-empty-note"),
  subjectBreakdownPanel: document.getElementById("subject-breakdown-panel"),
  subjectBreakdownList: document.getElementById("subject-breakdown-list"),
  sessionModesPanel: document.getElementById("session-modes-panel"),
  sessionModesBar: document.getElementById("session-modes-bar"),
  sessionModesSummary: document.getElementById("session-modes-summary"),
  insightsTodayTotal: document.getElementById("insights-today-total"),
  insightsTodayEmpty: document.getElementById("insights-today-empty"),
  insightsSessionsList: document.getElementById("insights-sessions-list"),

  // Settings view
  goalDecrease: document.getElementById("goal-decrease"),
  goalIncrease: document.getElementById("goal-increase"),
  goalInput: document.getElementById("goal-input"),
  goalFeedback: document.getElementById("goal-feedback"),
  themeButtons: document.querySelectorAll("[data-theme-choice]"),
  keepAwakeToggle: document.getElementById("keep-awake-toggle"),
  examNameInput: document.getElementById("exam-name-input"),
  examDateInput: document.getElementById("exam-date-input"),
  examClearButton: document.getElementById("exam-clear-button"),
  examFeedback: document.getElementById("exam-feedback"),
  settingsLabelsList: document.getElementById("settings-labels-list"),
  settingsAddLabelForm: document.getElementById("settings-add-label-form"),
  settingsLabelInput: document.getElementById("settings-label-input"),
  settingsLabelFeedback: document.getElementById("settings-label-feedback"),

  // Install prompt
  installSection: document.getElementById("install-section"),
  installPromptRow: document.getElementById("install-prompt-row"),
  installAppButton: document.getElementById("install-app-button"),
  dismissInstallButton: document.getElementById("dismiss-install-button"),
  iosInstallHint: document.getElementById("ios-install-hint"),
  dismissIosHintButton: document.getElementById("dismiss-ios-hint-button"),

  // Backup
  exportButton: document.getElementById("export-button"),
  importButton: document.getElementById("import-button"),
  importFileInput: document.getElementById("import-file-input"),
  backupFeedback: document.getElementById("backup-feedback"),

  // Toast notification
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toast-message"),
  toastUndoButton: document.getElementById("toast-undo-button"),

  // Keyboard shortcuts dialog
  openShortcutsButton: document.getElementById("open-shortcuts-button"),
  shortcutsBackdrop: document.getElementById("shortcuts-backdrop"),
  shortcutsDialog: document.getElementById("shortcuts-dialog"),
  shortcutsCloseButton: document.getElementById("shortcuts-close-button"),

  // Confirmation dialog
  confirmBackdrop: document.getElementById("confirm-backdrop"),
  confirmDialog: document.getElementById("confirm-dialog"),
  confirmTitle: document.getElementById("confirm-title"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmCancelButton: document.getElementById("confirm-cancel-button"),
  confirmOkButton: document.getElementById("confirm-ok-button"),
};

// ==========================================================================
// 2. State
// ==========================================================================
const state = {
  currentView: "focus",
  labels: [],
  sessions: [], // array of { id, date, label, durationSeconds, createdAt }
  goalMinutes: DEFAULT_GOAL_MINUTES,
  activeSession: null, // null or { label, status, startedAt, elapsedBeforePauseMs, mode }
  selectedLabel: "",
  selectedMode: null, // null | "learn" | "revise" | "practice"
  exam: null, // null or { name, date }
  labelTargets: {}, // Record<string, number> weekly target in minutes
  themePreference: "system", // "system" | "light" | "dark"
  keepAwake: true,
  wakeLockSentinel: null,
  displayIntervalId: null,
  storageWarnings: [],
  wasGoalReached: false,
  goalPulseTimeoutId: null,
  lastRenderedTitle: "",
  lastTickSecond: null,
  prevTimerState: "idle",
  toastTimeoutId: null,
  toastOnUndo: null,
  immersiveTimeoutId: null,
  inlineGoalCancelling: false,
  deferredInstallPrompt: null,
  installDismissed: false,
  iosHintDismissed: false,
  dialogOnConfirm: null,
  dialogLastFocus: null,
  resizeTimerId: null,
};

// ==========================================================================
// 3. Storage Helpers (IndexedDB primary with graceful localStorage fallback)
// ==========================================================================
const storageClient = Storage.createStorageClient({
  indexedDB: window.indexedDB,
  localStorage: window.localStorage,
  crypto: window.crypto,
});

function addStorageWarning(message) {
  if (state.storageWarnings.indexOf(message) === -1) {
    state.storageWarnings.push(message);
  }
}

function handlePersistError(error) {
  console.warn("Could not persist changes to storage:", error);
  addStorageWarning("Could not save changes to browser storage. Changes apply for this visit only.");
  renderStorageWarning();
}

function persistPromise(promise) {
  promise.catch(handlePersistError);
  return promise;
}

function isValidDateString(dateString) {
  return Core.isValidDateString(dateString);
}

function hasLabelCaseInsensitive(labels, candidateLabel) {
  return Core.hasLabelCaseInsensitive(labels, candidateLabel);
}

function saveLabels(labels) {
  return persistPromise(storageClient.saveLabels(labels));
}

function saveActiveSession(session) {
  return persistPromise(storageClient.saveActiveSession(session));
}

function persistSessionPut(session) {
  return persistPromise(storageClient.putSession(session));
}

function persistSessionDelete(sessionId) {
  return persistPromise(storageClient.deleteSession(sessionId));
}

function saveGoalMinutes(goalMinutes) {
  return persistPromise(storageClient.saveSetting("goalMinutes", goalMinutes));
}

function saveKeepAwake(enabled) {
  return persistPromise(storageClient.saveSetting("keepAwake", Boolean(enabled)));
}

function saveThemeSetting(preference) {
  return persistPromise(storageClient.saveSetting("theme", preference));
}

function saveExam(exam) {
  return persistPromise(storageClient.saveSetting("exam", exam));
}

function saveLabelTargets(labelTargets) {
  return persistPromise(storageClient.saveSetting("labelTargets", labelTargets));
}

// ==========================================================================
// 4. Theme & PWA Helpers
// ==========================================================================
function loadThemePreference() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.THEME);
    return Core.normalizeThemePreference(saved);
  } catch (error) {
    // Ignore storage error and fall back to system preference.
  }
  return "system";
}

function applyThemePreference(preference) {
  const normalized = Core.normalizeThemePreference(preference);
  state.themePreference = normalized;

  if (normalized === "light" || normalized === "dark") {
    document.documentElement.setAttribute("data-theme", normalized);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }

  saveThemeSetting(normalized);
  updateThemeColorMeta();
  renderThemeToggle();
}

function updateThemeColorMeta() {
  const metaTags = document.querySelectorAll('meta[name="theme-color"]');
  if (metaTags.length === 0) {
    return;
  }

  if (state.themePreference === "light") {
    for (let i = 0; i < metaTags.length; i += 1) {
      metaTags[i].setAttribute("content", "#F6F4EF");
    }
  } else if (state.themePreference === "dark") {
    for (let i = 0; i < metaTags.length; i += 1) {
      metaTags[i].setAttribute("content", "#0B0B0C");
    }
  } else {
    // Restore media-matched colors for System mode.
    for (let i = 0; i < metaTags.length; i += 1) {
      const media = metaTags[i].getAttribute("media") || "";
      if (media.indexOf("light") !== -1) {
        metaTags[i].setAttribute("content", "#F6F4EF");
      } else {
        metaTags[i].setAttribute("content", "#0B0B0C");
      }
    }
  }
}

function isStandaloneMode() {
  return (
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true
  );
}

function isIosSafari() {
  const ua = window.navigator.userAgent || "";
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.indexOf("Macintosh") !== -1 && "ontouchend" in document);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return isIos && isSafari;
}

function registerServiceWorker() {
  if (!("serviceWorker" in window.navigator)) {
    return;
  }

  // Only register on http/https so opening index.html directly via file:// stays error-free.
  if (window.location.protocol !== "https:" && window.location.protocol !== "http:") {
    return;
  }

  const doRegister = function () {
    window.navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function (error) {
      console.warn("Service worker registration failed:", error);
    });
  };

  if (document.readyState === "complete") {
    doRegister();
  } else {
    window.addEventListener("load", doRegister);
  }
}

// Keep screen awake using the Screen Wake Lock API while running (fail silently).
async function requestWakeLock() {
  if (!state.keepAwake || document.hidden) {
    return;
  }
  if (state.activeSession === null || state.activeSession.status !== "running") {
    return;
  }
  if (state.wakeLockSentinel !== null) {
    return;
  }
  if (!("wakeLock" in window.navigator) || typeof window.navigator.wakeLock.request !== "function") {
    return;
  }

  try {
    const sentinel = await window.navigator.wakeLock.request("screen");
    // Guard against the session pausing/ending while the request was pending.
    if (
      !state.keepAwake ||
      document.hidden ||
      state.activeSession === null ||
      state.activeSession.status !== "running"
    ) {
      sentinel.release().catch(function () {});
      return;
    }

    state.wakeLockSentinel = sentinel;
    sentinel.addEventListener("release", function () {
      if (state.wakeLockSentinel === sentinel) {
        state.wakeLockSentinel = null;
      }
    });
  } catch (error) {
    // Unsupported, denied, or blocked by low-power mode: fail silently.
  }
}

function releaseWakeLock() {
  if (state.wakeLockSentinel === null) {
    return;
  }
  const sentinel = state.wakeLockSentinel;
  state.wakeLockSentinel = null;
  try {
    const result = sentinel.release();
    if (result && typeof result.catch === "function") {
      result.catch(function () {});
    }
  } catch (error) {
    // Ignore release errors on stale sentinels.
  }
}

// ==========================================================================
// 5. Timer & Date Logic (pure math delegated to core.js)
// ==========================================================================
// Always derive elapsed time from real wall-clock timestamps.
function getElapsedMilliseconds(session) {
  return Core.getElapsedMilliseconds(session, Date.now());
}

function padTwoDigits(value) {
  return Core.padTwoDigits(value);
}

// Compact hero clock format: MM:SS under an hour, H:MM:SS at 1 hour and above.
function formatClockDisplay(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return {
      text: hours + ":" + padTwoDigits(minutes) + ":" + padTwoDigits(seconds),
      isLong: true,
    };
  }

  return {
    text: padTwoDigits(minutes) + ":" + padTwoDigits(seconds),
    isLong: false,
  };
}

function formatReadableDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0 && minutes > 0) {
    return hours + "h " + minutes + "m";
  }
  if (hours > 0) {
    return hours + "h";
  }
  if (minutes > 0 && seconds > 0) {
    return minutes + "m " + seconds + "s";
  }
  if (minutes > 0) {
    return minutes + "m";
  }
  return seconds + "s";
}

function formatShortMinutes(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));

  if (safeSeconds === 0) {
    return "0m";
  }
  if (safeSeconds < 60) {
    return safeSeconds + "s";
  }

  const totalMinutes = Math.floor(safeSeconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return hours + "h " + minutes + "m";
  }
  if (hours > 0) {
    return hours + "h";
  }
  return minutes + "m";
}

// Local start time derived from createdAt - durationSeconds * 1000.
function formatSessionStartTime(session) {
  const startMs = Math.max(0, session.createdAt - session.durationSeconds * 1000);
  const startDate = new Date(startMs);
  return startDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

// Always format calendar dates in the user's local timezone (YYYY-MM-DD), never UTC.
function getLocalDateString(date) {
  return Core.getLocalDateString(date);
}

function formatFriendlyDate(date) {
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

function getLastSevenDateStrings() {
  const dateStrings = [];
  // Anchor at local noon so DST shifts never skip or repeat a day.
  const baseDate = new Date();
  baseDate.setHours(12, 0, 0, 0);

  for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
    const dayDate = new Date(baseDate.getTime());
    dayDate.setDate(baseDate.getDate() - daysAgo);
    dateStrings.push(getLocalDateString(dayDate));
  }

  return dateStrings;
}

function getChartDayLabel(dateString, isToday) {
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const parts = dateString.split("-");
  const localDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0, 0);

  return {
    weekday: isToday ? "Today" : weekdayNames[localDate.getDay()],
    dayNumber: String(Number(parts[2])),
    fullDate: localDate.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }),
  };
}

function createSessionId() {
  return Core.createUuid(window.crypto);
}

function getSessionsForDate(dateString) {
  const matching = state.sessions.filter(function (session) {
    return session.date === dateString;
  });

  matching.sort(function (a, b) {
    return b.createdAt - a.createdAt;
  });

  return matching;
}

function calculateTotalSeconds(sessions) {
  return Core.calculateTotalSeconds(sessions);
}

function groupSecondsByDate(sessions) {
  return Core.groupSecondsByDate(sessions);
}

function calculateStreak(sessions, goalMinutes) {
  return Core.calculateStreak(sessions, goalMinutes);
}

function getTodaySecondsWithLive() {
  const todayString = getLocalDateString(new Date());
  const loggedSeconds = calculateTotalSeconds(getSessionsForDate(todayString));
  const liveSeconds = state.activeSession
    ? Math.floor(getElapsedMilliseconds(state.activeSession) / 1000)
    : 0;
  return {
    loggedSeconds: loggedSeconds,
    liveSeconds: liveSeconds,
    totalSeconds: loggedSeconds + liveSeconds,
  };
}

function stopDisplayRefresh() {
  if (state.displayIntervalId !== null) {
    window.clearInterval(state.displayIntervalId);
    state.displayIntervalId = null;
  }
}

function startDisplayRefresh() {
  stopDisplayRefresh();
  state.displayIntervalId = window.setInterval(function () {
    renderTimerLive();
  }, DISPLAY_REFRESH_INTERVAL_MS);
}

function startSession() {
  if (state.activeSession !== null) {
    return;
  }

  closeInlineAddLabel();

  const labelToUse = state.selectedLabel || state.labels[0];
  state.selectedLabel = labelToUse;
  state.activeSession = Core.createRunningSession(labelToUse, Date.now(), state.selectedMode);

  saveActiveSession(state.activeSession);
  startDisplayRefresh();
  requestWakeLock();
  resetImmersiveTimer();
  renderAll();
}

function toggleSessionMode(modeChoice) {
  const normalized = Core.normalizeSessionMode(modeChoice);
  const currentMode = state.activeSession !== null ? state.activeSession.mode : state.selectedMode;
  const nextMode = currentMode === normalized ? null : normalized;

  state.selectedMode = nextMode;
  if (state.activeSession !== null) {
    state.activeSession = Object.assign({}, state.activeSession, { mode: nextMode });
    saveActiveSession(state.activeSession);
  }

  renderModeSelector();
}

function pauseSession() {
  if (state.activeSession === null || state.activeSession.status !== "running") {
    return;
  }

  state.activeSession = Core.pauseRunningSession(state.activeSession, Date.now());

  saveActiveSession(state.activeSession);
  stopDisplayRefresh();
  releaseWakeLock();
  exitImmersiveMode();
  renderAll();
}

function resumeSession() {
  if (state.activeSession === null || state.activeSession.status !== "paused") {
    return;
  }

  state.activeSession = Core.resumePausedSession(state.activeSession, Date.now());

  saveActiveSession(state.activeSession);
  startDisplayRefresh();
  requestWakeLock();
  resetImmersiveTimer();
  renderAll();
}

function toggleStartPauseResume() {
  if (state.activeSession === null) {
    startSession();
  } else if (state.activeSession.status === "running") {
    pauseSession();
  } else {
    resumeSession();
  }
}

function finishSession() {
  if (state.activeSession === null) {
    return;
  }

  const outcome = Core.computeFinishOutcome(state.activeSession, Date.now(), {
    crypto: window.crypto,
  });
  const previousActiveSession = outcome.previousActiveSession;
  const durationSeconds = outcome.durationSeconds;
  const sessionLabel = previousActiveSession.label;

  state.activeSession = null;
  saveActiveSession(null);
  stopDisplayRefresh();
  releaseWakeLock();
  exitImmersiveMode();

  if (!outcome.shouldSave) {
    renderAll();
    showToast("Too short to save", { durationMs: TOAST_INFO_DURATION_MS });
    return;
  }

  const savedSession = outcome.savedSession;

  state.sessions.push(savedSession);
  persistSessionPut(savedSession);
  renderAll();

  showToast("Saved " + sessionLabel + " · " + formatReadableDuration(durationSeconds), {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      state.sessions = state.sessions.filter(function (session) {
        return session.id !== savedSession.id;
      });
      persistSessionDelete(savedSession.id);

      // Restore the interrupted session exactly as it was before Finish.
      state.activeSession = previousActiveSession;
      state.selectedLabel = previousActiveSession.label;
      state.selectedMode = previousActiveSession.mode || null;
      saveActiveSession(state.activeSession);

      if (state.activeSession.status === "running") {
        startDisplayRefresh();
        requestWakeLock();
        resetImmersiveTimer();
      } else {
        stopDisplayRefresh();
        releaseWakeLock();
        exitImmersiveMode();
      }

      renderAll();
    },
  });
}

function discardSession() {
  if (state.activeSession === null) {
    return;
  }

  state.activeSession = null;
  saveActiveSession(null);
  stopDisplayRefresh();
  releaseWakeLock();
  exitImmersiveMode();
  renderAll();
}

function deleteSession(sessionId) {
  let deletedSession = null;
  for (let i = 0; i < state.sessions.length; i += 1) {
    if (state.sessions[i].id === sessionId) {
      deletedSession = state.sessions[i];
      break;
    }
  }

  if (deletedSession === null) {
    return;
  }

  state.sessions = state.sessions.filter(function (session) {
    return session.id !== sessionId;
  });
  persistSessionDelete(sessionId);
  renderAll();

  const readableDuration = formatReadableDuration(deletedSession.durationSeconds);
  showToast("Deleted " + deletedSession.label + " · " + readableDuration, {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      const alreadyExists = state.sessions.some(function (session) {
        return session.id === deletedSession.id;
      });
      if (!alreadyExists) {
        state.sessions.push(deletedSession);
        persistSessionPut(deletedSession);
        renderAll();
      }
    },
  });
}

function updateDailyGoal(rawValue, options) {
  const opts = options || {};
  const trimmed = String(rawValue).trim();

  if (!/^\d+$/.test(trimmed)) {
    setFeedback(elements.goalFeedback, "Enter a whole number of at least 1 minute.", "error");
    return false;
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    setFeedback(elements.goalFeedback, "Enter a whole number of at least 1 minute.", "error");
    return false;
  }

  state.goalMinutes = parsed;
  saveGoalMinutes(state.goalMinutes);
  elements.goalInput.value = String(state.goalMinutes);

  if (opts.silent !== true) {
    setFeedback(elements.goalFeedback, "Goal set to " + state.goalMinutes + " min.", "success");
  } else {
    setFeedback(elements.goalFeedback, "", "");
  }

  renderAll();
  return true;
}

function addCustomLabel(rawInput, feedbackElement) {
  const trimmed = rawInput.trim();

  if (trimmed.length === 0) {
    setFeedback(feedbackElement, "Enter a label name.", "error");
    return false;
  }

  if (hasLabelCaseInsensitive(state.labels, trimmed)) {
    setFeedback(feedbackElement, "That label already exists.", "error");
    return false;
  }

  state.labels.push(trimmed);
  saveLabels(state.labels);

  if (state.activeSession === null) {
    state.selectedLabel = trimmed;
    setFeedback(feedbackElement, "", "");
  } else {
    setFeedback(feedbackElement, "Added " + trimmed + ". Available after finishing.", "info");
  }

  renderLabels({ scrollToSelected: true });
  return true;
}

function deleteLabel(labelToDelete) {
  if (state.labels.length <= 1) {
    setFeedback(elements.settingsLabelFeedback, "Keep at least one label.", "error");
    return;
  }

  state.labels = state.labels.filter(function (label) {
    return label !== labelToDelete;
  });
  state.labelTargets = Core.syncLabelTargetsOnDelete(state.labelTargets, labelToDelete);
  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);

  if (state.activeSession === null && state.selectedLabel === labelToDelete) {
    state.selectedLabel = state.labels[0];
  }

  setFeedback(elements.settingsLabelFeedback, "", "");
  renderLabels();
  renderSubjectBreakdown();
}

function updateLabelTarget(labelName, rawHours, inputElement) {
  const result = Core.parseTargetHoursToMinutes(rawHours);
  if (!result.valid) {
    setFeedback(elements.settingsLabelFeedback, result.error, "error");
    const existingMinutes = state.labelTargets[labelName];
    inputElement.value = existingMinutes ? Core.formatTargetHours(existingMinutes) : "";
    return false;
  }

  const nextTargets = Object.assign({}, state.labelTargets);
  if (result.minutes === null) {
    delete nextTargets[labelName];
    inputElement.value = "";
  } else {
    nextTargets[labelName] = result.minutes;
    inputElement.value = Core.formatTargetHours(result.minutes);
  }

  state.labelTargets = nextTargets;
  saveLabelTargets(state.labelTargets);
  setFeedback(elements.settingsLabelFeedback, "", "");
  renderSubjectBreakdown();
  return true;
}

function updateExamFromInputs() {
  const rawName = elements.examNameInput.value.trim();
  const rawDate = elements.examDateInput.value.trim();
  const hasAnyValue = rawName.length > 0 || rawDate.length > 0;
  elements.examClearButton.hidden = !hasAnyValue;

  if (!hasAnyValue) {
    state.exam = null;
    saveExam(null);
    setFeedback(elements.examFeedback, "", "");
    renderExamCountdown();
    return;
  }

  if (rawName.length === 0 || rawDate.length === 0) {
    state.exam = null;
    saveExam(null);
    setFeedback(elements.examFeedback, "", "");
    renderExamCountdown();
    return;
  }

  const normalized = Core.normalizeExam({ name: rawName, date: rawDate });
  if (!normalized) {
    setFeedback(elements.examFeedback, "Enter a valid target date.", "error");
    return;
  }

  state.exam = normalized;
  saveExam(state.exam);
  setFeedback(elements.examFeedback, "", "");
  renderExamCountdown();
}

function clearExam() {
  elements.examNameInput.value = "";
  elements.examDateInput.value = "";
  elements.examClearButton.hidden = true;
  state.exam = null;
  saveExam(null);
  setFeedback(elements.examFeedback, "", "");
  renderExamCountdown();
}

// ==========================================================================
// 6. Backup Export & Import (backward-compatible, duplicate-free merge)
// ==========================================================================
function exportBackupJson() {
  try {
    const backupData = Core.buildBackupPayload({
      goalMinutes: state.goalMinutes,
      labels: state.labels,
      sessions: state.sessions,
      exam: state.exam,
      labelTargets: state.labelTargets,
      exportedAt: new Date().toISOString(),
      crypto: window.crypto,
    });

    const jsonText = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const fileName = "daily-focus-backup-" + getLocalDateString(new Date()) + ".json";

    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(function () {
      URL.revokeObjectURL(objectUrl);
    }, 1000);

    setFeedback(elements.backupFeedback, "Exported " + fileName, "success");
  } catch (error) {
    console.warn("Could not export backup JSON:", error);
    setFeedback(elements.backupFeedback, "Could not export backup. Try again.", "error");
  }
}

function handleImportFileChange(event) {
  const files = event.target.files;
  if (!files || files.length === 0) {
    return;
  }

  const file = files[0];
  const reader = new FileReader();

  reader.onload = function () {
    elements.importFileInput.value = "";

    let parsed = null;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch (error) {
      setFeedback(elements.backupFeedback, "That file is not valid JSON.", "error");
      return;
    }

    const validation = Core.validateAndMigrateBackup(parsed, { crypto: window.crypto });
    if (!validation.valid) {
      setFeedback(elements.backupFeedback, "Import failed: " + validation.error, "error");
      return;
    }

    const preview = Core.mergeImportedBackup(
      {
        labels: state.labels,
        goalMinutes: state.goalMinutes,
        sessions: state.sessions,
        exam: state.exam,
        labelTargets: state.labelTargets,
      },
      validation
    );
    const summary =
      "Merge this backup into your data?\n" +
      preview.addedCount + " new sessions · " +
      preview.skippedDuplicateCount + " duplicates skipped · " +
      preview.labels.length + " labels · " +
      preview.goalMinutes + " min goal";

    openConfirmDialog({
      title: "Import backup",
      message: summary,
      confirmLabel: "Merge backup",
      destructive: false,
      onConfirm: function () {
        const merged = Core.mergeImportedBackup(
          {
            labels: state.labels,
            goalMinutes: state.goalMinutes,
            sessions: state.sessions,
            exam: state.exam,
            labelTargets: state.labelTargets,
          },
          validation
        );
        state.labels = merged.labels;
        state.goalMinutes = merged.goalMinutes;
        state.sessions = merged.sessions;
        state.exam = merged.exam;
        state.labelTargets = merged.labelTargets;

        if (state.activeSession === null && state.labels.indexOf(state.selectedLabel) === -1) {
          state.selectedLabel = state.labels[0];
        }

        elements.goalInput.value = String(state.goalMinutes);
        renderAll();

        storageClient
          .importData({
            labels: state.labels,
            goalMinutes: state.goalMinutes,
            sessions: state.sessions,
            exam: state.exam,
            labelTargets: state.labelTargets,
          })
          .then(function (ok) {
            if (ok) {
              state.storageWarnings = [];
              renderStorageWarning();
              const message =
                merged.addedCount === 0 && merged.skippedDuplicateCount > 0
                  ? "No new sessions (" + merged.skippedDuplicateCount + " already saved)."
                  : "Imported " + merged.addedCount + " sessions.";
              setFeedback(elements.backupFeedback, message, "success");
            } else {
              setFeedback(
                elements.backupFeedback,
                "Loaded for this visit, but storage could not save all data.",
                "error"
              );
            }
          })
          .catch(function (error) {
            console.warn("Could not save imported backup:", error);
            setFeedback(
              elements.backupFeedback,
              "Loaded for this visit, but storage could not save all data.",
              "error"
            );
          });
      },
    });
  };

  reader.onerror = function () {
    elements.importFileInput.value = "";
    setFeedback(elements.backupFeedback, "Could not read that file.", "error");
  };

  reader.readAsText(file);
}

// ==========================================================================
// 7. In-App Confirmation Dialog, Toast & Immersive Mode
// ==========================================================================
function hideToast() {
  if (state.toastTimeoutId !== null) {
    window.clearTimeout(state.toastTimeoutId);
    state.toastTimeoutId = null;
  }
  state.toastOnUndo = null;
  elements.toast.hidden = true;
  elements.toastUndoButton.hidden = true;
}

function showToast(message, options) {
  const opts = options || {};
  hideToast();

  elements.toastMessage.textContent = message;
  if (typeof opts.onUndo === "function") {
    state.toastOnUndo = opts.onUndo;
    elements.toastUndoButton.hidden = false;
  } else {
    elements.toastUndoButton.hidden = true;
  }

  elements.toast.hidden = false;

  const durationMs = typeof opts.durationMs === "number" ? opts.durationMs : TOAST_INFO_DURATION_MS;
  state.toastTimeoutId = window.setTimeout(function () {
    hideToast();
  }, durationMs);
}

function exitImmersiveMode() {
  if (state.immersiveTimeoutId !== null) {
    window.clearTimeout(state.immersiveTimeoutId);
    state.immersiveTimeoutId = null;
  }
  if (document.body.classList.contains("is-immersive")) {
    document.body.classList.remove("is-immersive");
  }
}

function resetImmersiveTimer() {
  if (document.body.classList.contains("is-immersive")) {
    document.body.classList.remove("is-immersive");
  }
  if (state.immersiveTimeoutId !== null) {
    window.clearTimeout(state.immersiveTimeoutId);
    state.immersiveTimeoutId = null;
  }

  const isRunningOnFocus =
    state.currentView === "focus" &&
    state.activeSession !== null &&
    state.activeSession.status === "running";

  if (!isRunningOnFocus) {
    return;
  }

  state.immersiveTimeoutId = window.setTimeout(function () {
    state.immersiveTimeoutId = null;
    if (
      state.currentView === "focus" &&
      state.activeSession !== null &&
      state.activeSession.status === "running"
    ) {
      document.body.classList.add("is-immersive");
    }
  }, IMMERSIVE_IDLE_DELAY_MS);
}

function isDialogOpen() {
  return !elements.confirmBackdrop.hidden || !elements.shortcutsBackdrop.hidden;
}

function isShortcutsDialogOpen() {
  return !elements.shortcutsBackdrop.hidden;
}

function openShortcutsDialog() {
  if (isShortcutsDialogOpen()) {
    return;
  }
  state.dialogLastFocus = document.activeElement;
  elements.shortcutsBackdrop.hidden = false;
  elements.shortcutsCloseButton.focus();
}

function closeShortcutsDialog() {
  if (!isShortcutsDialogOpen()) {
    return;
  }
  elements.shortcutsBackdrop.hidden = true;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function openConfirmDialog(options) {
  state.dialogLastFocus = document.activeElement;
  state.dialogOnConfirm = options.onConfirm || null;

  elements.confirmTitle.textContent = options.title || "Confirm";
  elements.confirmMessage.textContent = options.message || "";
  elements.confirmOkButton.textContent = options.confirmLabel || "Confirm";
  elements.confirmOkButton.className = options.destructive
    ? "btn btn-danger-solid"
    : "btn btn-primary";

  elements.confirmBackdrop.hidden = false;
  elements.confirmCancelButton.focus();
}

function closeConfirmDialog() {
  elements.confirmBackdrop.hidden = true;
  state.dialogOnConfirm = null;

  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

// ==========================================================================
// 8. Rendering
// ==========================================================================
function setFeedback(element, message, type) {
  element.textContent = message;
  element.classList.remove("is-error", "is-success");
  if (type === "error") {
    element.classList.add("is-error");
  } else if (type === "success") {
    element.classList.add("is-success");
  }
}

function renderStorageWarning() {
  if (state.storageWarnings.length === 0) {
    elements.storageWarning.textContent = "";
    elements.storageWarning.hidden = true;
    return;
  }
  elements.storageWarning.textContent = state.storageWarnings.join(" ");
  elements.storageWarning.hidden = false;
}

function switchView(viewName) {
  if (!elements.views[viewName]) {
    return;
  }

  state.currentView = viewName;
  document.body.setAttribute("data-view", viewName);

  const viewKeys = ["focus", "insights", "settings"];
  for (let i = 0; i < viewKeys.length; i += 1) {
    const key = viewKeys[i];
    elements.views[key].hidden = key !== viewName;
  }

  for (let i = 0; i < elements.navButtons.length; i += 1) {
    const btn = elements.navButtons[i];
    const isActive = btn.getAttribute("data-nav") === viewName;
    btn.classList.toggle("is-active", isActive);
    if (isActive) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  }

  // Re-measure chart when switching to Insights so SVG text stays crisp.
  if (viewName === "insights") {
    renderWeeklyChart();
    renderSubjectBreakdown();
    renderSessionModes();
    renderExamCountdown();
  }

  if (viewName === "focus") {
    updateLabelStripFades();
    resetImmersiveTimer();
  } else {
    exitImmersiveMode();
  }
}

function renderThemeToggle() {
  for (let i = 0; i < elements.themeButtons.length; i += 1) {
    const btn = elements.themeButtons[i];
    const choice = btn.getAttribute("data-theme-choice");
    btn.setAttribute("aria-pressed", choice === state.themePreference ? "true" : "false");
  }
}

function renderKeepAwakeToggle() {
  elements.keepAwakeToggle.setAttribute("aria-checked", state.keepAwake ? "true" : "false");
}

function renderInstallSection() {
  if (isStandaloneMode()) {
    elements.installSection.hidden = true;
    return;
  }

  const showPrompt = state.deferredInstallPrompt !== null && !state.installDismissed;
  const showIos = !showPrompt && isIosSafari() && !state.iosHintDismissed;

  elements.installPromptRow.hidden = !showPrompt;
  elements.iosInstallHint.hidden = !showIos;
  elements.installSection.hidden = !(showPrompt || showIos);
}

// Toggle 24px left/right edge fade masks only on sides that have hidden overflow.
function updateLabelStripFades() {
  const scroller = elements.labelChipsScroll;
  if (!scroller || elements.labelStripWrapper.hidden) {
    return;
  }

  const maxScroll = scroller.scrollWidth - scroller.clientWidth;
  const hasLeftOverflow = maxScroll > 2 && scroller.scrollLeft > 2;
  const hasRightOverflow = maxScroll > 2 && scroller.scrollLeft < maxScroll - 2;

  scroller.setAttribute("data-fade-left", hasLeftOverflow ? "true" : "false");
  scroller.setAttribute("data-fade-right", hasRightOverflow ? "true" : "false");
}

function scrollSelectedChipIntoView(behavior) {
  const scroller = elements.labelChipsScroll;
  if (!scroller || elements.labelStripWrapper.hidden) {
    return;
  }

  const selectedChip = elements.labelChips.querySelector(".chip.is-selected");
  if (!selectedChip) {
    return;
  }

  if (typeof selectedChip.scrollIntoView === "function") {
    selectedChip.scrollIntoView({
      behavior: behavior || "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }
  updateLabelStripFades();
}

// Render label chips on Focus view (replaced by static label while running/paused)
// AND manage-labels list on Settings view.
function renderExamCountdown() {
  const countdown = Core.getExamCountdown(state.exam);
  const text = countdown ? countdown.text : "";
  const isHidden = !countdown;

  elements.focusExamCountdown.textContent = text;
  elements.focusExamCountdown.hidden = isHidden;
  elements.insightsExamCountdown.textContent = text;
  elements.insightsExamCountdown.hidden = isHidden;
}

function renderExamSettings() {
  if (state.exam) {
    if (document.activeElement !== elements.examNameInput) {
      elements.examNameInput.value = state.exam.name;
    }
    if (document.activeElement !== elements.examDateInput) {
      elements.examDateInput.value = state.exam.date;
    }
    elements.examClearButton.hidden = false;
  } else {
    const hasPartial =
      elements.examNameInput.value.trim().length > 0 ||
      elements.examDateInput.value.trim().length > 0;
    elements.examClearButton.hidden = !hasPartial;
  }
}

function renderModeSelector() {
  const activeMode =
    state.activeSession !== null ? state.activeSession.mode : state.selectedMode;
  for (let i = 0; i < elements.modeButtons.length; i += 1) {
    const btn = elements.modeButtons[i];
    const mode = btn.getAttribute("data-mode");
    btn.setAttribute("aria-pressed", mode === activeMode ? "true" : "false");
  }
}

function renderSubjectBreakdown() {
  const dateStrings = getLastSevenDateStrings();
  const rows = Core.calculateSubjectBreakdown(
    state.sessions,
    state.labels,
    state.labelTargets,
    dateStrings
  );

  if (rows.length === 0) {
    elements.subjectBreakdownList.textContent = "";
    elements.subjectBreakdownPanel.hidden = true;
    return;
  }

  let maxUntargetedSeconds = 1;
  for (let i = 0; i < rows.length; i += 1) {
    if (!rows[i].hasTarget && rows[i].loggedSeconds > maxUntargetedSeconds) {
      maxUntargetedSeconds = rows[i].loggedSeconds;
    }
  }

  elements.subjectBreakdownList.textContent = "";
  for (let i = 0; i < rows.length; i += 1) {
    const entry = rows[i];
    const li = document.createElement("li");
    li.className = "subject-row";

    const meta = document.createElement("div");
    meta.className = "subject-row-meta";

    const nameEl = document.createElement("span");
    nameEl.className = "subject-name";
    nameEl.textContent = entry.label;

    const valueEl = document.createElement("span");
    valueEl.className = "subject-value tabular-nums";
    const loggedText = formatShortMinutes(entry.loggedSeconds);
    if (entry.hasTarget) {
      const strong = document.createElement("strong");
      strong.textContent = loggedText;
      valueEl.appendChild(strong);
      valueEl.appendChild(
        document.createTextNode(" / " + Core.formatTargetHours(entry.targetMinutes) + "h")
      );
    } else {
      valueEl.textContent = loggedText;
    }

    meta.appendChild(nameEl);
    meta.appendChild(valueEl);

    const track = document.createElement("div");
    track.className = "subject-track";
    const fill = document.createElement("div");
    const widthPercent = entry.hasTarget
      ? entry.progressPercent
      : Math.max(2, Math.round((entry.loggedSeconds / maxUntargetedSeconds) * 100));
    fill.className = entry.hasTarget
      ? "subject-fill is-targeted"
      : "subject-fill is-untargeted";
    fill.style.width = (entry.loggedSeconds > 0 ? Math.max(2, widthPercent) : 0) + "%";
    track.appendChild(fill);

    li.appendChild(meta);
    li.appendChild(track);
    elements.subjectBreakdownList.appendChild(li);
  }

  elements.subjectBreakdownPanel.hidden = false;
}

function renderSessionModes() {
  const dateStrings = getLastSevenDateStrings();
  const split = Core.calculateModeSplit(state.sessions, dateStrings);

  if (!split) {
    elements.sessionModesBar.textContent = "";
    elements.sessionModesSummary.textContent = "";
    elements.sessionModesPanel.hidden = true;
    return;
  }

  elements.sessionModesBar.textContent = "";
  const summaryParts = [];
  const ariaParts = [];

  for (let i = 0; i < split.entries.length; i += 1) {
    const entry = split.entries[i];
    if (entry.seconds <= 0) {
      continue;
    }
    const seg = document.createElement("span");
    seg.className = "mode-segment is-" + entry.mode;
    seg.style.width = entry.percent + "%";
    elements.sessionModesBar.appendChild(seg);
    summaryParts.push(entry.label + " " + entry.percent + "%");
    ariaParts.push(entry.label + " " + entry.percent + " percent");
  }

  elements.sessionModesBar.setAttribute("aria-label", "Session mode distribution: " + ariaParts.join(", "));
  elements.sessionModesSummary.textContent = summaryParts.join(" · ");
  elements.sessionModesPanel.hidden = false;
}

function renderLabels(options) {
  const opts = options || {};
  const session = state.activeSession;
  const isLocked = session !== null;
  const displayLabels = state.labels.slice();

  elements.labelStripWrapper.hidden = isLocked;
  // Show static label in the exact same 40px header slot while running or paused
  // so nothing shifts vertically across idle, running, and paused states.
  elements.activeSessionLabel.hidden = !isLocked;

  if (isLocked) {
    closeInlineAddLabel();
    elements.activeSessionLabel.textContent = session.label;
  } else {
    elements.activeSessionLabel.textContent = "";
    elements.labelChips.textContent = "";
    for (let i = 0; i < displayLabels.length; i += 1) {
      const labelText = displayLabels[i];
      const isSelected = labelText === state.selectedLabel;

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = isSelected ? "chip is-selected" : "chip";
      chip.setAttribute("role", "radio");
      chip.setAttribute("aria-checked", isSelected ? "true" : "false");
      chip.textContent = labelText;
      chip.addEventListener("click", function () {
        state.selectedLabel = labelText;
        renderLabels({ scrollToSelected: true });
      });
      elements.labelChips.appendChild(chip);
    }

    if (opts.scrollToSelected) {
      window.requestAnimationFrame(function () {
        scrollSelectedChipIntoView("smooth");
        window.setTimeout(updateLabelStripFades, 350);
      });
    } else {
      window.requestAnimationFrame(updateLabelStripFades);
    }
  }

  // Settings manage labels list
  elements.settingsLabelsList.textContent = "";
  for (let i = 0; i < state.labels.length; i += 1) {
    const labelText = state.labels[i];
    const row = document.createElement("li");
    row.className = "manage-label-row";

    const nameSpan = document.createElement("span");
    nameSpan.className = "manage-label-name";
    nameSpan.textContent = labelText;

    const targetInput = document.createElement("input");
    targetInput.type = "number";
    targetInput.className = "label-target-input tabular-nums";
    targetInput.placeholder = "h/wk";
    targetInput.min = "0.25";
    targetInput.step = "0.25";
    targetInput.inputMode = "decimal";
    targetInput.setAttribute("aria-label", "Weekly target hours for " + labelText);
    const existingTargetMinutes = state.labelTargets[labelText];
    targetInput.value = existingTargetMinutes ? Core.formatTargetHours(existingTargetMinutes) : "";
    targetInput.addEventListener("change", function () {
      updateLabelTarget(labelText, targetInput.value, targetInput);
    });
    targetInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        targetInput.blur();
      }
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn icon-btn-delete";
    deleteBtn.disabled = state.labels.length <= 1;
    deleteBtn.setAttribute("aria-label", "Remove label " + labelText);
    deleteBtn.appendChild(createTrashIcon());
    deleteBtn.addEventListener("click", function () {
      openConfirmDialog({
        title: "Remove label",
        message: 'Remove "' + labelText + '"? Past sessions keep this label.',
        confirmLabel: "Remove",
        destructive: true,
        onConfirm: function () {
          deleteLabel(labelText);
        },
      });
    });

    row.appendChild(nameSpan);
    row.appendChild(targetInput);
    row.appendChild(deleteBtn);
    elements.settingsLabelsList.appendChild(row);
  }
}

function createTrashIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "icon icon-sm");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const paths = [
    ["line", { x1: "4", y1: "7", x2: "20", y2: "7" }],
    ["path", { d: "M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" }],
    ["path", { d: "M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13" }],
  ];

  for (let i = 0; i < paths.length; i += 1) {
    const el = document.createElementNS(SVG_NS, paths[i][0]);
    const attrs = paths[i][1];
    const keys = Object.keys(attrs);
    for (let j = 0; j < keys.length; j += 1) {
      el.setAttribute(keys[j], attrs[keys[j]]);
    }
    svg.appendChild(el);
  }

  return svg;
}

function updateDocumentTitle(formattedTime) {
  let nextTitle = DEFAULT_TITLE;
  if (state.activeSession !== null) {
    if (state.activeSession.status === "running") {
      nextTitle = formattedTime + " · Focus";
    } else {
      nextTitle = formattedTime + " · Paused";
    }
  }

  if (state.lastRenderedTitle !== nextTitle) {
    document.title = nextTitle;
    state.lastRenderedTitle = nextTitle;
  }
}

function triggerGoalPulseOnce() {
  if (state.goalPulseTimeoutId !== null) {
    window.clearTimeout(state.goalPulseTimeoutId);
  }
  elements.timerRingShell.classList.remove("is-goal-pulse");
  // Force reflow so the single CSS animation restarts cleanly if needed.
  void elements.timerRingShell.offsetWidth;
  elements.timerRingShell.classList.add("is-goal-pulse");
  state.goalPulseTimeoutId = window.setTimeout(function () {
    elements.timerRingShell.classList.remove("is-goal-pulse");
    state.goalPulseTimeoutId = null;
  }, 620);
}

// Lightweight live update called every 250ms while running.
function renderTimerLive() {
  const session = state.activeSession;
  const elapsedMs = getElapsedMilliseconds(session);
  const formatted = formatClockDisplay(elapsedMs);

  elements.timerDisplay.textContent = formatted.text;
  elements.timerDisplay.classList.toggle("is-long", formatted.isLong);

  const timerState = session === null ? "idle" : session.status;
  elements.timerRingShell.setAttribute("data-state", timerState);

  const todayStats = getTodaySecondsWithLive();
  const goalSeconds = state.goalMinutes * 60;
  const progress = Math.min(1, todayStats.totalSeconds / goalSeconds);
  const isGoalReached = todayStats.totalSeconds >= goalSeconds;

  if (isGoalReached && !state.wasGoalReached && session !== null) {
    triggerGoalPulseOnce();
  }
  state.wasGoalReached = isGoalReached;

  if (timerState === "running") {
    elements.timerStatus.textContent = session.label;
    elements.timerStatus.hidden = false;
  } else if (timerState === "paused") {
    elements.timerStatus.textContent = "Paused";
    elements.timerStatus.hidden = false;
  } else {
    elements.timerStatus.textContent = "";
    elements.timerStatus.hidden = true;
  }

  // Move the traveling dot once per second using a monotonic angle so it never
  // snaps backward when crossing the 12 o'clock mark (59s -> 60s).
  const totalWholeSeconds = Math.floor(elapsedMs / 1000);
  if (timerState === "idle") {
    state.lastTickSecond = null;
  } else if (state.prevTimerState === "idle" || totalWholeSeconds !== state.lastTickSecond) {
    const dotDegrees = totalWholeSeconds * 6;
    if (state.prevTimerState === "idle") {
      elements.timerTickDotOrbit.classList.add("is-resetting");
      elements.timerTickDotOrbit.style.transform = "rotate(" + dotDegrees + "deg)";
      void elements.timerTickDotOrbit.offsetWidth;
      elements.timerTickDotOrbit.classList.remove("is-resetting");
    } else {
      elements.timerTickDotOrbit.style.transform = "rotate(" + dotDegrees + "deg)";
    }
    state.lastTickSecond = totalWholeSeconds;
  }
  state.prevTimerState = timerState;

  const totalMinutes = Math.floor(todayStats.totalSeconds / 60);
  elements.timerRingMeta.textContent = totalMinutes + " / " + state.goalMinutes + " min";

  // Keep desktop right panel progress bar synced smoothly too.
  const percent = Math.min(100, Math.round(progress * 100));
  elements.panelGoalCurrent.textContent = String(totalMinutes);
  if (elements.panelGoalInput.hidden) {
    elements.panelGoalEditButton.textContent = "/ " + state.goalMinutes + " min";
  }
  elements.panelGoalFill.style.width = percent + "%";
  elements.panelGoalBar.setAttribute("aria-valuenow", String(percent));

  updateDocumentTitle(formatted.text);
}

function isHoverCapable() {
  return Boolean(window.matchMedia && window.matchMedia("(hover: hover)").matches);
}

function setButtonShortcutTooltip(button, text) {
  if (isHoverCapable()) {
    button.setAttribute("title", text);
    button.setAttribute("aria-label", text);
  } else {
    button.removeAttribute("title");
    button.removeAttribute("aria-label");
  }
}

function renderTimerControls() {
  const session = state.activeSession;

  if (session === null) {
    elements.primaryTimerButton.textContent = "Start";
    elements.primaryTimerButton.classList.remove("is-pause");
    setButtonShortcutTooltip(elements.primaryTimerButton, "Start (Space)");
    elements.finishTimerButton.hidden = true;
    elements.discardTimerButton.hidden = true;
  } else if (session.status === "running") {
    elements.primaryTimerButton.textContent = "Pause";
    elements.primaryTimerButton.classList.add("is-pause");
    setButtonShortcutTooltip(elements.primaryTimerButton, "Pause (Space)");
    setButtonShortcutTooltip(elements.finishTimerButton, "Finish session (F)");
    elements.finishTimerButton.hidden = false;
    elements.discardTimerButton.hidden = true;
  } else {
    elements.primaryTimerButton.textContent = "Resume";
    elements.primaryTimerButton.classList.remove("is-pause");
    setButtonShortcutTooltip(elements.primaryTimerButton, "Resume (Space)");
    setButtonShortcutTooltip(elements.finishTimerButton, "Finish session (F)");
    elements.finishTimerButton.hidden = false;
    elements.discardTimerButton.hidden = false;
  }
}

function renderSessionListInto(listElement, emptyElement, sessions) {
  listElement.textContent = "";

  if (sessions.length === 0) {
    emptyElement.hidden = false;
    listElement.hidden = true;
    return;
  }

  emptyElement.hidden = true;
  listElement.hidden = false;

  for (let i = 0; i < sessions.length; i += 1) {
    const session = sessions[i];
    const readableDuration = formatReadableDuration(session.durationSeconds);
    const startTime = formatSessionStartTime(session);

    const row = document.createElement("li");
    row.className = "session-row";

    const main = document.createElement("div");
    main.className = "session-main";

    const labelEl = document.createElement("span");
    labelEl.className = "session-label";
    labelEl.textContent = session.label;
    const modeLabel = Core.formatSessionModeLabel(session.mode);
    if (modeLabel) {
      const modeSpan = document.createElement("span");
      modeSpan.className = "session-mode-inline";
      modeSpan.textContent = " · " + modeLabel;
      labelEl.appendChild(modeSpan);
    }

    const timeEl = document.createElement("span");
    timeEl.className = "session-time tabular-nums";
    timeEl.textContent = startTime;

    main.appendChild(labelEl);
    main.appendChild(timeEl);

    const durationEl = document.createElement("span");
    durationEl.className = "session-duration tabular-nums";
    durationEl.textContent = readableDuration;

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn icon-btn-delete session-delete-btn";
    deleteBtn.setAttribute(
      "aria-label",
      "Delete " + session.label + " session at " + startTime + " (" + readableDuration + ")"
    );
    deleteBtn.appendChild(createTrashIcon());
    deleteBtn.addEventListener("click", function () {
      deleteSession(session.id);
    });

    row.appendChild(main);
    row.appendChild(durationEl);
    row.appendChild(deleteBtn);
    listElement.appendChild(row);
  }
}

function renderTodayAndStreak() {
  const now = new Date();
  const todayString = getLocalDateString(now);
  const todaySessions = getSessionsForDate(todayString);
  const loggedSeconds = calculateTotalSeconds(todaySessions);
  const totalFormatted = formatShortMinutes(loggedSeconds);

  const streakDays = calculateStreak(state.sessions, state.goalMinutes);
  const hasStreak = streakDays >= 1;
  const streakText = streakDays + " day streak";

  elements.sidebarStreak.hidden = !hasStreak;
  elements.sidebarFooter.hidden = !hasStreak;
  elements.sidebarStreakText.textContent = hasStreak ? streakText : "";

  elements.insightsStreak.hidden = !hasStreak;
  elements.insightsStreak.textContent = hasStreak ? streakText : "";

  elements.focusSummaryToday.textContent = totalFormatted + " today";
  elements.focusSummaryStreak.hidden = !hasStreak;
  elements.focusSummaryStreakText.textContent = hasStreak ? streakText : "";

  elements.panelTodayDate.textContent = formatFriendlyDate(now);
  elements.panelTodayTotal.textContent = totalFormatted;
  elements.insightsTodayTotal.textContent = totalFormatted;

  renderSessionListInto(elements.panelSessionsList, elements.panelTodayEmpty, todaySessions);
  renderSessionListInto(elements.insightsSessionsList, elements.insightsTodayEmpty, todaySessions);
}

// Plain SVG 7-day bar chart (no chart library). Adapts viewBox width to container
// so labels stay at crisp 11-12px on mobile, tablet, and desktop.
function renderWeeklyChart() {
  const dateStrings = getLastSevenDateStrings();
  const totalsByDate = groupSecondsByDate(state.sessions);
  const goalSeconds = state.goalMinutes * 60;

  let weekTotalSeconds = 0;
  let maxSeconds = 0;
  let bestDayLabel = "—";
  const entries = [];

  for (let i = 0; i < dateStrings.length; i += 1) {
    const dateString = dateStrings[i];
    const seconds = totalsByDate[dateString] || 0;
    const isToday = i === dateStrings.length - 1;
    const labelInfo = getChartDayLabel(dateString, isToday);

    entries.push({
      dateString: dateString,
      seconds: seconds,
      isToday: isToday,
      labelInfo: labelInfo,
    });

    weekTotalSeconds += seconds;
    if (seconds > maxSeconds) {
      maxSeconds = seconds;
      bestDayLabel = formatShortMinutes(seconds);
    }
  }

  const averageSeconds = Math.round(weekTotalSeconds / 7);
  elements.statWeekTotal.textContent = formatShortMinutes(weekTotalSeconds);
  elements.statWeekAverage.textContent = formatShortMinutes(averageSeconds);
  elements.statWeekBest.textContent = bestDayLabel;
  elements.chartGoalNote.textContent = "Goal " + state.goalMinutes + "m";
  elements.weeklyEmptyNote.hidden = maxSeconds > 0;

  const containerWidth = Math.max(280, Math.round(elements.weeklyChartContainer.clientWidth || 320));
  const chartHeight = containerWidth >= 560 ? 220 : 184;
  const padTop = 24;
  const padBottom = 42;
  const padSide = 4;
  const plotWidth = containerWidth - padSide * 2;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = plotWidth / 7;
  const barWidth = Math.min(48, Math.max(22, Math.round(slotWidth * 0.56)));
  const baselineY = padTop + plotHeight;

  // Scale bars against the highest day (or the daily goal so bars stay honest).
  const scaleMax = Math.max(maxSeconds, goalSeconds, 60);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "weekly-chart-svg");
  svg.setAttribute("viewBox", "0 0 " + containerWidth + " " + chartHeight);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Bar chart of focus time over the last 7 days");

  // Baseline rule
  const baseLine = document.createElementNS(SVG_NS, "line");
  baseLine.setAttribute("class", "chart-grid-line");
  baseLine.setAttribute("x1", String(padSide));
  baseLine.setAttribute("y1", String(baselineY));
  baseLine.setAttribute("x2", String(containerWidth - padSide));
  baseLine.setAttribute("y2", String(baselineY));
  svg.appendChild(baseLine);

  // Subtle dashed goal reference line
  const goalY = baselineY - (goalSeconds / scaleMax) * plotHeight;
  if (goalY >= padTop && goalY < baselineY - 8) {
    const goalLine = document.createElementNS(SVG_NS, "line");
    goalLine.setAttribute("class", "chart-goal-line");
    goalLine.setAttribute("x1", String(padSide));
    goalLine.setAttribute("y1", String(goalY.toFixed(1)));
    goalLine.setAttribute("x2", String(containerWidth - padSide));
    goalLine.setAttribute("y2", String(goalY.toFixed(1)));
    svg.appendChild(goalLine);
  }

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const centerX = padSide + slotWidth * i + slotWidth / 2;
    const barX = centerX - barWidth / 2;
    const rawHeight = (entry.seconds / scaleMax) * plotHeight;
    const barHeight = entry.seconds > 0 ? Math.max(4, rawHeight) : 2;
    const barY = baselineY - barHeight;

    const group = document.createElementNS(SVG_NS, "g");
    const tooltip = document.createElementNS(SVG_NS, "title");
    tooltip.textContent =
      entry.labelInfo.fullDate + ": " + formatReadableDuration(entry.seconds);
    group.appendChild(tooltip);

    const rect = document.createElementNS(SVG_NS, "rect");
    let rectClass = "chart-bar";
    if (entry.isToday) {
      rectClass += " is-today";
    }
    rectClass += entry.seconds > 0 ? " has-value" : " is-zero";
    rect.setAttribute("class", rectClass);
    rect.setAttribute("x", String(barX.toFixed(1)));
    rect.setAttribute("y", String(barY.toFixed(1)));
    rect.setAttribute("width", String(barWidth));
    rect.setAttribute("height", String(barHeight.toFixed(1)));
    rect.setAttribute("rx", entry.seconds > 0 ? "6" : "1");
    group.appendChild(rect);

    if (entry.seconds > 0) {
      const valueText = document.createElementNS(SVG_NS, "text");
      valueText.setAttribute(
        "class",
        entry.isToday ? "chart-value-label is-today" : "chart-value-label"
      );
      valueText.setAttribute("x", String(centerX.toFixed(1)));
      valueText.setAttribute("y", String(Math.max(12, barY - 8).toFixed(1)));
      valueText.setAttribute("text-anchor", "middle");
      valueText.textContent = formatShortMinutes(entry.seconds);
      group.appendChild(valueText);
    }

    const dayText = document.createElementNS(SVG_NS, "text");
    dayText.setAttribute(
      "class",
      entry.isToday ? "chart-day-text is-today" : "chart-day-text"
    );
    dayText.setAttribute("x", String(centerX.toFixed(1)));
    dayText.setAttribute("y", String(baselineY + 18));
    dayText.setAttribute("text-anchor", "middle");
    dayText.textContent = entry.labelInfo.weekday;
    group.appendChild(dayText);

    const numText = document.createElementNS(SVG_NS, "text");
    numText.setAttribute("class", "chart-day-text");
    numText.setAttribute("x", String(centerX.toFixed(1)));
    numText.setAttribute("y", String(baselineY + 34));
    numText.setAttribute("text-anchor", "middle");
    numText.textContent = entry.labelInfo.dayNumber;
    group.appendChild(numText);

    svg.appendChild(group);
  }

  elements.weeklyChartContainer.textContent = "";
  elements.weeklyChartContainer.appendChild(svg);
}

function renderAll() {
  renderExamCountdown();
  renderExamSettings();
  renderLabels();
  renderModeSelector();
  renderTimerControls();
  renderTimerLive();
  renderTodayAndStreak();
  renderWeeklyChart();
  renderSubjectBreakdown();
  renderSessionModes();
  renderThemeToggle();
  renderKeepAwakeToggle();
  renderInstallSection();
}

// ==========================================================================
// 9. Event Listeners
// ==========================================================================
function openInlineAddLabel() {
  elements.inlineAddLabelForm.hidden = false;
  elements.openAddLabelButton.setAttribute("aria-expanded", "true");
  setFeedback(elements.inlineLabelFeedback, "", "");
  elements.inlineLabelInput.focus();
}

function closeInlineAddLabel() {
  elements.inlineAddLabelForm.hidden = true;
  elements.openAddLabelButton.setAttribute("aria-expanded", "false");
  elements.inlineLabelInput.value = "";
  setFeedback(elements.inlineLabelFeedback, "", "");
}

function openInlineGoalEdit() {
  state.inlineGoalCancelling = false;
  elements.panelGoalEditButton.hidden = true;
  elements.panelGoalInput.hidden = false;
  elements.panelGoalInput.value = String(state.goalMinutes);
  elements.panelGoalFeedback.hidden = true;
  elements.panelGoalFeedback.textContent = "";
  elements.panelGoalInput.focus();
  elements.panelGoalInput.select();
}

function closeInlineGoalEdit(restoreFocus) {
  elements.panelGoalInput.hidden = true;
  elements.panelGoalEditButton.hidden = false;
  elements.panelGoalEditButton.textContent = "/ " + state.goalMinutes + " min";
  elements.panelGoalFeedback.hidden = true;
  elements.panelGoalFeedback.textContent = "";
  if (restoreFocus) {
    elements.panelGoalEditButton.focus();
  }
}

function commitInlineGoalEdit(restoreFocus) {
  const trimmed = String(elements.panelGoalInput.value).trim();
  if (!/^\d+$/.test(trimmed)) {
    elements.panelGoalFeedback.textContent = "Enter a whole number of at least 1 minute.";
    elements.panelGoalFeedback.classList.add("is-error");
    elements.panelGoalFeedback.hidden = false;
    return false;
  }

  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    elements.panelGoalFeedback.textContent = "Enter a whole number of at least 1 minute.";
    elements.panelGoalFeedback.classList.add("is-error");
    elements.panelGoalFeedback.hidden = false;
    return false;
  }

  updateDailyGoal(parsed, { silent: true });
  closeInlineGoalEdit(restoreFocus);
  return true;
}

function focusLabelSelector() {
  if (state.currentView !== "focus") {
    switchView("focus");
  }
  if (state.activeSession !== null) {
    return;
  }
  const selectedChip = elements.labelChips.querySelector(".chip.is-selected");
  const targetChip = selectedChip || elements.labelChips.querySelector(".chip");
  if (targetChip) {
    targetChip.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    targetChip.focus();
  } else {
    elements.openAddLabelButton.focus();
  }
}

function isTypingInFormField(target) {
  if (!target) {
    return false;
  }
  const tagName = target.tagName ? target.tagName.toUpperCase() : "";
  return tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT" || target.isContentEditable;
}

function setupEventListeners() {
  // Navigation (mobile tab bar + desktop sidebar share [data-nav])
  for (let i = 0; i < elements.navButtons.length; i += 1) {
    elements.navButtons[i].addEventListener("click", function () {
      switchView(this.getAttribute("data-nav"));
    });
  }

  // Primary, Finish, and Discard timer buttons
  elements.primaryTimerButton.addEventListener("click", toggleStartPauseResume);
  elements.finishTimerButton.addEventListener("click", finishSession);
  elements.discardTimerButton.addEventListener("click", function () {
    if (state.activeSession === null) {
      return;
    }
    const elapsed = formatReadableDuration(
      Math.floor(getElapsedMilliseconds(state.activeSession) / 1000)
    );
    openConfirmDialog({
      title: "Discard session",
      message: "Discard " + state.activeSession.label + " (" + elapsed + ")?",
      confirmLabel: "Discard",
      destructive: true,
      onConfirm: discardSession,
    });
  });

  // Right panel: Inline daily goal editing
  elements.panelGoalEditButton.addEventListener("click", openInlineGoalEdit);
  elements.panelGoalInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitInlineGoalEdit(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      state.inlineGoalCancelling = true;
      closeInlineGoalEdit(true);
    }
  });
  elements.panelGoalInput.addEventListener("blur", function () {
    if (elements.panelGoalInput.hidden) {
      return;
    }
    if (state.inlineGoalCancelling) {
      state.inlineGoalCancelling = false;
      return;
    }
    const saved = commitInlineGoalEdit(false);
    if (!saved) {
      closeInlineGoalEdit(false);
    }
  });

  // Toast Undo action
  elements.toastUndoButton.addEventListener("click", function () {
    const callback = state.toastOnUndo;
    hideToast();
    if (typeof callback === "function") {
      callback();
    }
  });

  // Inline custom label form (Focus view)
  elements.openAddLabelButton.addEventListener("click", function () {
    if (elements.inlineAddLabelForm.hidden) {
      openInlineAddLabel();
    } else {
      closeInlineAddLabel();
    }
  });

  elements.cancelAddLabelButton.addEventListener("click", function () {
    closeInlineAddLabel();
    elements.openAddLabelButton.focus();
  });

  elements.inlineAddLabelForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const added = addCustomLabel(elements.inlineLabelInput.value, elements.inlineLabelFeedback);
    if (added) {
      closeInlineAddLabel();
    }
  });

  elements.inlineLabelInput.addEventListener("input", function () {
    if (elements.inlineLabelFeedback.textContent.length > 0) {
      setFeedback(elements.inlineLabelFeedback, "", "");
    }
  });

  // Focus: Session mode selector (Learn / Revise / Practice)
  for (let i = 0; i < elements.modeButtons.length; i += 1) {
    elements.modeButtons[i].addEventListener("click", function () {
      toggleSessionMode(this.getAttribute("data-mode"));
    });
  }

  // Settings: Exam countdown
  elements.examNameInput.addEventListener("input", updateExamFromInputs);
  elements.examDateInput.addEventListener("change", updateExamFromInputs);
  elements.examClearButton.addEventListener("click", clearExam);

  // Settings: Manage labels form
  elements.settingsAddLabelForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const added = addCustomLabel(elements.settingsLabelInput.value, elements.settingsLabelFeedback);
    if (added) {
      elements.settingsLabelInput.value = "";
    }
    elements.settingsLabelInput.focus();
  });

  elements.settingsLabelInput.addEventListener("input", function () {
    if (elements.settingsLabelFeedback.textContent.length > 0) {
      setFeedback(elements.settingsLabelFeedback, "", "");
    }
  });

  // Settings: Daily goal stepper
  elements.goalDecrease.addEventListener("click", function () {
    const nextValue = Math.max(1, state.goalMinutes - 5);
    updateDailyGoal(nextValue, { silent: true });
  });

  elements.goalIncrease.addEventListener("click", function () {
    const nextValue = state.goalMinutes + 5;
    updateDailyGoal(nextValue, { silent: true });
  });

  elements.goalInput.addEventListener("change", function () {
    updateDailyGoal(elements.goalInput.value);
  });

  elements.goalInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      updateDailyGoal(elements.goalInput.value);
      elements.goalInput.blur();
    }
  });

  // Settings: Theme segmented toggle
  for (let i = 0; i < elements.themeButtons.length; i += 1) {
    elements.themeButtons[i].addEventListener("click", function () {
      applyThemePreference(this.getAttribute("data-theme-choice"));
    });
  }

  // Settings: Keep screen awake toggle
  elements.keepAwakeToggle.addEventListener("click", function () {
    state.keepAwake = !state.keepAwake;
    saveKeepAwake(state.keepAwake);
    renderKeepAwakeToggle();

    if (state.keepAwake) {
      requestWakeLock();
    } else {
      releaseWakeLock();
    }
  });

  // Settings: Install prompt & iOS hint
  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    state.installDismissed = false;
    renderInstallSection();
  });

  window.addEventListener("appinstalled", function () {
    state.deferredInstallPrompt = null;
    renderInstallSection();
  });

  elements.installAppButton.addEventListener("click", function () {
    if (!state.deferredInstallPrompt) {
      return;
    }
    const promptEvent = state.deferredInstallPrompt;
    state.deferredInstallPrompt = null;
    promptEvent.prompt();
    promptEvent.userChoice.finally(function () {
      renderInstallSection();
    });
  });

  elements.dismissInstallButton.addEventListener("click", function () {
    state.installDismissed = true;
    renderInstallSection();
  });

  elements.dismissIosHintButton.addEventListener("click", function () {
    state.iosHintDismissed = true;
    renderInstallSection();
  });

  // Settings: Backup export/import
  elements.exportButton.addEventListener("click", exportBackupJson);
  elements.importButton.addEventListener("click", function () {
    elements.importFileInput.click();
  });
  elements.importFileInput.addEventListener("change", handleImportFileChange);

  // Confirmation dialog
  elements.confirmCancelButton.addEventListener("click", closeConfirmDialog);
  elements.confirmOkButton.addEventListener("click", function () {
    const callback = state.dialogOnConfirm;
    closeConfirmDialog();
    if (typeof callback === "function") {
      callback();
    }
  });

  elements.confirmBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.confirmBackdrop) {
      closeConfirmDialog();
    }
  });

  // Keyboard shortcuts dialog
  elements.openShortcutsButton.addEventListener("click", openShortcutsDialog);
  elements.shortcutsCloseButton.addEventListener("click", closeShortcutsDialog);
  elements.shortcutsBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.shortcutsBackdrop) {
      closeShortcutsDialog();
    }
  });

  // Update desktop hover tooltips if pointer capabilities change.
  if (window.matchMedia) {
    const hoverQuery = window.matchMedia("(hover: hover)");
    if (typeof hoverQuery.addEventListener === "function") {
      hoverQuery.addEventListener("change", renderTimerControls);
    }
  }

  // Keyboard shortcuts: Space = start/pause/resume, F = finish session, L = focus labels, ? = shortcuts dialog
  document.addEventListener("keydown", function (event) {
    resetImmersiveTimer();

    if (event.key === "Escape") {
      if (isShortcutsDialogOpen()) {
        event.preventDefault();
        closeShortcutsDialog();
        return;
      }
      if (isDialogOpen()) {
        event.preventDefault();
        closeConfirmDialog();
        return;
      }
      if (!elements.inlineAddLabelForm.hidden) {
        event.preventDefault();
        closeInlineAddLabel();
        return;
      }
      return;
    }

    if (isDialogOpen() || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (isTypingInFormField(event.target)) {
      return;
    }

    if (event.key === "?") {
      event.preventDefault();
      openShortcutsDialog();
    } else if (event.code === "Space" && state.currentView === "focus") {
      // Allow native activation when a button other than primary timer button is focused.
      if (
        event.target &&
        event.target.tagName === "BUTTON" &&
        event.target !== elements.primaryTimerButton
      ) {
        return;
      }
      event.preventDefault();
      toggleStartPauseResume();
    } else if ((event.key === "f" || event.key === "F") && state.currentView === "focus") {
      if (state.activeSession !== null) {
        event.preventDefault();
        finishSession();
      }
    } else if (event.key === "l" || event.key === "L") {
      event.preventDefault();
      focusLabelSelector();
    }
  });

  // Restore chrome immediately on pointer movement or touch during immersive mode.
  document.addEventListener("pointermove", resetImmersiveTimer, { passive: true });
  document.addEventListener("pointerdown", resetImmersiveTimer, { passive: true });
  document.addEventListener("touchstart", resetImmersiveTimer, { passive: true });

  // Refresh immediately when tab becomes visible again (handles sleep / locked phone).
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      renderAll();
      requestWakeLock();
    }
  });

  // Keep edge fade masks synced as the user scrolls or resizes.
  elements.labelChipsScroll.addEventListener("scroll", updateLabelStripFades, { passive: true });

  // Keep SVG chart and label strip edge fades crisp across window resizes.
  window.addEventListener("resize", function () {
    updateLabelStripFades();
    if (state.currentView !== "insights") {
      return;
    }
    if (state.resizeTimerId !== null) {
      window.clearTimeout(state.resizeTimerId);
    }
    state.resizeTimerId = window.setTimeout(function () {
      renderWeeklyChart();
      state.resizeTimerId = null;
    }, 100);
  });
}

// ==========================================================================
// 10. Init
// ==========================================================================
async function init() {
  // Apply mirrored theme preference immediately so there is no flash on paint.
  state.themePreference = loadThemePreference();
  updateThemeColorMeta();

  // Request persistent storage non-blocking and silent if denied/unsupported.
  Storage.requestPersistentStorage(window.navigator);

  let hydrated = null;
  try {
    hydrated = await storageClient.init();
  } catch (error) {
    console.warn("Storage init failed:", error);
    hydrated = {
      backend: "localstorage",
      migrated: false,
      warnings: ["Browser storage is unavailable. Changes may not persist after refreshing."],
      data: {
        labels: DEFAULT_LABELS.slice(),
        goalMinutes: DEFAULT_GOAL_MINUTES,
        sessions: [],
        activeSession: null,
        theme: state.themePreference,
        keepAwake: true,
        meta: {},
      },
    };
  }

  for (let i = 0; i < hydrated.warnings.length; i += 1) {
    addStorageWarning(hydrated.warnings[i]);
  }

  state.themePreference = Core.normalizeThemePreference(hydrated.data.theme);
  if (state.themePreference === "light" || state.themePreference === "dark") {
    document.documentElement.setAttribute("data-theme", state.themePreference);
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  updateThemeColorMeta();

  state.keepAwake = hydrated.data.keepAwake;
  state.labels = hydrated.data.labels;
  state.goalMinutes = hydrated.data.goalMinutes;
  state.exam = Core.normalizeExam(hydrated.data.exam);
  state.labelTargets = Core.normalizeLabelTargets(hydrated.data.labelTargets, state.labels);
  elements.goalInput.value = String(state.goalMinutes);
  elements.examNameInput.value = state.exam ? state.exam.name : "";
  elements.examDateInput.value = state.exam ? state.exam.date : "";

  state.sessions = hydrated.data.sessions;
  state.activeSession = hydrated.data.activeSession;
  state.selectedLabel = state.activeSession !== null ? state.activeSession.label : state.labels[0];
  state.selectedMode = state.activeSession !== null ? state.activeSession.mode || null : null;

  const todayStats = getTodaySecondsWithLive();
  state.wasGoalReached = todayStats.totalSeconds >= state.goalMinutes * 60;

  setupEventListeners();
  renderStorageWarning();
  renderAll();
  updateLabelStripFades();
  scrollSelectedChipIntoView("auto");
  registerServiceWorker();

  if (state.activeSession !== null && state.activeSession.status === "running") {
    startDisplayRefresh();
    requestWakeLock();
    resetImmersiveTimer();
  }
}

init().catch(function (error) {
  console.warn("App initialization failed:", error);
});
