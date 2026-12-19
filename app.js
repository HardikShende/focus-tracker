// ==========================================================================
// 1. Constants
// ==========================================================================
const STORAGE_KEYS = {
  LABELS: "dft_labels",
  ACTIVE_SESSION: "dft_active_session",
};

const DEFAULT_LABELS = ["Coding", "Study", "Editing", "Other"];

// How often (in milliseconds) we repaint the on-screen clock text.
// This interval does NOT measure elapsed time; Date.now() always does that.
const DISPLAY_REFRESH_INTERVAL_MS = 250;

// Grab references to all interactive HTML elements once when the script loads.
const elements = {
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
};

// ==========================================================================
// 2. State
// ==========================================================================
const state = {
  labels: [],
  activeSession: null, // null or { label, status, startedAt, elapsedBeforePauseMs }
  selectedLabel: "",
  displayIntervalId: null,
};

// ==========================================================================
// 3. Storage Helpers
// ==========================================================================
// Safely read a JSON value from localStorage.
// try/catch prevents the app from crashing if storage is blocked or data is corrupted.
function readStorageJson(key) {
  try {
    const rawValue = window.localStorage.getItem(key);
    if (rawValue === null) {
      return null;
    }
    return JSON.parse(rawValue);
  } catch (error) {
    console.warn("Could not read from localStorage key:", key, error);
    return null;
  }
}

// Safely write a JSON value to localStorage.
function writeStorageJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn("Could not write to localStorage key:", key, error);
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
  const savedLabels = readStorageJson(STORAGE_KEYS.LABELS);

  if (!Array.isArray(savedLabels)) {
    return DEFAULT_LABELS.slice();
  }

  const cleanLabels = [];
  for (let i = 0; i < savedLabels.length; i += 1) {
    const item = savedLabels[i];
    if (typeof item !== "string") {
      continue;
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      continue;
    }

    if (!hasLabelCaseInsensitive(cleanLabels, trimmed)) {
      cleanLabels.push(trimmed);
    }
  }

  if (cleanLabels.length === 0) {
    return DEFAULT_LABELS.slice();
  }

  return cleanLabels;
}

function saveLabels(labels) {
  writeStorageJson(STORAGE_KEYS.LABELS, labels);
}

// Verify that a loaded active session object has the exact shape we expect.
function isValidActiveSession(session) {
  if (session === null || typeof session !== "object") {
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
  const savedSession = readStorageJson(STORAGE_KEYS.ACTIVE_SESSION);
  if (!isValidActiveSession(savedSession)) {
    return null;
  }
  return savedSession;
}

function saveActiveSession(session) {
  if (session === null) {
    removeStorageKey(STORAGE_KEYS.ACTIVE_SESSION);
  } else {
    writeStorageJson(STORAGE_KEYS.ACTIVE_SESSION, session);
  }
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
  startDisplayRefresh();
  renderAll();
}

// In Phase 1, Stop discards the active session and resets the timer to 00:00:00.
function stopSession() {
  if (state.activeSession === null) {
    return;
  }

  state.activeSession = null;
  saveActiveSession(null);
  stopDisplayRefresh();
  renderAll();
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
// 5. Rendering
// ==========================================================================
// Show a plain-text validation or status message under the Add Label form.
function showLabelFeedback(message, type) {
  elements.labelFeedback.textContent = message;
  elements.labelFeedback.className = "feedback-message";

  if (type === "error") {
    elements.labelFeedback.classList.add("feedback-error");
  } else if (type === "success") {
    elements.labelFeedback.classList.add("feedback-success");
  } else if (type === "info") {
    elements.labelFeedback.classList.add("feedback-info");
  }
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

function renderAll() {
  renderLabelOptions();
  renderTimerDisplay();
  renderControlsAndStatus();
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

  elements.startButton.addEventListener("click", startSession);
  elements.pauseButton.addEventListener("click", pauseSession);
  elements.resumeButton.addEventListener("click", resumeSession);
  elements.stopButton.addEventListener("click", stopSession);

  // Immediately repaint the timer when returning to a hidden/background tab.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && state.activeSession !== null) {
      renderTimerDisplay();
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

  state.activeSession = loadActiveSession();

  if (state.activeSession !== null) {
    state.selectedLabel = state.activeSession.label;
  } else {
    state.selectedLabel = state.labels[0];
  }

  setupEventListeners();
  renderAll();

  if (state.activeSession !== null && state.activeSession.status === "running") {
    startDisplayRefresh();
  }
}

init();
