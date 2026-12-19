// ==========================================================================
// 1. Constants
// ==========================================================================
const STORAGE_KEYS = {
  LABELS: "dft_labels",
  ACTIVE_SESSION: "dft_active_session",
  SESSIONS: "dft_sessions",
  GOAL_MINUTES: "dft_goal_minutes",
};

const DEFAULT_LABELS = ["Coding", "Study", "Editing", "Other"];
const DEFAULT_GOAL_MINUTES = 60;

// How often (in milliseconds) we repaint the on-screen clock text.
// This interval does NOT measure elapsed time; Date.now() always does that.
const DISPLAY_REFRESH_INTERVAL_MS = 250;

// Grab references to all interactive HTML elements once when the script loads.
const elements = {
  storageWarning: document.getElementById("storage-warning"),
  labelSelect: document.getElementById("label-select"),
  addLabelForm: document.getElementById("add-label-form"),
  newLabelInput: document.getElementById("new-label-input"),
  labelFeedback: document.getElementById("label-feedback"),
  timerStatus: document.getElementById("timer-status"),
  timerDisplay: document.getElementById("timer-display"),
  activeLabelHint: document.getElementById("active-label-hint"),
  startButton: document.getElementById("start-button"),
  pauseButton: document.getElementById("pause-button"),
  resumeButton: document.getElementById("resume-button"),
  stopButton: document.getElementById("stop-button"),
  timerFeedback: document.getElementById("timer-feedback"),
  streakDisplay: document.getElementById("streak-display"),
  goalForm: document.getElementById("goal-form"),
  goalInput: document.getElementById("goal-input"),
  goalFeedback: document.getElementById("goal-feedback"),
  goalProgressText: document.getElementById("goal-progress-text"),
  goalProgressBar: document.getElementById("goal-progress-bar"),
  goalProgressFill: document.getElementById("goal-progress-fill"),
  goalStatusNote: document.getElementById("goal-status-note"),
  todayDate: document.getElementById("today-date"),
  todayTotal: document.getElementById("today-total"),
  todayEmpty: document.getElementById("today-empty"),
  todaySessionsList: document.getElementById("today-sessions-list"),
  weeklyTotal: document.getElementById("weekly-total"),
  weeklyChart: document.getElementById("weekly-chart"),
  weeklyEmptyNote: document.getElementById("weekly-empty-note"),
  exportButton: document.getElementById("export-button"),
  importButton: document.getElementById("import-button"),
  importFileInput: document.getElementById("import-file-input"),
  backupFeedback: document.getElementById("backup-feedback"),
};

// ==========================================================================
// 2. State
// ==========================================================================
const state = {
  labels: [],
  sessions: [], // array of { id, date, label, durationSeconds, createdAt }
  goalMinutes: DEFAULT_GOAL_MINUTES,
  activeSession: null, // null or { label, status, startedAt, elapsedBeforePauseMs }
  selectedLabel: "",
  displayIntervalId: null,
  storageWarnings: [],
};

// ==========================================================================
// 3. Storage Helpers
// ==========================================================================
// Record a non-blocking warning message to show at the top of the page.
function addStorageWarning(message) {
  if (state.storageWarnings.indexOf(message) === -1) {
    state.storageWarnings.push(message);
  }
}

// Safely read and parse a JSON value from localStorage.
// Distinguishes between a missing key (normal on first visit) and corrupted/blocked storage.
function readStorageState(key) {
  let rawValue = null;

  try {
    rawValue = window.localStorage.getItem(key);
  } catch (error) {
    console.warn("localStorage is unavailable while reading:", key, error);
    addStorageWarning("Browser storage is unavailable. Changes may not persist after refreshing.");
    return { status: "error", value: null };
  }

  if (rawValue === null) {
    return { status: "missing", value: null };
  }

  try {
    return { status: "ok", value: JSON.parse(rawValue) };
  } catch (error) {
    console.warn("Corrupted JSON in localStorage key:", key, error);
    return { status: "corrupted", value: null };
  }
}

// Safely write a JSON value to localStorage.
function writeStorageJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Could not write to localStorage key:", key, error);
    addStorageWarning("Could not save changes to browser storage. Changes will stay active for this visit.");
    renderStorageWarning();
    return false;
  }
}

// Safely remove a key from localStorage.
function removeStorageKey(key) {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn("Could not remove localStorage key:", key, error);
    return false;
  }
}

// Check whether a string is a real local calendar date in "YYYY-MM-DD" format.
function isValidDateString(dateString) {
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return false;
  }

  const parts = dateString.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  // Building a local noon Date verifies impossible dates like "2026-02-30" are rejected.
  const testDate = new Date(year, month - 1, day, 12, 0, 0, 0);
  return (
    testDate.getFullYear() === year &&
    testDate.getMonth() === month - 1 &&
    testDate.getDate() === day
  );
}

// Check if a label already exists in a list, ignoring uppercase/lowercase differences.
function hasLabelCaseInsensitive(labels, candidateLabel) {
  const normalizedCandidate = candidateLabel.toLowerCase();
  for (let i = 0; i < labels.length; i += 1) {
    if (labels[i].toLowerCase() === normalizedCandidate) {
      return true;
    }
  }
  return false;
}

// Load saved labels, falling back to DEFAULT_LABELS if missing or invalid.
function loadLabels() {
  const result = readStorageState(STORAGE_KEYS.LABELS);

  if (result.status === "missing" || result.status === "error") {
    return DEFAULT_LABELS.slice();
  }

  if (result.status === "corrupted" || !Array.isArray(result.value)) {
    addStorageWarning("Saved labels were corrupted and have been reset to defaults.");
    return DEFAULT_LABELS.slice();
  }

  const cleanLabels = [];
  let skippedInvalid = false;

  for (let i = 0; i < result.value.length; i += 1) {
    const item = result.value[i];
    if (typeof item !== "string") {
      skippedInvalid = true;
      continue;
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      skippedInvalid = true;
      continue;
    }

    if (!hasLabelCaseInsensitive(cleanLabels, trimmed)) {
      cleanLabels.push(trimmed);
    }
  }

  if (cleanLabels.length === 0) {
    addStorageWarning("Saved labels were empty or invalid and have been reset to defaults.");
    return DEFAULT_LABELS.slice();
  }

  if (skippedInvalid) {
    addStorageWarning("Some invalid entries in your saved labels were ignored.");
  }

  return cleanLabels;
}

function saveLabels(labels) {
  return writeStorageJson(STORAGE_KEYS.LABELS, labels);
}

// Verify that a loaded active session object has the exact shape we expect.
function isValidActiveSession(session) {
  if (session === null || typeof session !== "object" || Array.isArray(session)) {
    return false;
  }

  const hasValidLabel = typeof session.label === "string" && session.label.trim().length > 0;
  const hasValidElapsed =
    typeof session.elapsedBeforePauseMs === "number" &&
    Number.isFinite(session.elapsedBeforePauseMs) &&
    session.elapsedBeforePauseMs >= 0;

  if (!hasValidLabel || !hasValidElapsed) {
    return false;
  }

  if (session.status === "running") {
    return (
      typeof session.startedAt === "number" &&
      Number.isFinite(session.startedAt) &&
      session.startedAt >= 0
    );
  }

  if (session.status === "paused") {
    return session.startedAt === null;
  }

  return false;
}

function loadActiveSession() {
  const result = readStorageState(STORAGE_KEYS.ACTIVE_SESSION);

  if (result.status === "missing" || result.status === "error") {
    return null;
  }

  if (result.status === "corrupted") {
    addStorageWarning("An interrupted timer session was corrupted and cleared.");
    removeStorageKey(STORAGE_KEYS.ACTIVE_SESSION);
    return null;
  }

  if (result.value === null) {
    return null;
  }

  if (!isValidActiveSession(result.value)) {
    addStorageWarning("An interrupted timer session was invalid and cleared.");
    removeStorageKey(STORAGE_KEYS.ACTIVE_SESSION);
    return null;
  }

  return result.value;
}

function saveActiveSession(session) {
  if (session === null) {
    return removeStorageKey(STORAGE_KEYS.ACTIVE_SESSION);
  }
  return writeStorageJson(STORAGE_KEYS.ACTIVE_SESSION, session);
}

// Verify that a saved session object has all expected fields and valid values.
function isValidSession(session) {
  if (session === null || typeof session !== "object" || Array.isArray(session)) {
    return false;
  }

  const hasValidId = typeof session.id === "string" && session.id.trim().length > 0;
  const hasValidDate = isValidDateString(session.date);
  const hasValidLabel = typeof session.label === "string" && session.label.trim().length > 0;
  const hasValidDuration =
    typeof session.durationSeconds === "number" &&
    Number.isFinite(session.durationSeconds) &&
    session.durationSeconds > 0;
  const hasValidCreatedAt =
    typeof session.createdAt === "number" &&
    Number.isFinite(session.createdAt) &&
    session.createdAt >= 0;

  return hasValidId && hasValidDate && hasValidLabel && hasValidDuration && hasValidCreatedAt;
}

// Load saved sessions from localStorage, ignoring any corrupted entries.
function loadSessions() {
  const result = readStorageState(STORAGE_KEYS.SESSIONS);

  if (result.status === "missing" || result.status === "error") {
    return [];
  }

  if (result.status === "corrupted" || !Array.isArray(result.value)) {
    addStorageWarning("Saved session history was corrupted and could not be loaded.");
    return [];
  }

  const validSessions = [];
  let skippedInvalid = false;

  for (let i = 0; i < result.value.length; i += 1) {
    if (isValidSession(result.value[i])) {
      validSessions.push(result.value[i]);
    } else {
      skippedInvalid = true;
    }
  }

  if (skippedInvalid) {
    addStorageWarning("Some corrupted entries in your saved sessions were skipped.");
  }

  return validSessions;
}

function saveSessions(sessions) {
  return writeStorageJson(STORAGE_KEYS.SESSIONS, sessions);
}

// Load daily goal in minutes, falling back to DEFAULT_GOAL_MINUTES if missing or invalid.
function loadGoalMinutes() {
  const result = readStorageState(STORAGE_KEYS.GOAL_MINUTES);

  if (result.status === "missing" || result.status === "error") {
    return DEFAULT_GOAL_MINUTES;
  }

  if (
    result.status === "ok" &&
    typeof result.value === "number" &&
    Number.isInteger(result.value) &&
    result.value >= 1
  ) {
    return result.value;
  }

  addStorageWarning("Saved daily goal was invalid and has been reset to 60 minutes.");
  return DEFAULT_GOAL_MINUTES;
}

function saveGoalMinutes(goalMinutes) {
  return writeStorageJson(STORAGE_KEYS.GOAL_MINUTES, goalMinutes);
}

// ==========================================================================
// 4. Timer Logic
// ==========================================================================
// Calculate total elapsed milliseconds using real wall-clock timestamps.
// Even if the browser tab sleeps or the page refreshes, Date.now() stays accurate.
function getElapsedMilliseconds(session) {
  if (session === null) {
    return 0;
  }

  if (session.status === "running" && typeof session.startedAt === "number") {
    // Math.max guards against negative values if the device clock ever steps backward.
    const currentRunMs = Math.max(0, Date.now() - session.startedAt);
    return session.elapsedBeforePauseMs + currentRunMs;
  }

  return session.elapsedBeforePauseMs;
}

// Turn a single-digit number like 5 into a two-character string like "05".
function padTwoDigits(value) {
  return String(value).padStart(2, "0");
}

// Format milliseconds as HH:MM:SS.
function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return padTwoDigits(hours) + ":" + padTwoDigits(minutes) + ":" + padTwoDigits(seconds);
}

// Format whole seconds as a friendly duration like "1h 15m 20s", "4m 5s", or "12s".
function formatReadableDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return hours + "h " + minutes + "m " + seconds + "s";
  }
  if (minutes > 0) {
    return minutes + "m " + seconds + "s";
  }
  return seconds + "s";
}

// Return the user's local calendar date as "YYYY-MM-DD" (never UTC).
function getLocalDateString(date) {
  const targetDate = date || new Date();
  const year = targetDate.getFullYear();
  // getMonth() starts at 0 for January, so add 1 before padding.
  const month = padTwoDigits(targetDate.getMonth() + 1);
  const day = padTwoDigits(targetDate.getDate());

  return year + "-" + month + "-" + day;
}

// Generate the 7 local "YYYY-MM-DD" date strings from 6 days ago up to today.
function getLastSevenDateStrings() {
  const dateStrings = [];
  // Anchor at local noon so subtracting days never skips/repeats around DST transitions.
  const baseDate = new Date();
  baseDate.setHours(12, 0, 0, 0);

  for (let daysAgo = 6; daysAgo >= 0; daysAgo -= 1) {
    const dayDate = new Date(baseDate.getTime());
    dayDate.setDate(baseDate.getDate() - daysAgo);
    dateStrings.push(getLocalDateString(dayDate));
  }

  return dateStrings;
}

// Format seconds compactly for the chart labels (for example: "0m", "<1m", "45m", "1h 20m").
function formatChartMinutes(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));

  if (safeSeconds === 0) {
    return "0m";
  }

  if (safeSeconds < 60) {
    return "<1m";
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

// Build the short weekday and day number displayed beneath each chart bar.
function getChartDayLabel(dateString, isToday) {
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const parts = dateString.split("-");
  const year = Number(parts[0]);
  const monthIndex = Number(parts[1]) - 1;
  const dayNumber = Number(parts[2]);
  const localDate = new Date(year, monthIndex, dayNumber, 12, 0, 0, 0);

  return {
    weekday: isToday ? "Today" : weekdayNames[localDate.getDay()],
    dayNumber: String(dayNumber),
  };
}

// Generate a unique ID for each saved session.
// Falls back to timestamp + random digits when crypto.randomUUID is unavailable (e.g. file://).
function createSessionId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return "session-" + Date.now() + "-" + Math.floor(Math.random() * 1000000);
}

// Return all sessions matching a given local date string, sorted newest first.
function getSessionsForDate(dateString) {
  const matchingSessions = state.sessions.filter(function (session) {
    return session.date === dateString;
  });

  matchingSessions.sort(function (a, b) {
    return b.createdAt - a.createdAt;
  });

  return matchingSessions;
}

// Sum durationSeconds across a list of sessions.
function calculateTotalSeconds(sessions) {
  let total = 0;
  for (let i = 0; i < sessions.length; i += 1) {
    total += sessions[i].durationSeconds;
  }
  return total;
}

// Group total durationSeconds by local "YYYY-MM-DD" date string.
function groupSecondsByDate(sessions) {
  const totalsByDate = {};

  for (let i = 0; i < sessions.length; i += 1) {
    const session = sessions[i];
    if (totalsByDate[session.date] === undefined) {
      totalsByDate[session.date] = 0;
    }
    totalsByDate[session.date] += session.durationSeconds;
  }

  return totalsByDate;
}

// Count consecutive local calendar days where total focus time meets the daily goal.
// - If today meets the goal, start counting backward from today.
// - If today does not meet the goal yet, start counting backward from yesterday
//   so an active streak does not look broken before the user finishes today.
function calculateStreak(sessions, goalMinutes) {
  const goalSeconds = goalMinutes * 60;
  const totalsByDate = groupSecondsByDate(sessions);

  // Use local noon (12:00:00) so subtracting days never skips/repeats around DST changes.
  const cursorDate = new Date();
  cursorDate.setHours(12, 0, 0, 0);

  const todayKey = getLocalDateString(cursorDate);
  const todaySeconds = totalsByDate[todayKey] || 0;

  if (todaySeconds < goalSeconds) {
    cursorDate.setDate(cursorDate.getDate() - 1);
  }

  let streak = 0;
  while (true) {
    const dateKey = getLocalDateString(cursorDate);
    const daySeconds = totalsByDate[dateKey] || 0;

    if (daySeconds < goalSeconds) {
      break;
    }

    streak += 1;
    cursorDate.setDate(cursorDate.getDate() - 1);
  }

  return streak;
}

// Validate and save a new daily goal entered by the user.
function updateDailyGoal(rawInput) {
  const trimmed = rawInput.trim();
  const isWholeNumber = /^\d+$/.test(trimmed);

  if (!isWholeNumber) {
    showGoalFeedback("Please enter a whole number of at least 1 minute.", "error");
    return false;
  }

  const parsedMinutes = Number(trimmed);
  if (!Number.isSafeInteger(parsedMinutes) || parsedMinutes < 1) {
    showGoalFeedback("Please enter a whole number of at least 1 minute.", "error");
    return false;
  }

  state.goalMinutes = parsedMinutes;
  saveGoalMinutes(state.goalMinutes);
  elements.goalInput.value = String(state.goalMinutes);

  showGoalFeedback("Daily goal saved: " + state.goalMinutes + " min.", "success");
  renderGoalAndStreak();
  return true;
}

// Stop the background screen-refresh timer if one is active.
function stopDisplayRefresh() {
  if (state.displayIntervalId !== null) {
    window.clearInterval(state.displayIntervalId);
    state.displayIntervalId = null;
  }
}

// Start refreshing the clock display text every 250ms while a session is running.
function startDisplayRefresh() {
  stopDisplayRefresh();
  state.displayIntervalId = window.setInterval(function () {
    renderTimerDisplay();
  }, DISPLAY_REFRESH_INTERVAL_MS);
}

function startSession() {
  if (state.activeSession !== null) {
    return;
  }

  const labelToUse = elements.labelSelect.value || state.labels[0];
  state.selectedLabel = labelToUse;
  state.activeSession = {
    label: labelToUse,
    status: "running",
    startedAt: Date.now(),
    elapsedBeforePauseMs: 0,
  };

  saveActiveSession(state.activeSession);
  showTimerFeedback("", "");
  startDisplayRefresh();
  renderAll();
}

function pauseSession() {
  if (state.activeSession === null || state.activeSession.status !== "running") {
    return;
  }

  // Save the elapsed time accumulated up to this exact moment before clearing startedAt.
  const totalElapsedMs = getElapsedMilliseconds(state.activeSession);

  state.activeSession = {
    label: state.activeSession.label,
    status: "paused",
    startedAt: null,
    elapsedBeforePauseMs: totalElapsedMs,
  };

  saveActiveSession(state.activeSession);
  stopDisplayRefresh();
  renderAll();
}

function resumeSession() {
  if (state.activeSession === null || state.activeSession.status !== "paused") {
    return;
  }

  state.activeSession = {
    label: state.activeSession.label,
    status: "running",
    startedAt: Date.now(),
    elapsedBeforePauseMs: state.activeSession.elapsedBeforePauseMs,
  };

  saveActiveSession(state.activeSession);
  showTimerFeedback("", "");
  startDisplayRefresh();
  renderAll();
}

// Stop the active session, save it if it lasted at least 1 full second, and reset the timer.
function stopSession() {
  if (state.activeSession === null) {
    return;
  }

  const elapsedMs = getElapsedMilliseconds(state.activeSession);
  const durationSeconds = Math.floor(elapsedMs / 1000);
  const sessionLabel = state.activeSession.label;

  state.activeSession = null;
  saveActiveSession(null);
  stopDisplayRefresh();

  if (durationSeconds < 1) {
    showTimerFeedback("Session was under 1 second and wasn't saved.", "info");
  } else {
    const now = Date.now();
    const newSession = {
      id: createSessionId(),
      date: getLocalDateString(new Date(now)),
      label: sessionLabel,
      durationSeconds: durationSeconds,
      createdAt: now,
    };

    state.sessions.push(newSession);
    saveSessions(state.sessions);
    showTimerFeedback(
      'Saved "' + sessionLabel + '" (' + formatReadableDuration(durationSeconds) + ").",
      "success"
    );
  }

  renderAll();
}

// Delete a saved session by its ID and update the Today panel, goal progress, and streak.
function deleteSession(sessionId) {
  state.sessions = state.sessions.filter(function (session) {
    return session.id !== sessionId;
  });

  saveSessions(state.sessions);
  renderTodayPanel();
  renderGoalAndStreak();
  renderWeeklyChart();
}

// Validate and save a new custom label entered by the user.
function addCustomLabel(rawInput) {
  const trimmedLabel = rawInput.trim();

  if (trimmedLabel.length === 0) {
    showLabelFeedback("Please enter a label name.", "error");
    return false;
  }

  if (hasLabelCaseInsensitive(state.labels, trimmedLabel)) {
    showLabelFeedback("That label already exists.", "error");
    return false;
  }

  state.labels.push(trimmedLabel);
  saveLabels(state.labels);

  if (state.activeSession === null) {
    // When idle, immediately select the newly created label for convenience.
    state.selectedLabel = trimmedLabel;
    showLabelFeedback('Added and selected "' + trimmedLabel + '".', "success");
  } else {
    // Keep the locked dropdown showing the active session's label while it runs/pauses.
    showLabelFeedback(
      'Added "' + trimmedLabel + '". You can select it after stopping the current session.',
      "info"
    );
  }

  renderLabelOptions();
  return true;
}

// ==========================================================================
// 4b. Backup Export & Import Logic
// ==========================================================================
// Bundle current data into a formatted JSON file and trigger a browser download.
function exportBackupJson() {
  try {
    const backupData = {
      version: 1,
      // exportedAt is a machine timestamp (UTC ISO format) for backup metadata only.
      // All calendar dates in the app and backup filename use local getLocalDateString().
      exportedAt: new Date().toISOString(),
      goalMinutes: state.goalMinutes,
      labels: state.labels.slice(),
      sessions: state.sessions.slice(),
    };

    const jsonText = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const fileName = "daily-focus-backup-" + getLocalDateString(new Date()) + ".json";

    const downloadLink = document.createElement("a");
    downloadLink.href = objectUrl;
    downloadLink.download = fileName;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);

    // Wait briefly before revoking the temporary URL so every browser starts the download cleanly.
    window.setTimeout(function () {
      URL.revokeObjectURL(objectUrl);
    }, 1000);

    showBackupFeedback("Backup exported as " + fileName + ".", "success");
  } catch (error) {
    console.warn("Could not export backup JSON:", error);
    showBackupFeedback("Could not export your backup file. Please try again.", "error");
  }
}

// Strictly validate parsed backup data before changing any existing state or storage.
function validateBackupData(parsed) {
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { valid: false, error: "Backup file must contain a JSON object." };
  }

  if (
    typeof parsed.goalMinutes !== "number" ||
    !Number.isInteger(parsed.goalMinutes) ||
    parsed.goalMinutes < 1
  ) {
    return {
      valid: false,
      error: "Invalid backup: goalMinutes must be a whole number of at least 1.",
    };
  }

  if (!Array.isArray(parsed.labels) || parsed.labels.length === 0) {
    return {
      valid: false,
      error: "Invalid backup: labels must be a non-empty array of strings.",
    };
  }

  const cleanLabels = [];
  for (let i = 0; i < parsed.labels.length; i += 1) {
    const labelItem = parsed.labels[i];
    if (typeof labelItem !== "string" || labelItem.trim().length === 0) {
      return {
        valid: false,
        error: "Invalid backup: every label must be a non-empty string.",
      };
    }

    const trimmedLabel = labelItem.trim();
    if (!hasLabelCaseInsensitive(cleanLabels, trimmedLabel)) {
      cleanLabels.push(trimmedLabel);
    }
  }

  if (!Array.isArray(parsed.sessions)) {
    return {
      valid: false,
      error: "Invalid backup: sessions must be an array.",
    };
  }

  const cleanSessions = [];
  const seenIds = {};
  const fallbackBaseTime = Date.now();

  for (let i = 0; i < parsed.sessions.length; i += 1) {
    const session = parsed.sessions[i];
    const sessionNumber = i + 1;

    if (session === null || typeof session !== "object" || Array.isArray(session)) {
      return {
        valid: false,
        error: "Invalid backup: session #" + sessionNumber + " is not an object.",
      };
    }

    if (typeof session.id !== "string" || session.id.trim().length === 0) {
      return {
        valid: false,
        error: "Invalid backup: session #" + sessionNumber + " has an invalid id.",
      };
    }

    const cleanId = session.id.trim();
    if (seenIds[cleanId]) {
      return {
        valid: false,
        error: "Invalid backup: duplicate session id found (" + cleanId + ").",
      };
    }
    seenIds[cleanId] = true;

    if (!isValidDateString(session.date)) {
      return {
        valid: false,
        error:
          "Invalid backup: session #" +
          sessionNumber +
          " must have a valid YYYY-MM-DD date.",
      };
    }

    if (typeof session.label !== "string" || session.label.trim().length === 0) {
      return {
        valid: false,
        error: "Invalid backup: session #" + sessionNumber + " must have a non-empty label.",
      };
    }

    if (
      typeof session.durationSeconds !== "number" ||
      !Number.isFinite(session.durationSeconds) ||
      session.durationSeconds <= 0
    ) {
      return {
        valid: false,
        error:
          "Invalid backup: session #" +
          sessionNumber +
          " must have a positive number for durationSeconds.",
      };
    }

    const hasValidCreatedAt =
      typeof session.createdAt === "number" &&
      Number.isFinite(session.createdAt) &&
      session.createdAt >= 0;

    cleanSessions.push({
      id: cleanId,
      date: session.date,
      label: session.label.trim(),
      durationSeconds: session.durationSeconds,
      createdAt: hasValidCreatedAt ? session.createdAt : fallbackBaseTime + i,
    });
  }

  return {
    valid: true,
    data: {
      goalMinutes: parsed.goalMinutes,
      labels: cleanLabels,
      sessions: cleanSessions,
    },
  };
}

// Read, validate, confirm, and apply an imported JSON backup file.
function handleImportFileChange(event) {
  const files = event.target.files;
  if (!files || files.length === 0) {
    return;
  }

  const selectedFile = files[0];
  const reader = new FileReader();

  reader.onload = function () {
    // Always reset the file input so the same file can be imported again later.
    elements.importFileInput.value = "";

    let parsedData = null;
    try {
      parsedData = JSON.parse(String(reader.result));
    } catch (error) {
      showBackupFeedback(
        "Import failed: the selected file is not valid JSON. Existing data was kept.",
        "error"
      );
      return;
    }

    const validation = validateBackupData(parsedData);
    if (!validation.valid) {
      showBackupFeedback(
        "Import failed: " + validation.error + " Existing data was kept.",
        "error"
      );
      return;
    }

    const imported = validation.data;
    const confirmMessage =
      "Replace your current data with this backup?\n\n" +
      "Sessions: " +
      imported.sessions.length +
      "\n" +
      "Labels: " +
      imported.labels.length +
      "\n" +
      "Daily goal: " +
      imported.goalMinutes +
      " min\n\n" +
      "This will overwrite your existing saved data.";

    const confirmed = window.confirm(confirmMessage);
    if (!confirmed) {
      showBackupFeedback("Import canceled. Your existing data was kept.", "info");
      return;
    }

    state.labels = imported.labels;
    state.goalMinutes = imported.goalMinutes;
    state.sessions = imported.sessions;

    if (
      state.activeSession === null &&
      state.labels.indexOf(state.selectedLabel) === -1
    ) {
      state.selectedLabel = state.labels[0];
    }

    const savedLabelsOk = saveLabels(state.labels);
    const savedGoalOk = saveGoalMinutes(state.goalMinutes);
    const savedSessionsOk = saveSessions(state.sessions);

    elements.goalInput.value = String(state.goalMinutes);
    renderAll();

    if (savedLabelsOk && savedGoalOk && savedSessionsOk) {
      state.storageWarnings = [];
      renderStorageWarning();
      showBackupFeedback(
        "Backup imported: " +
          imported.sessions.length +
          " sessions, " +
          imported.labels.length +
          " labels, " +
          imported.goalMinutes +
          " min goal.",
        "success"
      );
    } else {
      showBackupFeedback(
        "Backup loaded for this visit, but browser storage could not save all data.",
        "error"
      );
    }
  };

  reader.onerror = function () {
    elements.importFileInput.value = "";
    showBackupFeedback("Could not read the selected file. Please try again.", "error");
  };

  reader.readAsText(selectedFile);
}

// ==========================================================================
// 5. Rendering
// ==========================================================================
// Shared helper to show plain-text feedback messages safely.
function setFeedbackMessage(element, message, type) {
  element.textContent = message;
  element.className = "feedback-message";

  if (element === elements.timerFeedback) {
    element.classList.add("timer-feedback");
  } else if (element === elements.backupFeedback) {
    element.classList.add("backup-feedback");
  }

  if (type === "error") {
    element.classList.add("feedback-error");
  } else if (type === "success") {
    element.classList.add("feedback-success");
  } else if (type === "info") {
    element.classList.add("feedback-info");
  }
}

// Show a plain-text validation or status message under the Add Label form.
function showLabelFeedback(message, type) {
  setFeedbackMessage(elements.labelFeedback, message, type);
}

// Show a brief plain-text message under the timer buttons.
function showTimerFeedback(message, type) {
  setFeedbackMessage(elements.timerFeedback, message, type);
}

// Show a plain-text validation or status message under the Daily Goal form.
function showGoalFeedback(message, type) {
  setFeedbackMessage(elements.goalFeedback, message, type);
}

// Show a plain-text status message inside the Backup & Data card.
function showBackupFeedback(message, type) {
  setFeedbackMessage(elements.backupFeedback, message, type);
}

// Show or hide the non-blocking storage warning banner at the top of the page.
function renderStorageWarning() {
  if (state.storageWarnings.length === 0) {
    elements.storageWarning.textContent = "";
    elements.storageWarning.hidden = true;
    return;
  }

  elements.storageWarning.textContent = state.storageWarnings.join(" ");
  elements.storageWarning.hidden = false;
}

// Rebuild the <select> options safely using DOM methods (never innerHTML).
function renderLabelOptions() {
  const select = elements.labelSelect;
  select.textContent = "";

  const labelsToDisplay = state.labels.slice();

  // If a restored active session uses a label that is not an exact match in dft_labels,
  // include it temporarily so the dropdown still reflects the active session accurately.
  if (
    state.activeSession !== null &&
    labelsToDisplay.indexOf(state.activeSession.label) === -1
  ) {
    labelsToDisplay.push(state.activeSession.label);
  }

  for (let i = 0; i < labelsToDisplay.length; i += 1) {
    const labelText = labelsToDisplay[i];
    const option = document.createElement("option");
    option.value = labelText;
    option.textContent = labelText;
    select.appendChild(option);
  }

  if (state.activeSession !== null) {
    select.value = state.activeSession.label;
  } else if (labelsToDisplay.indexOf(state.selectedLabel) !== -1) {
    select.value = state.selectedLabel;
  } else {
    state.selectedLabel = labelsToDisplay[0];
    select.value = state.selectedLabel;
  }
}

function renderTimerDisplay() {
  const elapsedMs = getElapsedMilliseconds(state.activeSession);
  elements.timerDisplay.textContent = formatDuration(elapsedMs);
}

function renderControlsAndStatus() {
  const session = state.activeSession;

  if (session === null) {
    elements.timerStatus.textContent = "Ready";
    elements.timerStatus.className = "status-badge status-idle";
    elements.activeLabelHint.textContent = "Select a label and press Start when you are ready.";

    elements.labelSelect.disabled = false;
    elements.startButton.disabled = false;
    elements.pauseButton.disabled = true;
    elements.resumeButton.disabled = true;
    elements.stopButton.disabled = true;
  } else if (session.status === "running") {
    elements.timerStatus.textContent = "Running";
    elements.timerStatus.className = "status-badge status-running";
    elements.activeLabelHint.textContent = "Focusing on: " + session.label;

    elements.labelSelect.disabled = true;
    elements.startButton.disabled = true;
    elements.pauseButton.disabled = false;
    elements.resumeButton.disabled = true;
    elements.stopButton.disabled = false;
  } else {
    elements.timerStatus.textContent = "Paused";
    elements.timerStatus.className = "status-badge status-paused";
    elements.activeLabelHint.textContent = "Paused: " + session.label;

    elements.labelSelect.disabled = true;
    elements.startButton.disabled = true;
    elements.pauseButton.disabled = true;
    elements.resumeButton.disabled = false;
    elements.stopButton.disabled = false;
  }
}

// Render today's date, total focus time, and saved sessions (newest first).
function renderTodayPanel() {
  const todayString = getLocalDateString(new Date());
  const todaySessions = getSessionsForDate(todayString);
  const totalSeconds = calculateTotalSeconds(todaySessions);

  elements.todayDate.textContent = todayString;
  elements.todayTotal.textContent = formatDuration(totalSeconds * 1000);
  elements.todaySessionsList.textContent = "";

  if (todaySessions.length === 0) {
    elements.todayEmpty.hidden = false;
    elements.todaySessionsList.hidden = true;
    return;
  }

  elements.todayEmpty.hidden = true;
  elements.todaySessionsList.hidden = false;

  for (let i = 0; i < todaySessions.length; i += 1) {
    const session = todaySessions[i];
    const readableDuration = formatReadableDuration(session.durationSeconds);

    const listItem = document.createElement("li");
    listItem.className = "session-item";

    const infoContainer = document.createElement("div");
    infoContainer.className = "session-info";

    const labelSpan = document.createElement("span");
    labelSpan.className = "session-label";
    labelSpan.textContent = session.label;

    const durationSpan = document.createElement("span");
    durationSpan.className = "session-duration";
    durationSpan.textContent = readableDuration;

    infoContainer.appendChild(labelSpan);
    infoContainer.appendChild(durationSpan);

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "btn btn-delete";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute(
      "aria-label",
      "Delete " + session.label + " session (" + readableDuration + ")"
    );
    deleteButton.addEventListener("click", function () {
      deleteSession(session.id);
    });

    listItem.appendChild(infoContainer);
    listItem.appendChild(deleteButton);
    elements.todaySessionsList.appendChild(listItem);
  }
}

// Render the daily goal progress bar, percentage text, and streak counter.
function renderGoalAndStreak() {
  const todayString = getLocalDateString(new Date());
  const todaySessions = getSessionsForDate(todayString);
  const todaySeconds = calculateTotalSeconds(todaySessions);

  const goalSeconds = state.goalMinutes * 60;
  const rawPercent = (todaySeconds / goalSeconds) * 100;
  // Cap the visual bar at 100% while still showing the real rounded percentage in text.
  const barPercent = Math.min(100, rawPercent);
  const ariaPercent = Math.min(100, Math.round(rawPercent));
  const displayPercent = Math.round(rawPercent);
  const todayMinutes = Math.floor(todaySeconds / 60);

  elements.goalProgressText.textContent =
    todayMinutes + " / " + state.goalMinutes + " min (" + displayPercent + "%)";
  elements.goalProgressFill.style.width = barPercent + "%";
  elements.goalProgressBar.setAttribute("aria-valuenow", String(ariaPercent));

  if (todaySeconds >= goalSeconds) {
    elements.goalProgressFill.classList.add("progress-fill-complete");
    elements.goalStatusNote.textContent = "Goal reached today!";
    elements.goalStatusNote.hidden = false;
  } else {
    elements.goalProgressFill.classList.remove("progress-fill-complete");
    elements.goalStatusNote.textContent = "";
    elements.goalStatusNote.hidden = true;
  }

  const streakDays = calculateStreak(state.sessions, state.goalMinutes);
  const dayWord = streakDays === 1 ? "day" : "days";
  elements.streakDisplay.textContent = "Streak: " + streakDays + " " + dayWord;

  if (streakDays > 0) {
    elements.streakDisplay.classList.add("streak-active");
  } else {
    elements.streakDisplay.classList.remove("streak-active");
  }
}

// Render the Last 7 Days vertical bar chart using plain HTML and CSS.
function renderWeeklyChart() {
  const dateStrings = getLastSevenDateStrings();
  const totalsByDate = groupSecondsByDate(state.sessions);
  const dayTotals = [];

  let maxSeconds = 0;
  let weekTotalSeconds = 0;

  for (let i = 0; i < dateStrings.length; i += 1) {
    const dateString = dateStrings[i];
    const seconds = totalsByDate[dateString] || 0;
    dayTotals.push({ dateString: dateString, seconds: seconds });

    weekTotalSeconds += seconds;
    if (seconds > maxSeconds) {
      maxSeconds = seconds;
    }
  }

  elements.weeklyTotal.textContent = formatChartMinutes(weekTotalSeconds) + " total";
  elements.weeklyChart.textContent = "";

  for (let i = 0; i < dayTotals.length; i += 1) {
    const entry = dayTotals[i];
    const isToday = i === dayTotals.length - 1;
    const labelParts = getChartDayLabel(entry.dateString, isToday);
    const shortTime = formatChartMinutes(entry.seconds);
    // Avoid dividing by 0 when all 7 days are empty.
    const heightPercent = maxSeconds > 0 ? (entry.seconds / maxSeconds) * 100 : 0;

    const column = document.createElement("div");
    column.className = "chart-column";
    if (isToday) {
      column.classList.add("chart-column-today");
    }
    column.title = entry.dateString + ": " + formatReadableDuration(entry.seconds);

    const valueLabel = document.createElement("span");
    valueLabel.className = "chart-value";
    valueLabel.textContent = shortTime;

    const track = document.createElement("div");
    track.className = "chart-bar-track";

    const fill = document.createElement("div");
    fill.className = "chart-bar-fill";
    fill.style.height = heightPercent + "%";
    if (entry.seconds > 0) {
      fill.classList.add("chart-bar-has-value");
    }
    track.appendChild(fill);

    const dayLabel = document.createElement("div");
    dayLabel.className = "chart-day-label";

    const weekdaySpan = document.createElement("span");
    weekdaySpan.className = "chart-weekday";
    weekdaySpan.textContent = labelParts.weekday;

    const dayNumberSpan = document.createElement("span");
    dayNumberSpan.className = "chart-day-number";
    dayNumberSpan.textContent = labelParts.dayNumber;

    dayLabel.appendChild(weekdaySpan);
    dayLabel.appendChild(dayNumberSpan);

    column.appendChild(valueLabel);
    column.appendChild(track);
    column.appendChild(dayLabel);
    elements.weeklyChart.appendChild(column);
  }

  elements.weeklyEmptyNote.hidden = maxSeconds > 0;
}

function renderAll() {
  renderLabelOptions();
  renderTimerDisplay();
  renderControlsAndStatus();
  renderGoalAndStreak();
  renderTodayPanel();
  renderWeeklyChart();
}

// ==========================================================================
// 6. Event Listeners
// ==========================================================================
function setupEventListeners() {
  elements.labelSelect.addEventListener("change", function () {
    state.selectedLabel = elements.labelSelect.value;
  });

  elements.addLabelForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const added = addCustomLabel(elements.newLabelInput.value);
    if (added) {
      elements.newLabelInput.value = "";
    }
    elements.newLabelInput.focus();
  });

  // Clear old error messages as soon as the user starts typing a new label.
  elements.newLabelInput.addEventListener("input", function () {
    if (elements.labelFeedback.textContent.length > 0) {
      showLabelFeedback("", "");
    }
  });

  elements.goalForm.addEventListener("submit", function (event) {
    event.preventDefault();
    updateDailyGoal(elements.goalInput.value);
  });

  elements.goalInput.addEventListener("input", function () {
    if (elements.goalFeedback.textContent.length > 0) {
      showGoalFeedback("", "");
    }
  });

  elements.startButton.addEventListener("click", startSession);
  elements.pauseButton.addEventListener("click", pauseSession);
  elements.resumeButton.addEventListener("click", resumeSession);
  elements.stopButton.addEventListener("click", stopSession);

  elements.exportButton.addEventListener("click", exportBackupJson);
  elements.importButton.addEventListener("click", function () {
    elements.importFileInput.click();
  });
  elements.importFileInput.addEventListener("change", handleImportFileChange);

  // Immediately repaint the timer, goal progress, Today panel, and 7-day chart when returning to the tab.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      if (state.activeSession !== null) {
        renderTimerDisplay();
      }
      renderGoalAndStreak();
      renderTodayPanel();
      renderWeeklyChart();
    }
  });
}

// ==========================================================================
// 7. Init
// ==========================================================================
function init() {
  state.labels = loadLabels();
  // Save defaults on first visit so dft_labels always exists in localStorage.
  saveLabels(state.labels);

  state.goalMinutes = loadGoalMinutes();
  saveGoalMinutes(state.goalMinutes);
  elements.goalInput.value = String(state.goalMinutes);

  state.sessions = loadSessions();
  state.activeSession = loadActiveSession();

  if (state.activeSession !== null) {
    state.selectedLabel = state.activeSession.label;
  } else {
    state.selectedLabel = state.labels[0];
  }

  setupEventListeners();
  renderStorageWarning();
  renderAll();

  if (state.activeSession !== null && state.activeSession.status === "running") {
    startDisplayRefresh();
  }
}

init();
