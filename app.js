// ==========================================================================
// 1. Constants (pure logic delegated to core.js so tests exercise real code)
// ==========================================================================
const Core = window.DFTCore;
const Storage = window.DFTStorage;

const STORAGE_KEYS = Core.STORAGE_KEYS;
const DEFAULT_LABELS = Core.DEFAULT_LABELS;
const DEFAULT_GOAL_MINUTES = Core.DEFAULT_GOAL_MINUTES;
const DEFAULT_COUNTDOWN_MINUTES = Core.DEFAULT_COUNTDOWN_MINUTES;
const DEFAULT_TITLE = "Cadence";

const TOAST_UNDO_DURATION_MS = 6000;
const TOAST_INFO_DURATION_MS = 3000;
const IMMERSIVE_IDLE_DELAY_MS = 3000;
const NOTE_SAVE_DEBOUNCE_MS = 300;

const SVG_NS = "http://www.w3.org/2000/svg";
const RING_RADIUS = 158;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const HEATMAP_WEEKS = Core.HEATMAP_WEEKS;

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
  timerModeToggle: document.getElementById("timer-mode-toggle"),
  timerModeButtons: document.querySelectorAll("[data-timer-mode]"),
  labelStripWrapper: document.getElementById("label-strip-wrapper"),
  labelChipsScroll: document.getElementById("label-chips-scroll"),
  labelChips: document.getElementById("label-chips"),
  openAddLabelButton: document.getElementById("open-add-label-button"),
  inlineAddLabelForm: document.getElementById("inline-add-label-form"),
  inlineLabelInput: document.getElementById("inline-label-input"),
  cancelAddLabelButton: document.getElementById("cancel-add-label-button"),
  inlineLabelFeedback: document.getElementById("inline-label-feedback"),
  timerRingShell: document.getElementById("timer-ring-shell"),
  ringTicks: document.getElementById("ring-ticks"),
  ringProgressArc: document.getElementById("ring-progress-arc"),
  ringOvertimeArc: document.getElementById("ring-overtime-arc"),
  timerTickDotOrbit: document.getElementById("timer-tick-dot-orbit"),
  timerStatus: document.getElementById("timer-status"),
  timerStatusDot: document.getElementById("timer-status-dot"),
  timerStatusText: document.getElementById("timer-status-text"),
  timerDisplay: document.getElementById("timer-display"),
  timerRingMeta: document.getElementById("timer-ring-meta"),
  modeButtons: document.querySelectorAll("[data-mode]"),
  sessionNoteInput: document.getElementById("session-note-input"),
  modeSelector: document.getElementById("mode-selector"),
  sessionNoteWrap: document.querySelector(".session-note-wrap"),
  activeSessionNote: document.getElementById("active-session-note"),
  timerActions: document.getElementById("timer-actions"),
  primaryTimerButton: document.getElementById("primary-timer-button"),
  finishTimerButton: document.getElementById("finish-timer-button"),
  discardTimerButton: document.getElementById("discard-timer-button"),
  blockCompletePanel: document.getElementById("block-complete-panel"),
  stampEyebrow: document.getElementById("stamp-eyebrow"),
  stampStreak: document.getElementById("stamp-streak"),
  stampSubjectDot: document.getElementById("stamp-subject-dot"),
  stampSubjectName: document.getElementById("stamp-subject-name"),
  stampModeBadge: document.getElementById("stamp-mode-badge"),
  stampDuration: document.getElementById("stamp-duration"),
  stampGoalRatio: document.getElementById("stamp-goal-ratio"),
  stampGoalFill: document.getElementById("stamp-goal-fill"),
  stampGoalOvertimeFill: document.getElementById("stamp-goal-overtime-fill"),
  stampBreakButtons: document.querySelectorAll("[data-break-minutes]"),
  keepGoingButton: document.getElementById("keep-going-button"),
  blockCompleteUndoButton: document.getElementById("block-complete-undo-button"),
  blockCompleteDoneButton: document.getElementById("block-complete-done-button"),
  breakActions: document.getElementById("break-actions"),
  skipBreakButton: document.getElementById("skip-break-button"),
  breakCompleteCue: document.getElementById("break-complete-cue"),

  // Desktop right Today rail
  panelTodayDate: document.getElementById("panel-today-date"),
  panelTodaySplit: document.getElementById("panel-today-split"),
  panelTodayTotal: document.getElementById("panel-today-total"),
  panelGoalRatioButton: document.getElementById("panel-goal-ratio-button"),
  panelGoalBar: document.getElementById("panel-goal-bar"),
  panelGoalFill: document.getElementById("panel-goal-fill"),
  panelGoalOvertimeFill: document.getElementById("panel-goal-overtime-fill"),
  panelTodayEmpty: document.getElementById("panel-today-empty"),
  panelLogSessionFooterBtn: document.getElementById("panel-log-session-footer-btn"),
  panelShareTicketButton: document.getElementById("panel-share-ticket-button"),
  panelSessionsList: document.getElementById("panel-sessions-list"),
  viewFullLogButton: document.getElementById("view-full-log-button"),

  // Insights view
  insightsExamCountdown: document.getElementById("insights-exam-countdown"),
  insightsShareTicketButton: document.getElementById("insights-share-ticket-button"),
  insightsEmptyCard: document.getElementById("insights-empty-card"),
  insightsEmptyExam: document.getElementById("insights-empty-exam"),
  insightsEmptyStartBtn: document.getElementById("insights-empty-start-btn"),
  insightsEmptyLogBtn: document.getElementById("insights-empty-log-btn"),
  insightsKpiGrid: document.getElementById("insights-kpi-grid"),
  insightsExamPace: document.getElementById("insights-exam-pace"),
  insightsExamPaceText: document.getElementById("insights-exam-pace-text"),
  heatmapPanel: document.getElementById("heatmap-panel"),
  chartPanel: document.getElementById("chart-panel"),
  chartTooltip: document.getElementById("chart-tooltip"),
  logSessionButton: document.getElementById("log-session-button"),
  kpiExamValue: document.getElementById("kpi-exam-value"),
  kpiExamSub: document.getElementById("kpi-exam-sub"),
  statWeekTotal: document.getElementById("stat-week-total"),
  statWeekSessions: document.getElementById("stat-week-sessions"),
  statWeekAverage: document.getElementById("stat-week-average"),
  statWeekGoal: document.getElementById("stat-week-goal"),
  statStreak: document.getElementById("stat-streak"),
  statBestStreak: document.getElementById("stat-best-streak"),
  heatmapReadout: document.getElementById("heatmap-readout"),
  heatmapScroll: document.getElementById("heatmap-scroll"),
  heatmapContainer: document.getElementById("heatmap-container"),
  subjectBreakdownPanel: document.getElementById("subject-breakdown-panel"),
  subjectBreakdownList: document.getElementById("subject-breakdown-list"),
  sessionModesPanel: document.getElementById("session-modes-panel"),
  sessionModesBar: document.getElementById("session-modes-bar"),
  sessionModesLegend: document.getElementById("session-modes-legend"),
  chartGoalNote: document.getElementById("chart-goal-note"),
  weeklyChartContainer: document.getElementById("weekly-chart-container"),
  weeklyEmptyNote: document.getElementById("weekly-empty-note"),
  studyLogPanel: document.getElementById("study-log-panel"),
  studyLogCount: document.getElementById("study-log-count"),
  logFilterPills: document.getElementById("log-filter-pills"),
  studyLogEmpty: document.getElementById("study-log-empty"),
  studyLogGroups: document.getElementById("study-log-groups"),

  // Settings view
  goalHoursInput: document.getElementById("goal-hours-input"),
  goalMinutesInput: document.getElementById("goal-minutes-input"),
  goalFeedback: document.getElementById("goal-feedback"),
  themeButtons: document.querySelectorAll("[data-theme-choice]"),
  keepAwakeToggle: document.getElementById("keep-awake-toggle"),
  soundEnabledToggle: document.getElementById("sound-enabled-toggle"),
  examNameInput: document.getElementById("exam-name-input"),
  examDateInput: document.getElementById("exam-date-input"),
  examDateReadable: document.getElementById("exam-date-readable"),
  examClearButton: document.getElementById("exam-clear-button"),
  openPresetsButtonSettings: document.getElementById("open-presets-button-settings"),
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

  // Toast
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toast-message"),
  toastUndoButton: document.getElementById("toast-undo-button"),

  // Study Block duration picker
  durationBackdrop: document.getElementById("duration-backdrop"),
  durationCloseButton: document.getElementById("duration-close-button"),
  durationPresetButtons: document.querySelectorAll("#duration-backdrop [data-countdown-preset]"),
  customDurationForm: document.getElementById("custom-duration-form"),
  customBlockMinutes: document.getElementById("custom-block-minutes"),
  customDurationFeedback: document.getElementById("custom-duration-feedback"),

  // First-time onboarding
  onboardingBackdrop: document.getElementById("onboarding-backdrop"),
  onboardingSkipButton: document.getElementById("onboarding-skip-button"),
  onboardingSegments: document.querySelectorAll("[data-ob-seg]"),
  obSteps: {
    1: document.getElementById("ob-step-1"),
    2: document.getElementById("ob-step-2"),
    3: document.getElementById("ob-step-3"),
    4: document.getElementById("ob-step-4"),
  },
  obInstallPromptWrap: document.getElementById("ob-install-prompt-wrap"),
  obInstallAppButton: document.getElementById("ob-install-app-button"),
  obInstallGuideCard: document.getElementById("ob-install-guide-card"),
  obStep4Back: document.getElementById("ob-step-4-back"),
  obContinueBrowserButton: document.getElementById("ob-continue-browser-button"),
  obThemeButtons: document.querySelectorAll("[data-ob-theme]"),
  obStep1Next: document.getElementById("ob-step-1-next"),
  obExamGrid: document.getElementById("ob-exam-grid"),
  obCustomExamWrap: document.getElementById("ob-custom-exam-wrap"),
  obCustomExamInput: document.getElementById("ob-custom-exam-input"),
  obExamDateInput: document.getElementById("ob-exam-date-input"),
  obStep2Feedback: document.getElementById("ob-step-2-feedback"),
  obStep2Back: document.getElementById("ob-step-2-back"),
  obStep2Next: document.getElementById("ob-step-2-next"),
  obSubjectsList: document.getElementById("ob-subjects-list"),
  obAddSubjectForm: document.getElementById("ob-add-subject-form"),
  obSubjectInput: document.getElementById("ob-subject-input"),
  obGoalButtons: document.querySelectorAll("[data-ob-goal]"),
  obCustomGoalWrap: document.getElementById("ob-custom-goal-wrap"),
  obGoalHours: document.getElementById("ob-goal-hours"),
  obGoalMinutes: document.getElementById("ob-goal-minutes"),
  obStep3Feedback: document.getElementById("ob-step-3-feedback"),
  obStep3Back: document.getElementById("ob-step-3-back"),
  obFinishButton: document.getElementById("ob-finish-button"),

  // Exam Presets dialog
  presetsBackdrop: document.getElementById("presets-backdrop"),
  presetsGrid: document.getElementById("presets-grid"),
  presetsCloseButton: document.getElementById("presets-close-button"),
  customPresetForm: document.getElementById("custom-preset-form"),
  customExamName: document.getElementById("custom-exam-name"),
  customExamDate: document.getElementById("custom-exam-date"),
  customExamGoal: document.getElementById("custom-exam-goal"),
  customExamSubjects: document.getElementById("custom-exam-subjects"),
  customPresetFeedback: document.getElementById("custom-preset-feedback"),
  customPresetBack: document.getElementById("custom-preset-back"),

  // Shortcuts dialog
  openShortcutsButton: document.getElementById("open-shortcuts-button"),
  shortcutsBackdrop: document.getElementById("shortcuts-backdrop"),
  shortcutsCloseButton: document.getElementById("shortcuts-close-button"),

  // Manual session entry & edit dialog
  sessionDialogBackdrop: document.getElementById("session-dialog-backdrop"),
  sessionDialogTitle: document.getElementById("session-dialog-title"),
  sessionDialogCloseButton: document.getElementById("session-dialog-close-button"),
  manualSessionForm: document.getElementById("manual-session-form"),
  manualSessionSubject: document.getElementById("manual-session-subject"),
  manualSessionDate: document.getElementById("manual-session-date"),
  manualSessionMinutes: document.getElementById("manual-session-minutes"),
  manualDurationChips: document.querySelectorAll("[data-manual-duration]"),
  manualModeButtons: document.querySelectorAll("[data-manual-mode]"),
  manualSessionNote: document.getElementById("manual-session-note"),
  manualSessionFeedback: document.getElementById("manual-session-feedback"),
  manualSessionCancelButton: document.getElementById("manual-session-cancel-button"),
  manualSessionSaveButton: document.getElementById("manual-session-save-button"),

  // Daily Study Ticket preview dialog
  ticketBackdrop: document.getElementById("ticket-backdrop"),
  ticketCloseButton: document.getElementById("ticket-close-button"),
  ticketThemeButtons: document.querySelectorAll("[data-ticket-theme]"),
  ticketPreviewImg: document.getElementById("ticket-preview-img"),
  ticketFeedback: document.getElementById("ticket-feedback"),
  ticketCopyButton: document.getElementById("ticket-copy-button"),
  ticketDownloadButton: document.getElementById("ticket-download-button"),

  // Confirm dialog
  confirmBackdrop: document.getElementById("confirm-backdrop"),
  confirmTitle: document.getElementById("confirm-title"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmCancelButton: document.getElementById("confirm-cancel-button"),
  confirmOkButton: document.getElementById("confirm-ok-button"),
};

// Initialize static SVG stroke-dasharray once.
elements.ringProgressArc.style.strokeDasharray = String(RING_CIRCUMFERENCE);
elements.ringProgressArc.style.strokeDashoffset = String(RING_CIRCUMFERENCE);
elements.ringOvertimeArc.style.strokeDasharray = String(RING_CIRCUMFERENCE);
elements.ringOvertimeArc.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

// ==========================================================================
// 2. State
// ==========================================================================
const state = {
  currentView: "focus",
  labels: [],
  sessions: [],
  goalMinutes: DEFAULT_GOAL_MINUTES,
  timerMode: "stopwatch", // "stopwatch" | "countdown"
  countdownMinutes: DEFAULT_COUNTDOWN_MINUTES,
  activeSession: null,
  selectedLabel: "",
  selectedMode: null,
  sessionNoteDraft: "",
  exam: null,
  labelTargets: {},
  themePreference: "system",
  keepAwake: true,
  soundEnabled: true,
  blockComplete: null,
  breakSession: null,
  breakCompleteCueTimeoutId: null,
  lastCompletedBlockSessionId: null,
  audioContext: null,
  onboardingCompleted: false,
  onboarding: {
    step: 1,
    theme: "dark",
    examPresetId: "upsc", // preset id | "custom" | null
    customExamName: "",
    examDate: "",
    subjects: [],
    selectedSubjects: [],
    subjectsCustomized: false,
    goalChoice: "480", // "120" | "240" | "360" | "480" | "custom"
    customGoalHours: 7,
    customGoalMinutes: 0,
  },
  logFilterSubject: "all",
  selectedChartDate: "",
  editingSessionId: null,
  editingLabelName: null,
  manualSessionMode: null,
  ticketTheme: "dark",
  ticketData: null,
  ticketBlob: null,
  ticketObjectUrl: "",
  heatmapDefaultReadout: "",
  heatmapPinnedReadout: "",
  wakeLockSentinel: null,
  rafId: null,
  completionTimeoutId: null,
  midnightTimeoutId: null,
  lastKnownDateKey: "",
  todayLoggedCacheDate: "",
  todayLoggedCacheSeconds: null,
  pendingScrollActiveChip: false,
  hasRequestedPersistentStorage: false,
  storageWarnings: [],
  wasGoalReached: false,
  goalPulseTimeoutId: null,
  isFinishingCountdown: false,
  lastRenderedTitle: "",
  lastRenderedClockText: "",
  lastRenderedMetaText: "",
  lastRenderedStatusText: "",
  lastRenderedStatusInk: "",
  lastRenderedRingState: "",
  lastRenderedIsBreak: null,
  lastRenderedIsOvertime: null,
  lastRenderedProgressOffset: "",
  lastRenderedOvertimeOffset: "",
  lastRenderedDotTransform: "",
  lastRenderedGoalFillWidth: "",
  lastRenderedGoalOvertimeWidth: "",
  lastRenderedGoalAriaValue: "",
  noteSaveTimeoutId: null,
  toastTimeoutId: null,
  toastOnUndo: null,
  immersiveTimeoutId: null,
  deferredInstallPrompt: null,
  installDismissed: false,
  iosHintDismissed: false,
  dialogOnConfirm: null,
  dialogLastFocus: null,
  resizeTimerId: null,
};

// ==========================================================================
// 3. Storage Helpers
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
  addStorageWarning("Could not save changes to browser storage.");
  renderStorageWarning();
}

function persistPromise(promise) {
  promise.catch(handlePersistError);
  return promise;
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

function saveTimerModeSetting(timerMode) {
  return persistPromise(storageClient.saveSetting("timerMode", timerMode));
}

function saveCountdownMinutesSetting(minutes) {
  return persistPromise(storageClient.saveSetting("countdownMinutes", minutes));
}

function saveKeepAwake(enabled) {
  return persistPromise(storageClient.saveSetting("keepAwake", Boolean(enabled)));
}

function saveSoundEnabled(enabled) {
  const flag = Boolean(enabled);
  return persistPromise(storageClient.saveSetting("soundEnabled", flag));
}

// ==========================================================================
// 3b. Signature "Cadence" Completion Chime (100% offline Web Audio API)
// ==========================================================================
function getAudioContextClass() {
  return window.AudioContext || window.webkitAudioContext || null;
}

function unlockAudioContext() {
  const AudioCtx = getAudioContextClass();
  if (!AudioCtx) {
    return null;
  }
  try {
    if (!state.audioContext || state.audioContext.state === "closed") {
      state.audioContext = new AudioCtx();
    }
    if (state.audioContext.state === "suspended" && typeof state.audioContext.resume === "function") {
      state.audioContext.resume().catch(function () {});
    }
    return state.audioContext;
  } catch (error) {
    return null;
  }
}

function playBellTone(ctx, frequencyHz, startOffsetSec, decaySec, peakGain) {
  const startTime = ctx.currentTime + startOffsetSec;
  const endTime = startTime + decaySec;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, startTime);
  masterGain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.012);
  masterGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
  masterGain.connect(ctx.destination);

  // Fundamental soft sine
  const sineOsc = ctx.createOscillator();
  sineOsc.type = "sine";
  sineOsc.frequency.setValueAtTime(frequencyHz, startTime);
  const sineGain = ctx.createGain();
  sineGain.gain.setValueAtTime(0.82, startTime);
  sineOsc.connect(sineGain);
  sineGain.connect(masterGain);

  // Gentle triangle harmonic for a warm wooden-bell / marimba body
  const triOsc = ctx.createOscillator();
  triOsc.type = "triangle";
  triOsc.frequency.setValueAtTime(frequencyHz * 2, startTime);
  const triGain = ctx.createGain();
  triGain.gain.setValueAtTime(0.18, startTime);
  triOsc.connect(triGain);
  triGain.connect(masterGain);

  sineOsc.start(startTime);
  triOsc.start(startTime);
  sineOsc.stop(endTime + 0.05);
  triOsc.stop(endTime + 0.05);
}

function playBlockCompleteChime() {
  const ctx = unlockAudioContext();
  if (ctx) {
    try {
      // Warm 2-note fifth chord: D5 (587.33Hz) followed 140ms later by A5 (880Hz)
      playBellTone(ctx, 587.33, 0, 0.95, 0.14);
      playBellTone(ctx, 880.0, 0.14, 1.05, 0.12);
    } catch (error) {
      // Fail silently if audio scheduling is blocked.
    }
  }
  try {
    if (window.navigator && typeof window.navigator.vibrate === "function") {
      window.navigator.vibrate([60, 80, 60]);
    }
  } catch (error) {
    // Ignore vibration errors.
  }
}

function playBreakCompleteChime() {
  const ctx = unlockAudioContext();
  if (ctx) {
    try {
      // Gentler single rising bell note: G5 (783.99Hz), ~0.7s decay
      playBellTone(ctx, 783.99, 0, 0.7, 0.12);
    } catch (error) {
      // Fail silently if audio scheduling is blocked.
    }
  }
}

// Ultra-subtle synthesized mechanical switch click for Start/Pause (respects soundEnabled).
function playMechanicalClick(kind) {
  if (!state.soundEnabled) {
    return;
  }
  const ctx = unlockAudioContext();
  if (!ctx) {
    return;
  }
  try {
    const isStart = kind === "start";
    const now = ctx.currentTime;
    const duration = 0.018;

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isStart ? 1150 : 780, now);
    osc.frequency.exponentialRampToValueAtTime(isStart ? 420 : 280, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(isStart ? 1800 : 1200, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(isStart ? 0.055 : 0.045, now + 0.0018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.008);
  } catch (error) {
    // Fail silently if Web Audio is unavailable or restricted.
  }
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

function saveOnboardingCompleted(completed) {
  return persistPromise(storageClient.saveSetting("onboardingCompleted", Boolean(completed)));
}

function saveBreakSession(breakSession) {
  return persistPromise(storageClient.saveSetting("breakSession", breakSession));
}

function maybeRequestPersistentStorage() {
  if (state.hasRequestedPersistentStorage) {
    return;
  }
  state.hasRequestedPersistentStorage = true;
  Storage.requestPersistentStorage(window.navigator);
}

// ==========================================================================
// 4. Theme, PWA & Wake Lock
// ==========================================================================
function loadThemePreference() {
  return Core.normalizeThemePreference(storageClient.getSavedTheme());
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

  for (let i = 0; i < metaTags.length; i += 1) {
    if (state.themePreference === "light") {
      metaTags[i].setAttribute("content", "#F4F1EA");
    } else if (state.themePreference === "dark") {
      metaTags[i].setAttribute("content", "#111214");
    } else {
      const media = metaTags[i].getAttribute("media") || "";
      metaTags[i].setAttribute("content", media.indexOf("light") !== -1 ? "#F4F1EA" : "#111214");
    }
  }
}

function isAppInstalled() {
  if (
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true
  ) {
    return true;
  }
  return storageClient.getAppInstalled();
}

function markAppInstalled() {
  storageClient.setAppInstalled(true);
  state.deferredInstallPrompt = null;
  renderInstallSection();
}

function isStandaloneMode() {
  return isAppInstalled();
}

// Capture PWA install lifecycle events as early as possible so prompts fired
// before IndexedDB finishes initializing are never missed.
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  if (isAppInstalled()) {
    return;
  }
  state.deferredInstallPrompt = event;
  state.installDismissed = false;
  renderInstallSection();
  if (
    elements.onboardingBackdrop &&
    !elements.onboardingBackdrop.hidden &&
    state.onboarding.step === 4
  ) {
    renderOnboardingInstallStep();
  }
});

window.addEventListener("appinstalled", function () {
  markAppInstalled();
  if (
    elements.onboardingBackdrop &&
    !elements.onboardingBackdrop.hidden &&
    state.onboarding.step === 4
  ) {
    renderOnboardingInstallStep();
  }
});

if (window.matchMedia) {
  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  if (typeof standaloneQuery.addEventListener === "function") {
    standaloneQuery.addEventListener("change", function (event) {
      if (event.matches) {
        markAppInstalled();
      }
      renderInstallSection();
    });
  }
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
  if (window.location.protocol !== "https:" && window.location.protocol !== "http:") {
    return;
  }

  const doRegister = function () {
    window.navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(function (registration) {
        if (registration && typeof registration.update === "function") {
          registration.update().catch(function () {});
        }
      })
      .catch(function (error) {
        console.warn("Service worker registration failed:", error);
      });
  };

  if (document.readyState === "complete") {
    doRegister();
  } else {
    window.addEventListener("load", doRegister);
  }
}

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
    // Unsupported or denied: fail silently.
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
// 5. Timer Logic & Helpers (smooth 60fps requestAnimationFrame loop)
// ==========================================================================
function getActiveTimerMode() {
  if (state.activeSession !== null && state.activeSession.timerMode === "countdown") {
    return "countdown";
  }
  if (state.activeSession !== null) {
    return "stopwatch";
  }
  return Core.normalizeTimerMode(state.timerMode);
}

function getLocalDateString(date) {
  return Core.getLocalDateString(date);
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

function getLastSevenDateStrings() {
  const dateStrings = [];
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

function formatFriendlyDate(date) {
  return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

function formatTargetDateReadable(dateString) {
  return Core.formatReadableDate(dateString);
}

function formatSessionStartTime(session) {
  const startMs =
    typeof session.startedAtOriginal === "number" &&
    Number.isFinite(session.startedAtOriginal) &&
    session.startedAtOriginal >= 0
      ? session.startedAtOriginal
      : Math.max(0, session.createdAt - session.durationSeconds * 1000);
  return new Date(startMs).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatSessionCount(count) {
  return count === 1 ? "1 session" : count + " sessions";
}

function invalidateTodayLoggedCache() {
  state.todayLoggedCacheSeconds = null;
  state.todayLoggedCacheDate = "";
}

function getTodayLoggedSeconds(todayString) {
  if (state.todayLoggedCacheSeconds !== null && state.todayLoggedCacheDate === todayString) {
    return state.todayLoggedCacheSeconds;
  }
  let sum = 0;
  for (let i = 0; i < state.sessions.length; i += 1) {
    if (state.sessions[i].date === todayString) {
      sum += state.sessions[i].durationSeconds;
    }
  }
  state.todayLoggedCacheDate = todayString;
  state.todayLoggedCacheSeconds = sum;
  return sum;
}

function getTodaySecondsWithLive(nowMs) {
  const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
  const todayString = getLocalDateString(new Date(referenceNow));
  const loggedSeconds = getTodayLoggedSeconds(todayString);
  let liveMs = 0;

  if (state.activeSession !== null) {
    const rawElapsed = Core.getElapsedMilliseconds(state.activeSession, referenceNow);
    if (
      state.activeSession.timerMode === "countdown" &&
      typeof state.activeSession.targetDurationMs === "number"
    ) {
      liveMs = Math.min(rawElapsed, state.activeSession.targetDurationMs);
    } else {
      liveMs = rawElapsed;
    }
  }

  return {
    loggedMs: loggedSeconds * 1000,
    liveMs: liveMs,
    totalSeconds: loggedSeconds + liveMs / 1000,
  };
}

function stopAnimationLoop() {
  if (state.rafId !== null) {
    window.cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

function startAnimationLoop() {
  stopAnimationLoop();

  const tick = function () {
    state.rafId = null;
    const isRunningStudy = state.activeSession !== null && state.activeSession.status === "running";
    const isRunningBreak = state.breakSession !== null;
    if (!isRunningStudy && !isRunningBreak) {
      return;
    }
    renderTimerLive(Date.now());
    const stillStudy = state.activeSession !== null && state.activeSession.status === "running";
    const stillBreak = state.breakSession !== null;
    if (stillStudy || stillBreak) {
      state.rafId = window.requestAnimationFrame(tick);
    }
  };

  state.rafId = window.requestAnimationFrame(tick);
}

function clearCompletionTimeout() {
  if (state.completionTimeoutId !== null) {
    window.clearTimeout(state.completionTimeoutId);
    state.completionTimeoutId = null;
  }
}

// Schedule a wall-clock fallback timer while the tab is hidden so Study Block
// and Break completions (plus chimes) fire on time without requestAnimationFrame.
function scheduleCompletionTimeout(nowMs) {
  clearCompletionTimeout();
  if (!document.hidden) {
    return;
  }
  const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();

  if (state.breakSession !== null) {
    const br = Core.getBreakCountdownState(state.breakSession, referenceNow);
    if (br.isComplete) {
      finishBreak(true);
      return;
    }
    state.completionTimeoutId = window.setTimeout(function () {
      state.completionTimeoutId = null;
      if (state.breakSession === null) {
        return;
      }
      const check = Core.getBreakCountdownState(state.breakSession, Date.now());
      if (check.isComplete) {
        finishBreak(true);
      } else {
        scheduleCompletionTimeout(Date.now());
      }
    }, br.remainingMs + 25);
    return;
  }

  if (
    state.activeSession !== null &&
    state.activeSession.status === "running" &&
    state.activeSession.timerMode === "countdown" &&
    !state.isFinishingCountdown
  ) {
    const fallbackMs = state.countdownMinutes * 60 * 1000;
    const cd = Core.getCountdownState(state.activeSession, referenceNow, fallbackMs);
    if (cd.isComplete) {
      state.isFinishingCountdown = true;
      finishSession({ completedBlock: true });
      return;
    }
    state.completionTimeoutId = window.setTimeout(function () {
      state.completionTimeoutId = null;
      if (
        state.activeSession === null ||
        state.activeSession.status !== "running" ||
        state.activeSession.timerMode !== "countdown" ||
        state.isFinishingCountdown
      ) {
        return;
      }
      const check = Core.getCountdownState(state.activeSession, Date.now(), fallbackMs);
      if (check.isComplete) {
        state.isFinishingCountdown = true;
        finishSession({ completedBlock: true });
      } else {
        scheduleCompletionTimeout(Date.now());
      }
    }, cd.remainingMs + 25);
  }
}

function handleMidnightRollover() {
  state.midnightTimeoutId = null;
  const todayKey = getLocalDateString(new Date());
  if (todayKey !== state.lastKnownDateKey) {
    state.lastKnownDateKey = todayKey;
    invalidateTodayLoggedCache();
    renderAll();
  }
  scheduleMidnightRefresh();
}

function scheduleMidnightRefresh() {
  if (state.midnightTimeoutId !== null) {
    window.clearTimeout(state.midnightTimeoutId);
    state.midnightTimeoutId = null;
  }
  const delayMs = Core.getMsUntilNextLocalMidnight(new Date()) + 1000;
  state.midnightTimeoutId = window.setTimeout(handleMidnightRollover, delayMs);
}

function hideBreakCompleteCue() {
  if (state.breakCompleteCueTimeoutId !== null) {
    window.clearTimeout(state.breakCompleteCueTimeoutId);
    state.breakCompleteCueTimeoutId = null;
  }
  if (elements.breakCompleteCue) {
    elements.breakCompleteCue.hidden = true;
  }
}

function showBreakCompleteCue() {
  hideBreakCompleteCue();
  if (elements.breakCompleteCue) {
    elements.breakCompleteCue.hidden = false;
  }
  state.breakCompleteCueTimeoutId = window.setTimeout(function () {
    state.breakCompleteCueTimeoutId = null;
    if (elements.breakCompleteCue) {
      elements.breakCompleteCue.hidden = true;
    }
  }, 4500);
}

function setTimerMode(nextMode) {
  if (state.activeSession !== null || state.breakSession !== null) {
    return;
  }
  state.blockComplete = null;
  hideBreakCompleteCue();
  const normalized = Core.normalizeTimerMode(nextMode);
  state.timerMode = normalized;
  saveTimerModeSetting(normalized);
  renderTimerModeControls();
  renderTimerControls();
  renderTimerLive(Date.now());
}

function setCountdownPreset(minutes) {
  const normalized = Core.normalizeCountdownMinutes(Number(minutes));
  state.countdownMinutes = normalized;
  saveCountdownMinutesSetting(normalized);
  renderTimerModeControls();
  renderTimerLive(Date.now());
  closeDurationDialog();
}

function persistActiveNoteNow() {
  if (state.noteSaveTimeoutId !== null) {
    window.clearTimeout(state.noteSaveTimeoutId);
    state.noteSaveTimeoutId = null;
  }
  if (state.activeSession === null) {
    return;
  }
  const nextNote = state.sessionNoteDraft;
  const updated = Object.assign({}, state.activeSession);
  if (nextNote.length > 0) {
    updated.note = nextNote;
  } else {
    delete updated.note;
  }
  state.activeSession = updated;
  saveActiveSession(state.activeSession);
}

function handleSessionNoteInput() {
  state.sessionNoteDraft = elements.sessionNoteInput.value;
  if (state.activeSession === null) {
    return;
  }
  if (state.noteSaveTimeoutId !== null) {
    window.clearTimeout(state.noteSaveTimeoutId);
  }
  state.noteSaveTimeoutId = window.setTimeout(persistActiveNoteNow, NOTE_SAVE_DEBOUNCE_MS);
}

function startSession() {
  if (state.activeSession !== null || state.breakSession !== null) {
    return;
  }

  unlockAudioContext();
  state.blockComplete = null;
  hideBreakCompleteCue();
  closeDurationDialog();
  closeInlineAddLabel();
  const labelToUse = state.selectedLabel || state.labels[0];
  state.selectedLabel = labelToUse;

  const opts = {
    note: elements.sessionNoteInput.value,
  };
  if (state.timerMode === "countdown") {
    opts.timerMode = "countdown";
    opts.targetDurationMs = state.countdownMinutes * 60 * 1000;
  }

  state.sessionNoteDraft = opts.note;
  state.activeSession = Core.createRunningSession(labelToUse, Date.now(), state.selectedMode, opts);
  state.isFinishingCountdown = false;

  saveActiveSession(state.activeSession);
  saveBreakSession(null);
  playMechanicalClick("start");
  if (document.hidden) {
    scheduleCompletionTimeout(Date.now());
  } else {
    startAnimationLoop();
  }
  requestWakeLock();
  resetImmersiveTimer();
  renderAll();
}

function startBreak(minutes) {
  const breakMins = Math.max(1, Math.round(Number(minutes) || 5));
  const nowMs = Date.now();
  const targetDurationMs = breakMins * 60 * 1000;

  unlockAudioContext();
  state.blockComplete = null;
  hideBreakCompleteCue();
  closeDurationDialog();
  closeInlineAddLabel();

  state.breakSession = {
    durationMinutes: breakMins,
    targetDurationMs: targetDurationMs,
    breakEndsAt: nowMs + targetDurationMs,
  };

  saveBreakSession(state.breakSession);
  stopAnimationLoop();
  clearCompletionTimeout();
  releaseWakeLock();
  exitImmersiveMode();
  if (document.hidden) {
    scheduleCompletionTimeout(nowMs);
  } else {
    startAnimationLoop();
  }
  renderAll();
}

function finishBreak(completedNaturally) {
  if (state.breakSession === null) {
    return;
  }
  state.breakSession = null;
  state.timerMode = "countdown";
  saveBreakSession(null);
  stopAnimationLoop();
  clearCompletionTimeout();
  renderAll();

  if (completedNaturally) {
    if (state.soundEnabled) {
      playBreakCompleteChime();
    }
    showBreakCompleteCue();
  }
}

function keepGoingFromBlockComplete() {
  if (!state.blockComplete) {
    return;
  }
  const previous = state.blockComplete;
  state.blockComplete = null;
  hideBreakCompleteCue();
  unlockAudioContext();

  state.timerMode = "countdown";
  state.selectedLabel = previous.label || state.labels[0];
  state.selectedMode = previous.mode || null;
  state.sessionNoteDraft = previous.note || "";
  elements.sessionNoteInput.value = state.sessionNoteDraft;

  state.activeSession = Core.createRunningSession(
    state.selectedLabel,
    Date.now(),
    state.selectedMode,
    {
      timerMode: "countdown",
      targetDurationMs: 15 * 60 * 1000,
      note: state.sessionNoteDraft,
    }
  );
  state.isFinishingCountdown = false;

  saveActiveSession(state.activeSession);
  playMechanicalClick("start");
  if (document.hidden) {
    scheduleCompletionTimeout(Date.now());
  } else {
    startAnimationLoop();
  }
  requestWakeLock();
  resetImmersiveTimer();
  renderAll();
}

function dismissBlockComplete() {
  state.blockComplete = null;
  hideBreakCompleteCue();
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
  renderTimerLive(Date.now());
}

function pauseSession() {
  if (state.activeSession === null || state.activeSession.status !== "running") {
    return;
  }

  persistActiveNoteNow();
  state.activeSession = Core.pauseRunningSession(state.activeSession, Date.now());
  saveActiveSession(state.activeSession);
  playMechanicalClick("pause");
  stopAnimationLoop();
  clearCompletionTimeout();
  releaseWakeLock();
  exitImmersiveMode();
  renderAll();
}

function resumeSession() {
  if (state.activeSession === null || state.activeSession.status !== "paused") {
    return;
  }

  // Save any note edits made while paused before hiding the input field.
  persistActiveNoteNow();
  state.activeSession = Core.resumePausedSession(state.activeSession, Date.now());
  state.isFinishingCountdown = false;
  saveActiveSession(state.activeSession);
  playMechanicalClick("start");
  if (document.hidden) {
    scheduleCompletionTimeout(Date.now());
  } else {
    startAnimationLoop();
  }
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

function finishSession(options) {
  if (state.activeSession === null) {
    return;
  }
  const opts = options || {};
  const isCompletedBlock = Boolean(opts.completedBlock);
  const currentNote = elements.sessionNoteInput.value;

  if (state.noteSaveTimeoutId !== null) {
    window.clearTimeout(state.noteSaveTimeoutId);
    state.noteSaveTimeoutId = null;
  }

  const outcome = Core.computeFinishOutcome(state.activeSession, Date.now(), {
    crypto: window.crypto,
    note: currentNote,
  });
  const previousActiveSession = outcome.previousActiveSession;
  const durationSeconds = outcome.durationSeconds;
  const sessionLabel = previousActiveSession.label;
  const blockMinutes =
    previousActiveSession.timerMode === "countdown" &&
    typeof previousActiveSession.targetDurationMs === "number"
      ? Math.max(1, Math.round(previousActiveSession.targetDurationMs / 60000))
      : state.countdownMinutes;

  state.activeSession = null;
  state.sessionNoteDraft = "";
  elements.sessionNoteInput.value = "";
  state.isFinishingCountdown = false;

  saveActiveSession(null);
  stopAnimationLoop();
  clearCompletionTimeout();
  releaseWakeLock();
  exitImmersiveMode();

  if (!outcome.shouldSave) {
    renderAll();
    showToast("Too short to save", { durationMs: TOAST_INFO_DURATION_MS });
    return;
  }

  const savedSession = outcome.savedSession;
  if (isCompletedBlock) {
    // Guard against duplicate saves on re-render or dismiss.
    const alreadySaved =
      state.lastCompletedBlockSessionId === savedSession.id ||
      state.sessions.some(function (s) { return s.id === savedSession.id; });
    if (!alreadySaved) {
      state.lastCompletedBlockSessionId = savedSession.id;
      state.sessions.push(savedSession);
      invalidateTodayLoggedCache();
      persistSessionPut(savedSession);
    }

    state.selectedLabel = sessionLabel;
    state.selectedMode = previousActiveSession.mode || null;
    state.blockComplete = {
      kind: "block",
      sessionId: savedSession.id,
      label: sessionLabel,
      mode: previousActiveSession.mode || null,
      note: savedSession.note || "",
      durationSeconds: durationSeconds,
      blockMinutes: blockMinutes,
      breakMinutes: Core.getRecommendedBreakMinutes(blockMinutes),
      previousActiveSession: previousActiveSession,
    };
    state.timerMode = "countdown";
    hideBreakCompleteCue();
    renderAll();
    maybeRequestPersistentStorage();
    if (state.soundEnabled) {
      playBlockCompleteChime();
    }
    return;
  }

  state.sessions.push(savedSession);
  invalidateTodayLoggedCache();
  persistSessionPut(savedSession);

  const elapsedMinutes = Math.max(1, Math.round(durationSeconds / 60));
  state.selectedLabel = sessionLabel;
  state.selectedMode = previousActiveSession.mode || null;
  state.blockComplete = {
    kind: "stopwatch",
    sessionId: savedSession.id,
    label: sessionLabel,
    mode: previousActiveSession.mode || null,
    note: savedSession.note || "",
    durationSeconds: durationSeconds,
    blockMinutes: elapsedMinutes,
    breakMinutes: Core.getRecommendedBreakMinutes(elapsedMinutes),
    previousActiveSession: previousActiveSession,
  };
  hideBreakCompleteCue();
  renderAll();
  maybeRequestPersistentStorage();
}

function undoBlockComplete() {
  if (!state.blockComplete) {
    return;
  }
  const stamp = state.blockComplete;
  state.blockComplete = null;
  if (state.lastCompletedBlockSessionId === stamp.sessionId) {
    state.lastCompletedBlockSessionId = null;
  }

  state.sessions = state.sessions.filter(function (session) {
    return session.id !== stamp.sessionId;
  });
  invalidateTodayLoggedCache();
  persistSessionDelete(stamp.sessionId);

  if (stamp.kind === "stopwatch" && stamp.previousActiveSession) {
    state.activeSession = stamp.previousActiveSession;
    state.selectedLabel = stamp.previousActiveSession.label;
    state.selectedMode = stamp.previousActiveSession.mode || null;
    state.sessionNoteDraft = stamp.previousActiveSession.note || "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
    if (stamp.previousActiveSession.timerMode === "countdown") {
      state.timerMode = "countdown";
    }
    saveActiveSession(state.activeSession);

    if (state.activeSession.status === "running") {
      if (document.hidden) {
        scheduleCompletionTimeout(Date.now());
      } else {
        startAnimationLoop();
      }
      requestWakeLock();
      resetImmersiveTimer();
    } else {
      stopAnimationLoop();
      clearCompletionTimeout();
      releaseWakeLock();
      exitImmersiveMode();
    }
  } else {
    // Naturally completed Study Block: restore idle with subject, mode, and note ready
    // rather than restoring an expired running countdown that would immediately re-complete.
    state.selectedLabel = stamp.label || state.labels[0];
    state.selectedMode = stamp.mode || null;
    state.sessionNoteDraft = stamp.note || "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
  }

  renderAll();
  showToast("Undid " + stamp.label + " · " + Core.fmtSessionDur(stamp.durationSeconds), {
    durationMs: TOAST_INFO_DURATION_MS,
  });
}

function discardSession() {
  if (state.activeSession === null) {
    return;
  }
  if (state.noteSaveTimeoutId !== null) {
    window.clearTimeout(state.noteSaveTimeoutId);
    state.noteSaveTimeoutId = null;
  }

  state.activeSession = null;
  state.sessionNoteDraft = "";
  elements.sessionNoteInput.value = "";
  state.isFinishingCountdown = false;

  saveActiveSession(null);
  stopAnimationLoop();
  clearCompletionTimeout();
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
  invalidateTodayLoggedCache();
  persistSessionDelete(sessionId);
  renderAll();

  showToast("Deleted " + deletedSession.label + " · " + Core.fmtSessionDur(deletedSession.durationSeconds), {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      const alreadyExists = state.sessions.some(function (session) {
        return session.id === deletedSession.id;
      });
      if (!alreadyExists) {
        state.sessions.push(deletedSession);
        invalidateTodayLoggedCache();
        persistSessionPut(deletedSession);
        renderAll();
      }
    },
  });
}

function syncGoalPickerInputs() {
  const hm = Core.minutesToHoursMinutes(state.goalMinutes);
  if (document.activeElement !== elements.goalHoursInput) {
    elements.goalHoursInput.value = Core.padTwoDigits(hm.hours);
  }
  if (document.activeElement !== elements.goalMinutesInput) {
    elements.goalMinutesInput.value = Core.padTwoDigits(hm.minutes);
  }
}

function commitGoalFromPicker() {
  const result = Core.hoursMinutesToMinutes(
    elements.goalHoursInput.value,
    elements.goalMinutesInput.value
  );

  if (!result.valid) {
    setFeedback(elements.goalFeedback, result.error, "error");
    const hm = Core.minutesToHoursMinutes(state.goalMinutes);
    elements.goalHoursInput.value = Core.padTwoDigits(hm.hours);
    elements.goalMinutesInput.value = Core.padTwoDigits(hm.minutes);
    return false;
  }

  state.goalMinutes = result.totalMinutes;
  saveGoalMinutes(state.goalMinutes);
  const hm = Core.minutesToHoursMinutes(state.goalMinutes);
  elements.goalHoursInput.value = Core.padTwoDigits(hm.hours);
  elements.goalMinutesInput.value = Core.padTwoDigits(hm.minutes);
  setFeedback(elements.goalFeedback, "", "");
  renderAll();
  return true;
}

function addCustomLabel(rawInput, feedbackElement) {
  const trimmed = rawInput.trim();
  if (trimmed.length === 0) {
    setFeedback(feedbackElement, "Enter a subject name.", "error");
    return false;
  }
  if (Core.hasLabelCaseInsensitive(state.labels, trimmed)) {
    setFeedback(feedbackElement, "That subject already exists.", "error");
    return false;
  }

  state.labels.push(trimmed);
  saveLabels(state.labels);

  if (state.activeSession === null) {
    state.selectedLabel = trimmed;
    setFeedback(feedbackElement, "", "");
  } else {
    setFeedback(feedbackElement, "Added " + trimmed + ".", "success");
  }

  renderLabels();
  if (state.currentView === "insights") {
    renderStudyLog();
  }
  if (state.activeSession === null && state.currentView === "focus") {
    window.requestAnimationFrame(function () {
      scrollActiveSubjectPillIntoView();
    });
  }
  return true;
}

function renameLabel(oldLabel, rawNewName) {
  const validation = Core.validateLabelRename(state.labels, oldLabel, rawNewName);
  if (!validation.valid) {
    setFeedback(elements.settingsLabelFeedback, validation.error, "error");
    return false;
  }

  state.editingLabelName = null;
  setFeedback(elements.settingsLabelFeedback, "", "");

  if (validation.unchanged) {
    renderLabels();
    return true;
  }

  const nextName = validation.name;
  const idx = state.labels.indexOf(oldLabel);
  if (idx === -1) {
    renderLabels();
    return false;
  }

  state.labels[idx] = nextName;
  state.labelTargets = Core.syncLabelTargetsOnRename(state.labelTargets, oldLabel, nextName);
  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);

  if (state.selectedLabel === oldLabel) {
    state.selectedLabel = nextName;
  }

  renderLabels();
  renderTimerLive(Date.now());
  if (state.currentView === "insights") {
    renderSubjectBreakdown();
    renderStudyLog();
  }
  return true;
}

function deleteLabel(labelToDelete) {
  if (state.labels.length <= 1) {
    setFeedback(elements.settingsLabelFeedback, "Keep at least one subject.", "error");
    return;
  }

  state.labels = state.labels.filter(function (label) {
    return label !== labelToDelete;
  });
  if (state.editingLabelName === labelToDelete) {
    state.editingLabelName = null;
  }
  state.labelTargets = Core.syncLabelTargetsOnDelete(state.labelTargets, labelToDelete);
  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);

  if (state.activeSession === null && state.selectedLabel === labelToDelete) {
    state.selectedLabel = state.labels[0];
  }

  setFeedback(elements.settingsLabelFeedback, "", "");
  renderLabels();
  if (state.currentView === "insights") {
    renderSubjectBreakdown();
    renderStudyLog();
  }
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
  if (state.currentView === "insights") {
    renderSubjectBreakdown();
  }
  return true;
}

function updateExamFromInputs() {
  const rawName = elements.examNameInput.value.trim();
  const rawDate = elements.examDateInput.value.trim();
  const hasAnyValue = rawName.length > 0 || rawDate.length > 0;
  elements.examClearButton.hidden = !(hasAnyValue || state.exam !== null);
  renderExamReadableDate();

  // Never wipe a saved exam while one field is momentarily cleared during editing.
  if (rawName.length === 0 || rawDate.length === 0) {
    setFeedback(elements.examFeedback, "", "");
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
  renderKpiCards();
}

function handleExamInputsBlur() {
  const rawName = elements.examNameInput.value.trim();
  const rawDate = elements.examDateInput.value.trim();

  if (rawName.length === 0 && rawDate.length === 0) {
    clearExam();
    return;
  }

  if (rawName.length > 0 && rawDate.length > 0) {
    updateExamFromInputs();
  }
}

function clearExam() {
  elements.examNameInput.value = "";
  elements.examDateInput.value = "";
  elements.examClearButton.hidden = true;
  state.exam = null;
  saveExam(null);
  setFeedback(elements.examFeedback, "", "");
  renderExamReadableDate();
  renderExamCountdown();
  renderKpiCards();
}

function commitExamPreset(plan) {
  state.exam = plan.exam;
  state.goalMinutes = plan.goalMinutes;
  state.labels = plan.labels.slice();
  state.labelTargets = Object.assign({}, plan.labelTargets);

  saveExam(state.exam);
  saveGoalMinutes(state.goalMinutes);
  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);

  if (state.activeSession === null) {
    state.selectedLabel = state.labels[0];
  }

  elements.examNameInput.value = state.exam.name;
  elements.examDateInput.value = state.exam.date;
  elements.examClearButton.hidden = false;
  syncGoalPickerInputs();
  renderAll();

  if (state.currentView === "focus") {
    window.requestAnimationFrame(function () {
      scrollActiveSubjectPillIntoView();
    });
  } else {
    state.pendingScrollActiveChip = true;
  }

  showToast("Applied " + state.exam.name, { durationMs: TOAST_INFO_DURATION_MS });
}

function applyExamPreset(presetConfig) {
  const plan = Core.planExamPresetSwitch(
    {
      labels: state.labels,
      labelTargets: state.labelTargets,
      goalMinutes: state.goalMinutes,
      sessions: state.sessions,
    },
    presetConfig
  );
  if (!plan) {
    return;
  }

  closePresetsDialog();

  if (plan.unmatchedSessionSubjects.length > 0) {
    const shown = plan.unmatchedSessionSubjects.slice(0, 3);
    const remaining = plan.unmatchedSessionSubjects.length - shown.length;
    const subjectSummary =
      remaining > 0 ? shown.join(", ") + " +" + remaining + " more" : shown.join(", ");
    openConfirmDialog({
      title: "Switch exam preset?",
      message:
        "Switching to " +
        plan.exam.name +
        " replaces your active subject list and weekly targets. Past sessions under " +
        subjectSummary +
        " stay safe in your Study Log.",
      confirmLabel: "Switch preset",
      destructive: false,
      onConfirm: function () {
        commitExamPreset(plan);
      },
    });
    return;
  }

  commitExamPreset(plan);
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
    const fileName = "cadence-backup-" + getLocalDateString(new Date()) + ".json";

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
    setFeedback(elements.backupFeedback, "Could not export backup.", "error");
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
      setFeedback(elements.backupFeedback, "Invalid JSON file.", "error");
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
      preview.addedCount + " new sessions · " +
      preview.skippedDuplicateCount + " duplicates skipped · " +
      preview.labels.length + " subjects · " +
      Core.fmtHours(preview.goalMinutes * 60) + " goal";

    openConfirmDialog({
      title: "Import backup",
      message: summary,
      confirmLabel: "Merge",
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
        invalidateTodayLoggedCache();
        state.exam = merged.exam;
        state.labelTargets = merged.labelTargets;
        state.onboardingCompleted = true;

        if (state.activeSession === null && state.labels.indexOf(state.selectedLabel) === -1) {
          state.selectedLabel = state.labels[0];
        }

        syncGoalPickerInputs();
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
              const msg =
                merged.addedCount === 0 && merged.skippedDuplicateCount > 0
                  ? "No new sessions (" + merged.skippedDuplicateCount + " already saved)."
                  : "Imported " + formatSessionCount(merged.addedCount) + ".";
              setFeedback(elements.backupFeedback, msg, "success");
            } else {
              setFeedback(elements.backupFeedback, "Could not save all imported data.", "error");
            }
          })
          .catch(function (error) {
            console.warn("Could not save imported backup:", error);
            setFeedback(elements.backupFeedback, "Could not save all imported data.", "error");
          });
      },
    });
  };

  reader.onerror = function () {
    elements.importFileInput.value = "";
    setFeedback(elements.backupFeedback, "Could not read file.", "error");
  };

  reader.readAsText(file);
}

// ==========================================================================
// 7. Toast, Dialogs & Immersive Mode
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
  state.toastTimeoutId = window.setTimeout(hideToast, durationMs);
}

function exitImmersiveMode() {
  if (state.immersiveTimeoutId !== null) {
    window.clearTimeout(state.immersiveTimeoutId);
    state.immersiveTimeoutId = null;
  }
  document.body.classList.remove("is-immersive");
}

function resetImmersiveTimer() {
  document.body.classList.remove("is-immersive");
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

function isAnyDialogOpen() {
  return (
    !elements.confirmBackdrop.hidden ||
    !elements.shortcutsBackdrop.hidden ||
    !elements.presetsBackdrop.hidden ||
    !elements.durationBackdrop.hidden ||
    !elements.sessionDialogBackdrop.hidden ||
    !elements.ticketBackdrop.hidden ||
    !elements.onboardingBackdrop.hidden
  );
}

function openDurationDialog() {
  if (state.activeSession !== null || getActiveTimerMode() !== "countdown") {
    return;
  }
  state.dialogLastFocus = document.activeElement;
  elements.customBlockMinutes.value = String(state.countdownMinutes);
  setFeedback(elements.customDurationFeedback, "", "");
  renderTimerModeControls();
  elements.durationBackdrop.hidden = false;
  elements.timerDisplay.setAttribute("aria-expanded", "true");
  elements.customBlockMinutes.focus();
  elements.customBlockMinutes.select();
}

function closeDurationDialog() {
  if (elements.durationBackdrop.hidden) {
    return;
  }
  elements.durationBackdrop.hidden = true;
  elements.timerDisplay.setAttribute("aria-expanded", "false");
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

// ==========================================================================
// 7b. First-Time Onboarding Flow
// ==========================================================================
function getSelectedOnboardingPreset() {
  const id = state.onboarding.examPresetId;
  if (!id || id === "custom") {
    return null;
  }
  for (let i = 0; i < Core.EXAM_PRESETS.length; i += 1) {
    if (Core.EXAM_PRESETS[i].id === id) {
      return Core.EXAM_PRESETS[i];
    }
  }
  return null;
}

function syncOnboardingSubjectsFromPreset() {
  const preset = getSelectedOnboardingPreset();
  if (preset) {
    state.onboarding.subjects = preset.subjects.slice();
    state.onboarding.selectedSubjects = preset.subjects.slice();
    if ([120, 240, 360, 480].indexOf(preset.goalMinutes) !== -1) {
      state.onboarding.goalChoice = String(preset.goalMinutes);
    } else {
      const hm = Core.minutesToHoursMinutes(preset.goalMinutes);
      state.onboarding.goalChoice = "custom";
      state.onboarding.customGoalHours = hm.hours;
      state.onboarding.customGoalMinutes = hm.minutes;
    }
  } else {
    state.onboarding.subjects = ["General"];
    state.onboarding.selectedSubjects = ["General"];
    state.onboarding.goalChoice = "240";
    state.onboarding.customGoalHours = 4;
    state.onboarding.customGoalMinutes = 0;
  }
  state.onboarding.subjectsCustomized = false;
}

function renderOnboardingThemeTiles() {
  for (let i = 0; i < elements.obThemeButtons.length; i += 1) {
    const btn = elements.obThemeButtons[i];
    const choice = btn.getAttribute("data-ob-theme");
    btn.setAttribute("aria-pressed", choice === state.onboarding.theme ? "true" : "false");
  }
}

function renderOnboardingExamGrid() {
  elements.obExamGrid.textContent = "";

  for (let i = 0; i < Core.EXAM_PRESETS.length; i += 1) {
    const preset = Core.EXAM_PRESETS[i];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "ob-exam-card";
    card.setAttribute("data-ob-exam", preset.id);
    card.setAttribute("aria-pressed", state.onboarding.examPresetId === preset.id ? "true" : "false");

    const title = document.createElement("span");
    title.className = "ob-exam-short";
    title.textContent = preset.shortName;

    const sub = document.createElement("span");
    sub.className = "ob-exam-sub";
    sub.textContent = preset.name;

    card.appendChild(title);
    card.appendChild(sub);
    card.addEventListener("click", function () {
      state.onboarding.examPresetId = preset.id;
      syncOnboardingSubjectsFromPreset();
      setFeedback(elements.obStep2Feedback, "", "");
      renderOnboardingExamGrid();
    });
    elements.obExamGrid.appendChild(card);
  }

  const customCard = document.createElement("button");
  customCard.type = "button";
  customCard.className = "ob-exam-card";
  customCard.setAttribute("data-ob-exam", "custom");
  customCard.setAttribute("aria-pressed", state.onboarding.examPresetId === "custom" ? "true" : "false");

  const cTitle = document.createElement("span");
  cTitle.className = "ob-exam-short";
  cTitle.textContent = "Custom";

  const cSub = document.createElement("span");
  cSub.className = "ob-exam-sub";
  cSub.textContent = "Own exam";

  customCard.appendChild(cTitle);
  customCard.appendChild(cSub);
  customCard.addEventListener("click", function () {
    state.onboarding.examPresetId = "custom";
    syncOnboardingSubjectsFromPreset();
    setFeedback(elements.obStep2Feedback, "", "");
    renderOnboardingExamGrid();
    elements.obCustomExamInput.focus();
  });
  elements.obExamGrid.appendChild(customCard);

  elements.obCustomExamWrap.hidden = state.onboarding.examPresetId !== "custom";
}

function renderOnboardingSubjects() {
  elements.obSubjectsList.textContent = "";
  for (let i = 0; i < state.onboarding.subjects.length; i += 1) {
    const subjectName = state.onboarding.subjects[i];
    const isSelected = state.onboarding.selectedSubjects.indexOf(subjectName) !== -1;

    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "ob-subject-pill";
    pill.textContent = subjectName;
    pill.setAttribute("aria-pressed", isSelected ? "true" : "false");
    pill.addEventListener("click", function () {
      const idx = state.onboarding.selectedSubjects.indexOf(subjectName);
      if (idx !== -1) {
        if (state.onboarding.selectedSubjects.length <= 1) {
          setFeedback(elements.obStep3Feedback, "Keep at least one subject selected.", "error");
          return;
        }
        state.onboarding.selectedSubjects.splice(idx, 1);
      } else {
        state.onboarding.selectedSubjects.push(subjectName);
      }
      state.onboarding.subjectsCustomized = true;
      setFeedback(elements.obStep3Feedback, "", "");
      renderOnboardingSubjects();
    });
    elements.obSubjectsList.appendChild(pill);
  }
}

function renderOnboardingGoalControls() {
  for (let i = 0; i < elements.obGoalButtons.length; i += 1) {
    const btn = elements.obGoalButtons[i];
    const val = btn.getAttribute("data-ob-goal");
    btn.setAttribute("aria-pressed", val === state.onboarding.goalChoice ? "true" : "false");
  }
  const isCustom = state.onboarding.goalChoice === "custom";
  elements.obCustomGoalWrap.hidden = !isCustom;
  if (isCustom) {
    elements.obGoalHours.value = Core.padTwoDigits(state.onboarding.customGoalHours);
    elements.obGoalMinutes.value = Core.padTwoDigits(state.onboarding.customGoalMinutes);
  }
}

function createInstallStepIcon(iconName) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ob-step-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const specs = {
    share: [
      ["path", { d: "M12 3v12" }],
      ["polyline", { points: "7 8 12 3 17 8" }],
      ["path", { d: "M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" }],
    ],
    "plus-square": [
      ["rect", { x: "3", y: "3", width: "18", height: "18", rx: "3" }],
      ["line", { x1: "12", y1: "8", x2: "12", y2: "16" }],
      ["line", { x1: "8", y1: "12", x2: "16", y2: "12" }],
    ],
    "dots-vertical": [
      ["circle", { cx: "12", cy: "5", r: "1.5", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "12", cy: "12", r: "1.5", fill: "currentColor", stroke: "none" }],
      ["circle", { cx: "12", cy: "19", r: "1.5", fill: "currentColor", stroke: "none" }],
    ],
    download: [
      ["path", { d: "M12 3v12" }],
      ["polyline", { points: "7 10 12 15 17 10" }],
      ["path", { d: "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" }],
    ],
    "install-bar": [
      ["rect", { x: "3", y: "4", width: "18", height: "13", rx: "2" }],
      ["path", { d: "M12 7v6" }],
      ["polyline", { points: "9.5 10.5 12 13 14.5 10.5" }],
      ["line", { x1: "8", y1: "20", x2: "16", y2: "20" }],
    ],
    menu: [
      ["line", { x1: "4", y1: "7", x2: "20", y2: "7" }],
      ["line", { x1: "4", y1: "12", x2: "20", y2: "12" }],
      ["line", { x1: "4", y1: "17", x2: "20", y2: "17" }],
    ],
  };

  const primitives = specs[iconName] || specs.menu;
  for (let i = 0; i < primitives.length; i += 1) {
    const el = document.createElementNS(SVG_NS, primitives[i][0]);
    const attrs = primitives[i][1];
    const keys = Object.keys(attrs);
    for (let j = 0; j < keys.length; j += 1) {
      el.setAttribute(keys[j], attrs[keys[j]]);
    }
    svg.appendChild(el);
  }
  return svg;
}

function getInstallGuideSteps(platform) {
  if (platform === "ios") {
    return [
      {
        icon: "share",
        segments: [
          ["strong", "Tap Share"],
          ["text", " at the bottom of Safari"],
        ],
      },
      {
        icon: "plus-square",
        segments: [["strong", 'Tap "Add to Home Screen"']],
      },
    ];
  }
  if (platform === "android") {
    return [
      {
        icon: "dots-vertical",
        segments: [
          ["strong", "Tap the menu"],
          ["text", " in the top-right corner"],
        ],
      },
      {
        icon: "download",
        segments: [
          ["strong", 'Tap "Install app"'],
          ["text", " or "],
          ["strong", '"Add to Home screen"'],
        ],
      },
    ];
  }
  return [
    {
      icon: "install-bar",
      segments: [
        ["strong", "Click the Install icon"],
        ["text", " in your address bar"],
      ],
    },
    {
      icon: "menu",
      segments: [
        ["strong", "Or open the browser menu"],
        ["text", " and click "],
        ["strong", '"Install Cadence"'],
      ],
    },
  ];
}

function renderOnboardingInstallStep() {
  const hasPrompt = !isAppInstalled() && state.deferredInstallPrompt !== null;
  elements.obInstallPromptWrap.hidden = !hasPrompt;

  if (hasPrompt) {
    elements.obInstallGuideCard.hidden = true;
    elements.obInstallGuideCard.textContent = "";
    elements.obInstallGuideCard.removeAttribute("data-platform");
    return;
  }

  const platform = Core.detectInstallPlatform(
    window.navigator.userAgent,
    window.navigator.maxTouchPoints
  );
  const steps = getInstallGuideSteps(platform);
  elements.obInstallGuideCard.textContent = "";
  elements.obInstallGuideCard.setAttribute("data-platform", platform);

  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    const row = document.createElement("div");
    row.className = "ob-install-guide-step";
    row.setAttribute("role", "listitem");

    const num = document.createElement("span");
    num.className = "ob-step-num tabular-nums";
    num.textContent = String(i + 1);

    const icon = createInstallStepIcon(step.icon);

    const copy = document.createElement("span");
    copy.className = "ob-step-copy";
    for (let j = 0; j < step.segments.length; j += 1) {
      const part = step.segments[j];
      if (part[0] === "strong") {
        const strong = document.createElement("strong");
        strong.textContent = part[1];
        copy.appendChild(strong);
      } else {
        copy.appendChild(document.createTextNode(part[1]));
      }
    }

    row.appendChild(num);
    row.appendChild(icon);
    row.appendChild(copy);
    elements.obInstallGuideCard.appendChild(row);
  }

  elements.obInstallGuideCard.hidden = false;
}

function setOnboardingStep(stepNumber) {
  const stepCount = Core.getOnboardingStepCount(isAppInstalled());
  const clampedStep = Math.min(stepCount, Math.max(1, stepNumber));
  state.onboarding.step = clampedStep;

  for (let i = 1; i <= 4; i += 1) {
    elements.obSteps[i].hidden = i !== clampedStep;
  }
  for (let i = 0; i < elements.onboardingSegments.length; i += 1) {
    const segNum = Number(elements.onboardingSegments[i].getAttribute("data-ob-seg"));
    elements.onboardingSegments[i].hidden = segNum > stepCount;
    elements.onboardingSegments[i].classList.toggle("is-active", segNum <= clampedStep);
  }

  elements.obFinishButton.textContent = stepCount === 3 ? "Start Focusing" : "Continue";

  if (clampedStep === 1) {
    renderOnboardingThemeTiles();
  } else if (clampedStep === 2) {
    renderOnboardingExamGrid();
    elements.obCustomExamInput.value = state.onboarding.customExamName;
    elements.obExamDateInput.value = state.onboarding.examDate;
  } else if (clampedStep === 3) {
    renderOnboardingSubjects();
    renderOnboardingGoalControls();
  } else if (clampedStep === 4) {
    renderOnboardingInstallStep();
  }
  elements.onboardingBackdrop.scrollTop = 0;
}

function openOnboarding() {
  state.onboarding.step = 1;
  state.onboarding.theme = state.themePreference === "light" || state.themePreference === "system"
    ? state.themePreference
    : "dark";
  state.onboarding.examPresetId = null;
  state.onboarding.customExamName = "";
  state.onboarding.examDate = "";
  state.onboarding.subjects = ["General"];
  state.onboarding.selectedSubjects = ["General"];
  state.onboarding.subjectsCustomized = false;
  state.onboarding.goalChoice = "240";
  state.onboarding.customGoalHours = 4;
  state.onboarding.customGoalMinutes = 0;

  document.body.classList.add("is-onboarding");
  elements.onboardingBackdrop.hidden = false;
  setOnboardingStep(1);
}

function closeOnboarding() {
  elements.onboardingBackdrop.hidden = true;
  document.body.classList.remove("is-onboarding");
}

function skipOnboarding() {
  state.onboardingCompleted = true;
  saveOnboardingCompleted(true);
  applyThemePreference(state.onboarding.theme || "dark");
  if (state.labels.length === 0) {
    state.labels = ["General"];
    saveLabels(state.labels);
  }
  state.selectedLabel = state.labels[0];
  closeOnboarding();
  renderAll();
  maybeRequestPersistentStorage();
}

function saveOnboardingPreferences() {
  const chosenSubjects = state.onboarding.selectedSubjects.slice();
  if (chosenSubjects.length === 0) {
    setFeedback(elements.obStep3Feedback, "Select at least one subject.", "error");
    return false;
  }

  let nextGoalMinutes = 240;
  if (state.onboarding.goalChoice === "custom") {
    const parsedGoal = Core.hoursMinutesToMinutes(
      elements.obGoalHours.value,
      elements.obGoalMinutes.value
    );
    if (!parsedGoal.valid) {
      setFeedback(elements.obStep3Feedback, parsedGoal.error, "error");
      return false;
    }
    nextGoalMinutes = parsedGoal.totalMinutes;
  } else {
    nextGoalMinutes = Number(state.onboarding.goalChoice) || 240;
  }

  const preset = getSelectedOnboardingPreset();
  const examName = preset
    ? preset.name
    : state.onboarding.examPresetId === "custom"
      ? state.onboarding.customExamName.trim()
      : "";
  const examDate = state.onboarding.examDate.trim();
  const nextExam =
    examName.length > 0 && Core.isValidDateString(examDate)
      ? { name: examName, date: examDate }
      : null;

  applyThemePreference(state.onboarding.theme || "dark");
  state.labels = chosenSubjects;
  state.selectedLabel = chosenSubjects[0];
  state.goalMinutes = nextGoalMinutes;
  state.exam = nextExam;
  state.labelTargets = preset
    ? Core.normalizeLabelTargets(preset.labelTargets, chosenSubjects)
    : {};

  saveLabels(state.labels);
  saveGoalMinutes(state.goalMinutes);
  saveExam(state.exam);
  saveLabelTargets(state.labelTargets);

  elements.examNameInput.value = state.exam ? state.exam.name : "";
  elements.examDateInput.value = state.exam ? state.exam.date : "";
  syncGoalPickerInputs();
  renderAll();
  return true;
}

function completeOnboardingToFocus() {
  state.onboardingCompleted = true;
  saveOnboardingCompleted(true);
  closeOnboarding();
  state.pendingScrollActiveChip = true;
  switchView("focus");
  renderAll();
  maybeRequestPersistentStorage();
}

function finishOnboarding() {
  if (!saveOnboardingPreferences()) {
    return;
  }
  if (isAppInstalled()) {
    completeOnboardingToFocus();
  } else {
    setOnboardingStep(4);
  }
}

function renderPresetsGrid() {
  elements.presetsGrid.textContent = "";

  for (let i = 0; i < Core.EXAM_PRESETS.length; i += 1) {
    const preset = Core.EXAM_PRESETS[i];
    const card = document.createElement("button");
    card.type = "button";
    card.className = "preset-card";

    const title = document.createElement("span");
    title.className = "preset-card-title";
    title.textContent = preset.shortName;

    const meta = document.createElement("span");
    meta.className = "preset-card-meta tabular-nums";
    meta.textContent = preset.name + " · " + Core.fmtHours(preset.goalMinutes * 60);

    const subjects = document.createElement("span");
    subjects.className = "preset-card-subjects";
    subjects.textContent = preset.subjects.join(", ");

    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(subjects);

    card.addEventListener("click", function () {
      applyExamPreset({
        name: preset.name,
        date: Core.getPresetExamDate(preset.daysAhead),
        goalMinutes: preset.goalMinutes,
        subjects: preset.subjects,
        labelTargets: preset.labelTargets,
      });
    });

    elements.presetsGrid.appendChild(card);
  }

  // Custom preset card
  const customCard = document.createElement("button");
  customCard.type = "button";
  customCard.className = "preset-card";

  const customTitle = document.createElement("span");
  customTitle.className = "preset-card-title";
  customTitle.textContent = "Custom";

  const customMeta = document.createElement("span");
  customMeta.className = "preset-card-meta";
  customMeta.textContent = "Own exam, date & subjects";

  customCard.appendChild(customTitle);
  customCard.appendChild(customMeta);

  customCard.addEventListener("click", function () {
    elements.presetsGrid.hidden = true;
    elements.customPresetForm.hidden = false;
    elements.customExamName.value = state.exam ? state.exam.name : "";
    elements.customExamDate.value = state.exam ? state.exam.date : Core.getPresetExamDate(90);
    const currentHours = Math.round((state.goalMinutes / 60) * 10) / 10;
    elements.customExamGoal.value = String(currentHours);
    elements.customExamSubjects.value = state.labels.join(", ");
    setFeedback(elements.customPresetFeedback, "", "");
    elements.customExamName.focus();
  });

  elements.presetsGrid.appendChild(customCard);
}

function openPresetsDialog() {
  state.dialogLastFocus = document.activeElement;
  renderPresetsGrid();
  elements.presetsGrid.hidden = false;
  elements.customPresetForm.hidden = true;
  elements.presetsBackdrop.hidden = false;
  elements.presetsCloseButton.focus();
}

function closePresetsDialog() {
  if (elements.presetsBackdrop.hidden) {
    return;
  }
  elements.presetsBackdrop.hidden = true;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function openShortcutsDialog() {
  if (!elements.shortcutsBackdrop.hidden) {
    return;
  }
  state.dialogLastFocus = document.activeElement;
  elements.shortcutsBackdrop.hidden = false;
  elements.shortcutsCloseButton.focus();
}

function closeShortcutsDialog() {
  if (elements.shortcutsBackdrop.hidden) {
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
// 7c. Manual Session Entry & Edit Modal
// ==========================================================================
function renderManualSessionMode() {
  for (let i = 0; i < elements.manualModeButtons.length; i += 1) {
    const btn = elements.manualModeButtons[i];
    const mode = btn.getAttribute("data-manual-mode");
    btn.setAttribute("aria-pressed", mode === state.manualSessionMode ? "true" : "false");
  }
}

function renderManualDurationChips() {
  const current = String(elements.manualSessionMinutes.value || "").trim();
  for (let i = 0; i < elements.manualDurationChips.length; i += 1) {
    const chip = elements.manualDurationChips[i];
    const val = chip.getAttribute("data-manual-duration");
    chip.classList.toggle("is-active", val === current);
  }
}

function populateManualSubjectOptions(selectedSubject) {
  elements.manualSessionSubject.textContent = "";
  const options = state.labels.slice();
  if (selectedSubject && !Core.hasLabelCaseInsensitive(options, selectedSubject)) {
    options.push(selectedSubject);
  }
  for (let i = 0; i < options.length; i += 1) {
    const opt = document.createElement("option");
    opt.value = options[i];
    opt.textContent = options[i];
    if (options[i] === selectedSubject) {
      opt.selected = true;
    }
    elements.manualSessionSubject.appendChild(opt);
  }
}

function openSessionDialog(sessionToEdit) {
  state.dialogLastFocus = document.activeElement;
  setFeedback(elements.manualSessionFeedback, "", "");

  if (sessionToEdit && sessionToEdit.id) {
    state.editingSessionId = sessionToEdit.id;
    elements.sessionDialogTitle.textContent = "Edit session";
    elements.manualSessionSaveButton.textContent = "Save changes";
    populateManualSubjectOptions(sessionToEdit.label);
    elements.manualSessionDate.value = sessionToEdit.date;
    elements.manualSessionMinutes.value = String(
      Math.max(1, Math.round(sessionToEdit.durationSeconds / 60))
    );
    state.manualSessionMode = Core.normalizeSessionMode(sessionToEdit.mode);
    elements.manualSessionNote.value = Core.normalizeSessionNote(sessionToEdit.note);
  } else {
    state.editingSessionId = null;
    elements.sessionDialogTitle.textContent = "Log offline session";
    elements.manualSessionSaveButton.textContent = "Save offline session";
    const defaultLabel = state.selectedLabel || state.labels[0] || "General";
    populateManualSubjectOptions(defaultLabel);
    elements.manualSessionDate.value = getLocalDateString(new Date());
    elements.manualSessionMinutes.value = "45";
    state.manualSessionMode = state.selectedMode || null;
    elements.manualSessionNote.value = "";
  }

  renderManualSessionMode();
  renderManualDurationChips();
  elements.sessionDialogBackdrop.hidden = false;
  elements.manualSessionMinutes.focus();
  elements.manualSessionMinutes.select();
}

function closeSessionDialog() {
  if (elements.sessionDialogBackdrop.hidden) {
    return;
  }
  elements.sessionDialogBackdrop.hidden = true;
  state.editingSessionId = null;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function submitManualSessionForm(event) {
  event.preventDefault();
  const payload = {
    label: elements.manualSessionSubject.value,
    date: elements.manualSessionDate.value,
    durationMinutes: elements.manualSessionMinutes.value,
    mode: state.manualSessionMode,
    note: elements.manualSessionNote.value,
  };

  if (state.editingSessionId) {
    let existingIndex = -1;
    for (let i = 0; i < state.sessions.length; i += 1) {
      if (state.sessions[i].id === state.editingSessionId) {
        existingIndex = i;
        break;
      }
    }
    if (existingIndex === -1) {
      setFeedback(elements.manualSessionFeedback, "That session no longer exists.", "error");
      return;
    }

    const updatedResult = Core.updateSessionRecord(state.sessions[existingIndex], payload);
    if (!updatedResult.valid) {
      setFeedback(elements.manualSessionFeedback, updatedResult.error, "error");
      return;
    }

    state.sessions[existingIndex] = updatedResult.session;
    invalidateTodayLoggedCache();
    persistSessionPut(updatedResult.session);
    closeSessionDialog();
    renderAll();
    showToast(
      "Updated " + updatedResult.session.label + " · " + Core.fmtSessionDur(updatedResult.session.durationSeconds),
      { durationMs: TOAST_INFO_DURATION_MS }
    );
    return;
  }

  const createdResult = Core.createManualSessionRecord(payload, {
    crypto: window.crypto,
    nowMs: Date.now(),
  });
  if (!createdResult.valid) {
    setFeedback(elements.manualSessionFeedback, createdResult.error, "error");
    return;
  }

  state.sessions.push(createdResult.session);
  invalidateTodayLoggedCache();
  persistSessionPut(createdResult.session);
  closeSessionDialog();
  renderAll();
  maybeRequestPersistentStorage();
  showToast(
    "Logged " + createdResult.session.label + " · " + Core.fmtSessionDur(createdResult.session.durationSeconds),
    { durationMs: TOAST_INFO_DURATION_MS }
  );
}

// ==========================================================================
// 7d. Daily Study Ticket (Shareable Client-Side Canvas PNG)
// ==========================================================================
function getResolvedTheme() {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") {
    return attr;
  }
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
    return "light";
  }
  return "dark";
}

function revokeTicketObjectUrl() {
  if (state.ticketObjectUrl) {
    try {
      URL.revokeObjectURL(state.ticketObjectUrl);
    } catch (err) {
      // Ignore revoke errors
    }
    state.ticketObjectUrl = "";
  }
}

function drawRoundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function truncateCanvasText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(truncated + "…").width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + "…";
}

function drawCadenceLogoMark(ctx, x, y, size) {
  const scale = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Rounded badge (#181A1D) matching favicon.svg
  drawRoundedRectPath(ctx, 0, 0, 64, 64, 16);
  ctx.fillStyle = "#181A1D";
  ctx.fill();

  // Open C-clock arc (#E84A27) from +37.5° to -37.5° going CCW (major arc)
  const startAngle = (-37.5 * Math.PI) / 180;
  const endAngle = (37.5 * Math.PI) / 180;
  ctx.beginPath();
  ctx.arc(32, 32, 19, startAngle, endAngle, true);
  ctx.strokeStyle = "#E84A27";
  ctx.lineWidth = 8;
  ctx.lineCap = "butt";
  ctx.stroke();

  // Minute & hour hands
  ctx.strokeStyle = "#E84A27";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(32, 20.5);
  ctx.moveTo(32, 32);
  ctx.lineTo(39.45, 27.7);
  ctx.stroke();

  // Center pivot dot
  ctx.beginPath();
  ctx.arc(32, 32, 2.3, 0, Math.PI * 2);
  ctx.fillStyle = "#E84A27";
  ctx.fill();

  ctx.restore();
}

function drawTicketDivider(ctx, x1, x2, y, color, dashed) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  if (dashed) {
    ctx.setLineDash([8, 8]);
  }
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function renderStudyTicketCanvas(ticketData, themeMode) {
  const isLight = themeMode === "light";
  const palette = isLight
    ? {
        bg: "#F4F1EA",
        surface: "#FCFBF8",
        surface2: "#EDE8DC",
        border: "#DCD6C8",
        dash: "#C9C1B0",
        text: "#161616",
        muted: "#6A665E",
        accent: "#C43C1A",
        accentSoft: "rgba(196, 60, 26, 0.10)",
      }
    : {
        bg: "#111214",
        surface: "#181A1D",
        surface2: "#22252A",
        border: "#2B2F36",
        dash: "#343842",
        text: "#F2EFE9",
        muted: "#8E9197",
        accent: "#E84A27",
        accentSoft: "rgba(232, 74, 39, 0.14)",
      };

  const width = 960;
  const subjectCount = Math.max(0, ticketData.topSubjects.length);
  const subjectsBlockHeight = subjectCount > 0 ? 74 + subjectCount * 78 : 80;
  const examBadgeHeight = ticketData.examBadgeText ? 74 : 0;
  const splitHeight = ticketData.hasOffline && ticketData.splitText ? 34 : 0;
  const height = 740 + examBadgeHeight + splitHeight + subjectsBlockHeight;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const monoFont = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  const sansFont = '"Geist", system-ui, -apple-system, sans-serif';

  // Outer desk backdrop
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Printed receipt sheet
  const padX = 56;
  const padY = 56;
  const cardX = padX;
  const cardY = padY;
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = cardX + 56;
  const innerRight = cardX + cardW - 56;
  const innerW = innerRight - innerX;
  let y = cardY + 56;

  // Header: Cadence C-clock mark + "CADENCE" + human-readable date
  drawCadenceLogoMark(ctx, innerX, y, 48);

  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.text;
  ctx.font = "600 22px " + monoFont;
  ctx.textAlign = "left";
  ctx.fillText("CADENCE", innerX + 64, y + 25);

  ctx.fillStyle = palette.muted;
  ctx.font = "500 20px " + monoFont;
  ctx.textAlign = "right";
  ctx.fillText(ticketData.dateLabel, innerRight, y + 25);

  y += 82;
  drawTicketDivider(ctx, innerX, innerRight, y, palette.dash, true);
  y += 40;

  // Optional Exam Countdown Badge
  if (ticketData.examBadgeText) {
    ctx.font = "600 18px " + monoFont;
    const badgeText = truncateCanvasText(ctx, ticketData.examBadgeText, innerW - 44);
    const badgeW = Math.min(innerW, ctx.measureText(badgeText).width + 36);
    const badgeH = 44;
    drawRoundedRectPath(ctx, innerX, y, badgeW, badgeH, 999);
    ctx.fillStyle = palette.accentSoft;
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, innerX + 18, y + badgeH / 2 + 1);
    y += 74;
  }

  // Scope label
  ctx.fillStyle = palette.muted;
  ctx.font = "600 18px " + monoFont;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText(ticketData.scopeLabel, innerX, y);
  y += 34;

  // Oversized monospace total study time
  ctx.fillStyle = palette.text;
  ctx.font = "600 124px " + monoFont;
  ctx.fillText(ticketData.totalFormatted, innerX - 4, y);
  y += 148;

  // Goal progress bar
  const barH = 14;
  const fillFraction = Math.min(1, ticketData.goalSeconds > 0 ? ticketData.totalSeconds / ticketData.goalSeconds : 0);
  drawRoundedRectPath(ctx, innerX, y, innerW, barH, 999);
  ctx.fillStyle = palette.surface2;
  ctx.fill();
  if (fillFraction > 0) {
    drawRoundedRectPath(ctx, innerX, y, Math.max(barH, innerW * fillFraction), barH, 999);
    ctx.fillStyle = palette.accent;
    ctx.fill();
  }
  y += 32;

  // Goal completion + streak row
  ctx.font = "500 22px " + monoFont;
  ctx.fillStyle = palette.text;
  ctx.textAlign = "left";
  ctx.fillText(
    "Goal " + ticketData.goalRatioText + " (" + ticketData.goalPercent + "%)",
    innerX,
    y
  );

  if (ticketData.streakDays >= 1) {
    ctx.textAlign = "right";
    ctx.fillStyle = palette.accent;
    ctx.fillText(ticketData.streakDays + "d streak", innerRight, y);
  }
  y += 38;

  // Explicit Timed vs. Offline breakout when offline sessions are present
  if (ticketData.hasOffline && ticketData.splitText) {
    ctx.font = "500 18px " + monoFont;
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "left";
    ctx.fillText(ticketData.splitText, innerX, y);
    y += 34;
  } else {
    y += 18;
  }

  drawTicketDivider(ctx, innerX, innerRight, y, palette.dash, true);
  y += 40;

  // Top Subjects section
  ctx.textAlign = "left";
  ctx.fillStyle = palette.muted;
  ctx.font = "600 17px " + monoFont;
  ctx.fillText(
    ticketData.scope === "today" ? "SUBJECTS TODAY" : "TOP SUBJECTS · 7D",
    innerX,
    y
  );

  const countLabel = formatSessionCount(ticketData.sessionCount);
  ctx.textAlign = "right";
  ctx.fillText(countLabel.toUpperCase(), innerRight, y);
  y += 42;

  if (subjectCount === 0) {
    ctx.textAlign = "left";
    ctx.fillStyle = palette.muted;
    ctx.font = "500 24px " + sansFont;
    ctx.fillText("No logged sessions yet", innerX, y);
    y += 46;
  } else {
    for (let i = 0; i < ticketData.topSubjects.length; i += 1) {
      const row = ticketData.topSubjects[i];
      const inkHex = isLight ? row.lightHex : row.darkHex;

      // Dot + subject name
      ctx.beginPath();
      ctx.arc(innerX + 8, y + 14, 7, 0, Math.PI * 2);
      ctx.fillStyle = inkHex;
      ctx.fill();

      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = palette.text;
      ctx.font = "500 26px " + sansFont;
      const safeName = truncateCanvasText(ctx, row.label, innerW - 180);
      ctx.fillText(safeName, innerX + 28, y);

      ctx.textAlign = "right";
      ctx.font = "600 24px " + monoFont;
      ctx.fillStyle = palette.text;
      ctx.fillText(row.formatted, innerRight, y + 2);

      // Subject Ink bar
      const subBarY = y + 40;
      const subBarH = 8;
      drawRoundedRectPath(ctx, innerX, subBarY, innerW, subBarH, 999);
      ctx.fillStyle = palette.surface2;
      ctx.fill();

      const subW = Math.max(subBarH, innerW * Math.min(1, Math.max(0.03, row.fraction)));
      drawRoundedRectPath(ctx, innerX, subBarY, subW, subBarH, 999);
      ctx.fillStyle = inkHex;
      ctx.fill();

      y += 78;
    }
  }

  // Footer
  const footerY = cardY + cardH - 86;
  drawTicketDivider(ctx, innerX, innerRight, footerY - 22, palette.dash, true);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = palette.muted;
  ctx.font = "500 20px " + monoFont;
  ctx.fillText(ticketData.footerText, width / 2, footerY + 18);

  return canvas;
}

function renderTicketThemeButtons() {
  for (let i = 0; i < elements.ticketThemeButtons.length; i += 1) {
    const btn = elements.ticketThemeButtons[i];
    const theme = btn.getAttribute("data-ticket-theme");
    btn.setAttribute("aria-pressed", theme === state.ticketTheme ? "true" : "false");
  }
}

async function generateAndPreviewTicket() {
  if (!state.ticketData) {
    return;
  }
  renderTicketThemeButtons();

  // Wait briefly for self-hosted fonts so canvas typography matches the UI.
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise(function (resolve) {
          window.setTimeout(resolve, 400);
        }),
      ]);
    } catch (err) {
      // Proceed with fallback fonts if font loading throws.
    }
  }

  const canvas = renderStudyTicketCanvas(state.ticketData, state.ticketTheme);
  revokeTicketObjectUrl();
  state.ticketBlob = null;

  if (typeof canvas.toBlob === "function") {
    await new Promise(function (resolve) {
      canvas.toBlob(function (blob) {
        if (blob) {
          state.ticketBlob = blob;
          state.ticketObjectUrl = URL.createObjectURL(blob);
          elements.ticketPreviewImg.src = state.ticketObjectUrl;
        } else {
          elements.ticketPreviewImg.src = canvas.toDataURL("image/png");
        }
        resolve();
      }, "image/png");
    });
  } else {
    elements.ticketPreviewImg.src = canvas.toDataURL("image/png");
  }
}

function openStudyTicketDialog() {
  state.dialogLastFocus = document.activeElement;
  state.ticketTheme = getResolvedTheme();
  state.ticketData = Core.buildStudyTicketData({
    sessions: state.sessions,
    labels: state.labels,
    goalMinutes: state.goalMinutes,
    exam: state.exam,
    referenceDate: new Date(),
  });
  setFeedback(elements.ticketFeedback, "", "");
  renderTicketThemeButtons();
  elements.ticketBackdrop.hidden = false;
  elements.ticketDownloadButton.focus();
  generateAndPreviewTicket().catch(function () {
    setFeedback(elements.ticketFeedback, "Could not render ticket preview.", "error");
  });
}

function closeStudyTicketDialog() {
  if (elements.ticketBackdrop.hidden) {
    return;
  }
  elements.ticketBackdrop.hidden = true;
  revokeTicketObjectUrl();
  state.ticketBlob = null;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function downloadStudyTicket() {
  const src = state.ticketObjectUrl || elements.ticketPreviewImg.src;
  if (!src) {
    return;
  }
  const dateKey = (state.ticketData && state.ticketData.dateKey) || getLocalDateString(new Date());
  const link = document.createElement("a");
  link.href = src;
  link.download = "cadence-ticket-" + dateKey + ".png";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setFeedback(elements.ticketFeedback, "Downloaded PNG.", "success");
}

async function copyStudyTicketImage() {
  if (
    !state.ticketBlob ||
    typeof ClipboardItem === "undefined" ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== "function"
  ) {
    setFeedback(
      elements.ticketFeedback,
      "Copy isn't supported in this browser — use Download PNG instead.",
      "error"
    );
    return;
  }

  try {
    const item = new ClipboardItem({ "image/png": state.ticketBlob });
    await navigator.clipboard.write([item]);
    setFeedback(elements.ticketFeedback, "Copied image to clipboard.", "success");
  } catch (err) {
    setFeedback(
      elements.ticketFeedback,
      "Copy was blocked — use Download PNG instead.",
      "error"
    );
  }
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

function switchView(viewName, options) {
  if (!elements.views[viewName]) {
    return;
  }
  const opts = options || {};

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

  if (viewName === "insights") {
    renderInsights();
    if (opts.scrollToStudyLog && elements.studyLogPanel) {
      window.requestAnimationFrame(function () {
        elements.studyLogPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } else {
      window.scrollTo(0, 0);
    }
  } else {
    window.scrollTo(0, 0);
  }

  if (viewName === "focus") {
    resetImmersiveTimer();
    if (state.pendingScrollActiveChip) {
      state.pendingScrollActiveChip = false;
      window.requestAnimationFrame(function () {
        scrollActiveSubjectPillIntoView({ instant: true });
      });
    }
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

function renderSoundEnabledToggle() {
  elements.soundEnabledToggle.setAttribute("aria-checked", state.soundEnabled ? "true" : "false");
}

function renderInstallSection() {
  const ui = Core.getInstallUiState({
    isInstalled: isAppInstalled(),
    hasDeferredPrompt: state.deferredInstallPrompt !== null,
    installDismissed: state.installDismissed,
    isIosSafari: isIosSafari(),
    iosHintDismissed: state.iosHintDismissed,
  });

  elements.installPromptRow.hidden = !ui.showSettingsPromptRow;
  elements.iosInstallHint.hidden = !ui.showSettingsIosRow;
  elements.installSection.hidden = !ui.showSettingsSection;
}

function renderExamCountdown() {
  const countdown = Core.getExamCountdown(state.exam);
  const pillText = Core.formatCountdownPillText(countdown);

  if (countdown) {
    const readableDate = Core.formatReadableDate(countdown.date);
    const fullText = readableDate ? pillText + " · " + readableDate : pillText;
    elements.focusExamCountdown.textContent = pillText;
    elements.focusExamCountdown.title = fullText;
    elements.focusExamCountdown.hidden = false;
    elements.focusExamCountdown.classList.remove("is-unset");
    elements.insightsExamCountdown.textContent = fullText;
    elements.insightsExamCountdown.title = fullText;
    elements.insightsExamCountdown.hidden = false;
  } else {
    elements.focusExamCountdown.textContent = "Set exam";
    elements.focusExamCountdown.removeAttribute("title");
    elements.focusExamCountdown.hidden = false;
    elements.focusExamCountdown.classList.add("is-unset");
    elements.insightsExamCountdown.textContent = "";
    elements.insightsExamCountdown.removeAttribute("title");
    elements.insightsExamCountdown.hidden = true;
  }
}

function renderExamReadableDate() {
  if (!elements.examDateReadable) {
    return;
  }
  const candidate =
    elements.examDateInput.value.trim() || (state.exam ? state.exam.date : "");
  const readable = Core.formatReadableDate(candidate);
  if (readable) {
    elements.examDateReadable.textContent = "Target: " + readable;
    elements.examDateReadable.hidden = false;
  } else {
    elements.examDateReadable.textContent = "";
    elements.examDateReadable.hidden = true;
  }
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
  renderExamReadableDate();
}

function renderTimerModeControls() {
  const activeMode = getActiveTimerMode();
  const isLocked =
    state.activeSession !== null ||
    state.breakSession !== null ||
    state.blockComplete !== null;
  const canEditDuration = activeMode === "countdown" && !isLocked;

  // Hide the Stopwatch | Study Block toggle while a session, break, or block summary is active.
  elements.timerModeToggle.hidden = isLocked;

  for (let i = 0; i < elements.timerModeButtons.length; i += 1) {
    const btn = elements.timerModeButtons[i];
    const mode = btn.getAttribute("data-timer-mode");
    btn.setAttribute("aria-pressed", mode === activeMode ? "true" : "false");
    btn.disabled = isLocked;
  }

  // Timer digits inside the ring act as the Study Block duration trigger only when idle.
  elements.timerDisplay.disabled = !canEditDuration;
  elements.timerDisplay.classList.toggle("is-editable", canEditDuration);

  for (let i = 0; i < elements.durationPresetButtons.length; i += 1) {
    const btn = elements.durationPresetButtons[i];
    const mins = Number(btn.getAttribute("data-countdown-preset"));
    btn.setAttribute("aria-pressed", mins === state.countdownMinutes ? "true" : "false");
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

function scrollActiveSubjectPillIntoView(options) {
  if (!elements.labelChipsScroll || !elements.labelChips || elements.labelStripWrapper.hidden) {
    return;
  }
  const activeChip = elements.labelChips.querySelector(".chip.is-selected");
  if (!activeChip) {
    return;
  }
  const scroller = elements.labelChipsScroll;
  const scrollerRect = scroller.getBoundingClientRect();
  if (scrollerRect.width === 0) {
    return;
  }
  const chipRect = activeChip.getBoundingClientRect();
  const targetScrollLeft =
    scroller.scrollLeft + (chipRect.left - scrollerRect.left) - (scroller.clientWidth - chipRect.width) / 2;
  const maxScrollLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
  const clamped = Math.max(0, Math.min(maxScrollLeft, targetScrollLeft));
  const opts = options || {};
  if (typeof scroller.scrollTo === "function") {
    scroller.scrollTo({
      left: clamped,
      behavior: opts.instant ? "auto" : "smooth",
    });
  } else {
    scroller.scrollLeft = clamped;
  }
}

function createSubjectDot(subjectName) {
  const ink = Core.getSubjectInk(subjectName, state.labels);
  const dot = document.createElement("span");
  dot.className = "subject-dot";
  dot.setAttribute("data-ink", ink.id);
  dot.setAttribute("aria-hidden", "true");
  return dot;
}

// Generate 60 radial minute tick marks around the chronograph dial perimeter (once on init).
function renderChronographTicks() {
  if (!elements.ringTicks) {
    return;
  }
  elements.ringTicks.textContent = "";
  const cx = 168;
  const cy = 168;
  const outerR = 149;

  for (let i = 0; i < 60; i += 1) {
    const isCardinal = i % 15 === 0;
    const isMajor = !isCardinal && i % 5 === 0;
    const innerR = isCardinal ? 139 : isMajor ? 142 : 144;
    const angleRad = ((i * 6 - 90) * Math.PI) / 180;
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);

    const line = document.createElementNS(SVG_NS, "line");
    line.setAttribute("x1", (cx + innerR * cos).toFixed(2));
    line.setAttribute("y1", (cy + innerR * sin).toFixed(2));
    line.setAttribute("x2", (cx + outerR * cos).toFixed(2));
    line.setAttribute("y2", (cy + outerR * sin).toFixed(2));
    line.setAttribute("stroke-width", isCardinal ? "2" : isMajor ? "1.25" : "1");
    line.setAttribute(
      "class",
      isCardinal
        ? "ring-tick ring-tick-cardinal"
        : isMajor
          ? "ring-tick ring-tick-major"
          : "ring-tick"
    );
    elements.ringTicks.appendChild(line);
  }
}

function renderLabels() {
  const isLocked =
    state.activeSession !== null ||
    state.breakSession !== null ||
    state.blockComplete !== null;
  elements.labelStripWrapper.hidden = isLocked;

  if (isLocked) {
    closeInlineAddLabel();
  } else {
    elements.labelChips.textContent = "";
    for (let i = 0; i < state.labels.length; i += 1) {
      const labelText = state.labels[i];
      const isSelected = labelText === state.selectedLabel;

      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = isSelected ? "chip is-selected" : "chip";
      chip.setAttribute("role", "radio");
      chip.setAttribute("aria-checked", isSelected ? "true" : "false");
      chip.appendChild(createSubjectDot(labelText));
      chip.appendChild(document.createTextNode(labelText));
      chip.addEventListener("click", function () {
        state.selectedLabel = labelText;
        renderLabels();
        renderTimerLive(Date.now());
        window.requestAnimationFrame(function () {
          scrollActiveSubjectPillIntoView();
        });
      });
      elements.labelChips.appendChild(chip);
    }
  }

  // Settings subject rows (Subject Ink dot + inline rename, weekly target input, edit/delete buttons)
  elements.settingsLabelsList.textContent = "";
  let renameInputToFocus = null;
  for (let i = 0; i < state.labels.length; i += 1) {
    const labelText = state.labels[i];
    const isEditing = state.editingLabelName === labelText;
    const row = document.createElement("li");
    row.className = "manage-label-row";

    if (isEditing) {
      const renameInput = document.createElement("input");
      renameInput.type = "text";
      renameInput.className = "text-input manage-label-rename-input";
      renameInput.value = labelText;
      renameInput.maxLength = 40;
      renameInput.autocomplete = "off";
      renameInput.setAttribute("aria-label", "Rename subject " + labelText);

      let settled = false;
      renameInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          if (settled) {
            return;
          }
          const ok = renameLabel(labelText, renameInput.value);
          if (ok) {
            settled = true;
          } else {
            renameInput.focus();
            renameInput.select();
          }
        } else if (event.key === "Escape") {
          event.preventDefault();
          settled = true;
          state.editingLabelName = null;
          setFeedback(elements.settingsLabelFeedback, "", "");
          renderLabels();
        }
      });
      renameInput.addEventListener("blur", function () {
        if (settled) {
          return;
        }
        settled = true;
        const ok = renameLabel(labelText, renameInput.value);
        if (!ok) {
          state.editingLabelName = null;
          renderLabels();
        }
      });

      const dotWrap = document.createElement("span");
      dotWrap.className = "manage-label-name";
      dotWrap.appendChild(createSubjectDot(labelText));
      dotWrap.appendChild(renameInput);
      row.appendChild(dotWrap);
      renameInputToFocus = renameInput;
    } else {
      const nameBtn = document.createElement("button");
      nameBtn.type = "button";
      nameBtn.className = "manage-label-rename-btn";
      nameBtn.setAttribute("aria-label", "Rename subject " + labelText);
      nameBtn.appendChild(createSubjectDot(labelText));
      const nameText = document.createElement("span");
      nameText.textContent = labelText;
      nameBtn.appendChild(nameText);
      nameBtn.addEventListener("click", function () {
        state.editingLabelName = labelText;
        setFeedback(elements.settingsLabelFeedback, "", "");
        renderLabels();
      });
      row.appendChild(nameBtn);
    }

    const targetInput = document.createElement("input");
    targetInput.type = "number";
    targetInput.className = "label-target-input tabular-nums";
    targetInput.placeholder = "—";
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

    const actions = document.createElement("div");
    actions.className = "manage-label-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-btn icon-btn-sm";
    editBtn.setAttribute("aria-label", "Edit subject name " + labelText);
    editBtn.appendChild(createPencilIcon());
    editBtn.addEventListener("mousedown", function (event) {
      // Prevent blur on an open rename input from firing before click toggles state.
      event.preventDefault();
    });
    editBtn.addEventListener("click", function () {
      state.editingLabelName = isEditing ? null : labelText;
      setFeedback(elements.settingsLabelFeedback, "", "");
      renderLabels();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "icon-btn icon-btn-sm icon-btn-delete";
    deleteBtn.disabled = state.labels.length <= 1;
    deleteBtn.setAttribute("aria-label", "Remove subject " + labelText);
    deleteBtn.appendChild(createTrashIcon());
    deleteBtn.addEventListener("click", function () {
      openConfirmDialog({
        title: "Remove subject",
        message: 'Remove "' + labelText + '"? Past sessions keep this subject.',
        confirmLabel: "Remove",
        destructive: true,
        onConfirm: function () {
          deleteLabel(labelText);
        },
      });
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(targetInput);
    row.appendChild(actions);
    elements.settingsLabelsList.appendChild(row);
  }

  if (renameInputToFocus) {
    renameInputToFocus.focus();
    renameInputToFocus.select();
  }
}

function createPencilIcon() {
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
    ["path", { d: "M12 20h9" }],
    ["path", { d: "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" }],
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
  if (state.breakSession !== null) {
    nextTitle = formattedTime + " · Break · Cadence";
  } else if (state.activeSession !== null) {
    nextTitle =
      state.activeSession.status === "running"
        ? formattedTime + " · Cadence"
        : formattedTime + " · Paused";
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
  void elements.timerRingShell.offsetWidth;
  elements.timerRingShell.classList.add("is-goal-pulse");
  state.goalPulseTimeoutId = window.setTimeout(function () {
    elements.timerRingShell.classList.remove("is-goal-pulse");
    state.goalPulseTimeoutId = null;
  }, 620);
}

function setRingState(timerState) {
  if (state.lastRenderedRingState !== timerState) {
    elements.timerRingShell.setAttribute("data-state", timerState);
    state.lastRenderedRingState = timerState;
  }
}

function setRingClassFlag(flagName, className, stateKey, enabled) {
  const boolValue = Boolean(enabled);
  if (state[stateKey] !== boolValue) {
    elements.timerRingShell.classList.toggle(className, boolValue);
    state[stateKey] = boolValue;
  }
}

function setArcOffset(element, value, stateKey) {
  if (state[stateKey] !== value) {
    element.style.strokeDashoffset = value;
    state[stateKey] = value;
  }
}

function setDotTransform(value) {
  if (state.lastRenderedDotTransform !== value) {
    elements.timerTickDotOrbit.style.transform = value;
    state.lastRenderedDotTransform = value;
  }
}

function setGoalBar(baseFraction, isOvertime, overtimeFraction) {
  const baseWidth = Math.round(baseFraction * 100) + "%";
  const overtimeWidth = isOvertime ? Math.round(overtimeFraction * 100) + "%" : "0%";
  const ariaValue = String(Math.min(100, Math.round(baseFraction * 100)));

  if (state.lastRenderedGoalFillWidth !== baseWidth) {
    elements.panelGoalFill.style.width = baseWidth;
    state.lastRenderedGoalFillWidth = baseWidth;
  }
  if (state.lastRenderedGoalOvertimeWidth !== overtimeWidth) {
    elements.panelGoalOvertimeFill.style.width = overtimeWidth;
    state.lastRenderedGoalOvertimeWidth = overtimeWidth;
  }
  if (state.lastRenderedGoalAriaValue !== ariaValue) {
    elements.panelGoalBar.setAttribute("aria-valuenow", ariaValue);
    state.lastRenderedGoalAriaValue = ariaValue;
  }
}

function setTimerStatusDisplay(text, subjectNameForInk) {
  if (state.lastRenderedStatusText !== text) {
    elements.timerStatusText.textContent = text;
    state.lastRenderedStatusText = text;
  }
  const inkId = subjectNameForInk ? Core.getSubjectInk(subjectNameForInk, state.labels).id : "";
  if (state.lastRenderedStatusInk !== inkId) {
    if (inkId) {
      elements.timerStatusDot.setAttribute("data-ink", inkId);
      elements.timerStatusDot.hidden = false;
    } else {
      elements.timerStatusDot.hidden = true;
      elements.timerStatusDot.removeAttribute("data-ink");
    }
    state.lastRenderedStatusInk = inkId;
  }
}

// Smooth 60fps ring & traveling dot update (diffed to skip redundant DOM writes).
function renderTimerLive(nowMs) {
  const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
  const session = state.activeSession;
  const activeTimerMode = getActiveTimerMode();

  // Dedicated Break Countdown mode (slate ring, never logs study time).
  if (state.breakSession !== null) {
    const br = Core.getBreakCountdownState(state.breakSession, referenceNow);
    if (br.isComplete) {
      finishBreak(true);
      return;
    }

    setRingState("running");
    setRingClassFlag("break", "is-break", "lastRenderedIsBreak", true);
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
    setArcOffset(
      elements.ringProgressArc,
      (RING_CIRCUMFERENCE * (1 - br.progressFraction)).toFixed(2),
      "lastRenderedProgressOffset"
    );
    setArcOffset(
      elements.ringOvertimeArc,
      String(RING_CIRCUMFERENCE),
      "lastRenderedOvertimeOffset"
    );
    setDotTransform("rotate(" + (br.progressFraction * 360).toFixed(2) + "deg)");

    const breakClock = Core.formatClockDisplay(br.remainingMs);
    setTimerStatusDisplay("Break", "");
    if (state.lastRenderedClockText !== breakClock.text) {
      elements.timerDisplay.textContent = breakClock.text;
      elements.timerDisplay.classList.toggle("is-long", breakClock.isLong);
      state.lastRenderedClockText = breakClock.text;
    }
    const todayStatsBreak = getTodaySecondsWithLive(referenceNow);
    const ratioBreak = Core.fmtRatio(todayStatsBreak.totalSeconds, state.goalMinutes * 60);
    if (state.lastRenderedMetaText !== ratioBreak) {
      elements.timerRingMeta.textContent = ratioBreak;
      elements.panelGoalRatioButton.textContent = ratioBreak;
      state.lastRenderedMetaText = ratioBreak;
    }
    updateDocumentTitle(breakClock.text);
    return;
  }

  setRingClassFlag("break", "is-break", "lastRenderedIsBreak", false);

  // Study Stamp debrief state (ring stays filled for block, shows logged time for stopwatch).
  if (state.blockComplete !== null) {
    setRingState("idle");
    const todayStatsDone = getTodaySecondsWithLive(referenceNow);
    const dailyGoalSecondsDone = state.goalMinutes * 60;
    const doneRing = Core.calculateDailyGoalRingProgress(
      todayStatsDone.loggedMs,
      0,
      dailyGoalSecondsDone * 1000
    );
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
    setArcOffset(elements.ringProgressArc, "0", "lastRenderedProgressOffset");
    setArcOffset(
      elements.ringOvertimeArc,
      String(RING_CIRCUMFERENCE),
      "lastRenderedOvertimeOffset"
    );
    setDotTransform("rotate(360deg)");

    const doneModeLabel = Core.formatSessionModeLabel(state.blockComplete.mode);
    const doneContext = doneModeLabel
      ? state.blockComplete.label + " · " + doneModeLabel
      : state.blockComplete.label;
    setTimerStatusDisplay(doneContext, state.blockComplete.label);

    const stampClock =
      state.blockComplete.kind === "stopwatch"
        ? Core.formatClockDisplay(state.blockComplete.durationSeconds * 1000)
        : { text: "00:00", isLong: false };
    if (state.lastRenderedClockText !== stampClock.text) {
      elements.timerDisplay.textContent = stampClock.text;
      elements.timerDisplay.classList.toggle("is-long", stampClock.isLong);
      state.lastRenderedClockText = stampClock.text;
    }
    const ratioDone = Core.fmtRatio(todayStatsDone.totalSeconds, dailyGoalSecondsDone);
    if (state.lastRenderedMetaText !== ratioDone) {
      elements.timerRingMeta.textContent = ratioDone;
      elements.panelGoalRatioButton.textContent = ratioDone;
      state.lastRenderedMetaText = ratioDone;
    }
    setGoalBar(doneRing.baseFraction, doneRing.isOvertime, doneRing.overtimeFraction);
    updateDocumentTitle(stampClock.text);
    return;
  }

  const timerState = session === null ? "idle" : session.status;
  setRingState(timerState);

  const todayStats = getTodaySecondsWithLive(referenceNow);
  const dailyGoalSeconds = state.goalMinutes * 60;
  const dailyGoalMs = dailyGoalSeconds * 1000;
  const dailyRing = Core.calculateDailyGoalRingProgress(
    todayStats.loggedMs,
    todayStats.liveMs,
    dailyGoalMs
  );

  if (dailyRing.isOvertime || todayStats.totalSeconds >= dailyGoalSeconds) {
    if (!state.wasGoalReached && session !== null) {
      triggerGoalPulseOnce();
    }
    state.wasGoalReached = true;
  } else {
    state.wasGoalReached = false;
  }

  let formattedClock = { text: "00:00", isLong: false };
  let dotFraction = 0;

  if (activeTimerMode === "countdown") {
    const fallbackMs = state.countdownMinutes * 60 * 1000;
    const cd = Core.getCountdownState(session, referenceNow, fallbackMs);

    if (
      session !== null &&
      session.status === "running" &&
      cd.isComplete &&
      !state.isFinishingCountdown
    ) {
      state.isFinishingCountdown = true;
      setArcOffset(elements.ringProgressArc, "0", "lastRenderedProgressOffset");
      setArcOffset(
        elements.ringOvertimeArc,
        String(RING_CIRCUMFERENCE),
        "lastRenderedOvertimeOffset"
      );
      setDotTransform("rotate(360deg)");
      if (state.lastRenderedClockText !== "00:00") {
        elements.timerDisplay.textContent = "00:00";
        state.lastRenderedClockText = "00:00";
      }
      finishSession({ completedBlock: true });
      return;
    }

    formattedClock = Core.formatClockDisplay(cd.remainingMs);
    dotFraction = cd.progressFraction;
    setArcOffset(
      elements.ringProgressArc,
      (RING_CIRCUMFERENCE * (1 - cd.progressFraction)).toFixed(2),
      "lastRenderedProgressOffset"
    );
    setArcOffset(
      elements.ringOvertimeArc,
      String(RING_CIRCUMFERENCE),
      "lastRenderedOvertimeOffset"
    );
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
  } else {
    const elapsedMs = Core.getElapsedMilliseconds(session, referenceNow);
    formattedClock = Core.formatClockDisplay(elapsedMs);
    dotFraction = dailyRing.dotFraction;
    setArcOffset(
      elements.ringProgressArc,
      (RING_CIRCUMFERENCE * (1 - dailyRing.baseFraction)).toFixed(2),
      "lastRenderedProgressOffset"
    );
    setArcOffset(
      elements.ringOvertimeArc,
      (RING_CIRCUMFERENCE * (1 - dailyRing.overtimeFraction)).toFixed(2),
      "lastRenderedOvertimeOffset"
    );
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", dailyRing.isOvertime);
  }

  setDotTransform("rotate(" + (dotFraction * 360).toFixed(2) + "deg)");

  // Context line inside ring: "Polity · Learn" or just "Polity"
  const activeSubject = session !== null ? session.label : state.selectedLabel || state.labels[0] || "";
  const activeMode = session !== null ? session.mode : state.selectedMode;
  const modeLabel = Core.formatSessionModeLabel(activeMode);
  let contextText = modeLabel ? activeSubject + " · " + modeLabel : activeSubject;
  if (timerState === "paused") {
    contextText = contextText ? contextText + " · Paused" : "Paused";
  }

  setTimerStatusDisplay(contextText, activeSubject);

  if (state.lastRenderedClockText !== formattedClock.text) {
    elements.timerDisplay.textContent = formattedClock.text;
    elements.timerDisplay.classList.toggle("is-long", formattedClock.isLong);
    state.lastRenderedClockText = formattedClock.text;
  }

  const ratioText = Core.fmtRatio(todayStats.totalSeconds, dailyGoalSeconds);
  if (state.lastRenderedMetaText !== ratioText) {
    elements.timerRingMeta.textContent = ratioText;
    elements.panelGoalRatioButton.textContent = ratioText;
    state.lastRenderedMetaText = ratioText;
  }

  // Sync desktop right rail daily goal bar (with overtime overlay)
  setGoalBar(dailyRing.baseFraction, dailyRing.isOvertime, dailyRing.overtimeFraction);

  updateDocumentTitle(formattedClock.text);
}

function renderTimerControls() {
  const session = state.activeSession;
  const isRunning = session !== null && session.status === "running";
  const isBreak = state.breakSession !== null;
  const isComplete = state.blockComplete !== null;

  // Collapse mode pills and note input while actively running so there is no awkward gap.
  // They reappear when paused so the user can still edit the mode or note.
  elements.modeSelector.hidden = isBreak || isComplete || isRunning;
  elements.sessionNoteWrap.hidden = isBreak || isComplete || isRunning;

  const trimmedNote =
    isRunning && session !== null
      ? String(elements.sessionNoteInput.value || session.note || "").trim()
      : "";
  elements.activeSessionNote.textContent = trimmedNote;
  elements.activeSessionNote.hidden = !isRunning || trimmedNote.length === 0;

  elements.timerActions.hidden = isBreak || isComplete;
  elements.breakActions.hidden = !isBreak;
  elements.blockCompletePanel.hidden = !isComplete;

  if (isComplete) {
    const stamp = state.blockComplete;
    const ink = Core.getSubjectInk(stamp.label, state.labels);
    elements.stampEyebrow.textContent =
      stamp.kind === "block" ? "Block stamped" : "Session logged";
    elements.stampSubjectDot.setAttribute("data-ink", ink.id);
    elements.stampSubjectName.textContent = stamp.label;

    const modeLabel = Core.formatSessionModeLabel(stamp.mode);
    if (modeLabel) {
      elements.stampModeBadge.textContent = modeLabel;
      elements.stampModeBadge.hidden = false;
    } else {
      elements.stampModeBadge.textContent = "";
      elements.stampModeBadge.hidden = true;
    }

    elements.stampDuration.textContent = Core.fmtSessionDur(stamp.durationSeconds);

    const todayLogged = getTodayLoggedSeconds(getLocalDateString(new Date()));
    const goalSeconds = state.goalMinutes * 60;
    const goalProgress = Core.calculateDailyGoalRingProgress(
      todayLogged * 1000,
      0,
      goalSeconds * 1000
    );
    elements.stampGoalRatio.textContent = Core.fmtRatio(todayLogged, goalSeconds);
    elements.stampGoalFill.style.width = (goalProgress.baseFraction * 100).toFixed(1) + "%";
    elements.stampGoalOvertimeFill.style.width =
      (goalProgress.isOvertime ? goalProgress.overtimeFraction * 100 : 0).toFixed(1) + "%";

    const streakDays = Core.calculateStreak(state.sessions, state.goalMinutes);
    if (streakDays >= 1) {
      elements.stampStreak.textContent = streakDays + "d streak";
      elements.stampStreak.hidden = false;
    } else {
      elements.stampStreak.textContent = "";
      elements.stampStreak.hidden = true;
    }

    for (let i = 0; i < elements.stampBreakButtons.length; i += 1) {
      const btn = elements.stampBreakButtons[i];
      const mins = Number(btn.getAttribute("data-break-minutes"));
      btn.classList.toggle("is-recommended", mins === stamp.breakMinutes);
    }
    return;
  }

  if (isBreak) {
    return;
  }

  elements.timerActions.classList.toggle("has-secondary", session !== null);

  if (session === null) {
    elements.primaryTimerButton.textContent = "Start";
    elements.finishTimerButton.hidden = true;
    elements.discardTimerButton.hidden = true;
  } else if (session.status === "running") {
    elements.primaryTimerButton.textContent = "Pause";
    elements.finishTimerButton.hidden = false;
    elements.discardTimerButton.hidden = false;
  } else {
    elements.primaryTimerButton.textContent = "Resume";
    elements.finishTimerButton.hidden = false;
    elements.discardTimerButton.hidden = false;
  }
}

function createSessionRowElement(session) {
  const row = document.createElement("li");
  row.className = "session-row";

  const main = document.createElement("div");
  main.className = "session-main";

  const titleRow = document.createElement("div");
  titleRow.className = "session-title-row";

  titleRow.appendChild(createSubjectDot(session.label));

  const labelEl = document.createElement("span");
  labelEl.className = "session-label";
  labelEl.textContent = session.label;
  titleRow.appendChild(labelEl);

  const modeLabel = Core.formatSessionModeLabel(session.mode);
  if (modeLabel) {
    const modeTag = document.createElement("span");
    modeTag.className = "session-mode-tag";
    modeTag.textContent = modeLabel;
    titleRow.appendChild(modeTag);
  }

  if (Core.isOfflineSession(session)) {
    const offlineTag = document.createElement("span");
    offlineTag.className = "session-offline-tag";
    offlineTag.textContent = "Offline";
    titleRow.appendChild(offlineTag);
  }

  const timeEl = document.createElement("span");
  timeEl.className = "session-time tabular-nums";
  timeEl.textContent = formatSessionStartTime(session);

  main.appendChild(titleRow);
  main.appendChild(timeEl);

  const noteText = Core.normalizeSessionNote(session.note).trim();
  if (noteText.length > 0) {
    const noteEl = document.createElement("p");
    noteEl.className = "session-note";
    noteEl.textContent = noteText;
    main.appendChild(noteEl);
  }

  const right = document.createElement("div");
  right.className = "session-right";

  const durationEl = document.createElement("span");
  durationEl.className = "session-duration tabular-nums";
  durationEl.textContent = Core.fmtSessionDur(session.durationSeconds);

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "icon-btn icon-btn-sm session-action-btn";
  editBtn.setAttribute(
    "aria-label",
    "Edit " + session.label + " session (" + durationEl.textContent + ")"
  );
  editBtn.appendChild(createPencilIcon());
  editBtn.addEventListener("click", function () {
    openSessionDialog(session);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "icon-btn icon-btn-sm icon-btn-delete session-delete-btn";
  deleteBtn.setAttribute(
    "aria-label",
    "Delete " + session.label + " session (" + durationEl.textContent + ")"
  );
  deleteBtn.appendChild(createTrashIcon());
  deleteBtn.addEventListener("click", function () {
    deleteSession(session.id);
  });

  right.appendChild(durationEl);
  right.appendChild(editBtn);
  right.appendChild(deleteBtn);

  row.appendChild(main);
  row.appendChild(right);
  return row;
}

function renderTodayAndStreak() {
  const now = new Date();
  const todayString = getLocalDateString(now);
  const todaySessions = getSessionsForDate(todayString);
  const loggedSeconds = Core.calculateTotalSeconds(todaySessions);
  const totalFormatted = Core.fmtHours(loggedSeconds);

  const streakDays = Core.calculateStreak(state.sessions, state.goalMinutes);
  const hasStreak = streakDays >= 1;
  const streakLabel = streakDays + "d streak";

  elements.sidebarStreak.hidden = !hasStreak;
  elements.sidebarFooter.hidden = !hasStreak;
  elements.sidebarStreakText.textContent = hasStreak ? streakLabel : "";

  const friendlyDate = formatFriendlyDate(now);
  elements.panelTodayDate.textContent = hasStreak
    ? friendlyDate + " · " + streakLabel
    : friendlyDate;
  elements.panelTodayTotal.textContent = totalFormatted;

  const todaySplit = Core.calculateTimedOfflineSplit(todaySessions);
  const todaySplitText = Core.formatTimedOfflineSplit(
    todaySplit.timedSeconds,
    todaySplit.offlineSeconds
  );
  elements.panelTodaySplit.textContent = todaySplitText;
  elements.panelTodaySplit.hidden = !todaySplit.hasOffline;

  elements.panelSessionsList.textContent = "";
  const hasTodaySessions = todaySessions.length > 0;
  elements.panelTodayEmpty.hidden = hasTodaySessions;
  elements.panelSessionsList.hidden = !hasTodaySessions;
  elements.panelShareTicketButton.hidden = !hasTodaySessions;
  elements.panelLogSessionFooterBtn.hidden = false;
  if (hasTodaySessions) {
    for (let i = 0; i < todaySessions.length; i += 1) {
      elements.panelSessionsList.appendChild(createSessionRowElement(todaySessions[i]));
    }
  }
}

function renderKpiCards() {
  const countdown = Core.getExamCountdown(state.exam);
  if (countdown) {
    if (countdown.status === "upcoming") {
      elements.kpiExamValue.textContent = countdown.daysRemaining + "d";
    } else if (countdown.status === "today") {
      elements.kpiExamValue.textContent = "Today";
    } else {
      elements.kpiExamValue.textContent = "Done";
    }
    elements.kpiExamSub.textContent = formatTargetDateReadable(countdown.date);
  } else {
    elements.kpiExamValue.textContent = "—";
    elements.kpiExamSub.textContent = "No exam set";
  }

  const dateStrings = getLastSevenDateStrings();
  const totalsByDate = Core.groupSecondsByDate(state.sessions);
  let weekTotalSeconds = 0;
  for (let i = 0; i < dateStrings.length; i += 1) {
    weekTotalSeconds += totalsByDate[dateStrings[i]] || 0;
  }
  const weekSessionCount = Core.countSessionsInDates(state.sessions, dateStrings);
  const averageSeconds = Math.round(weekTotalSeconds / 7);
  const streakDays = Core.calculateStreak(state.sessions, state.goalMinutes);
  const bestStreak = Core.calculateBestStreak(state.sessions, state.goalMinutes);

  const weekSplit = Core.calculateTimedOfflineSplit(state.sessions, dateStrings);
  const weekSplitText = Core.formatTimedOfflineSplit(
    weekSplit.timedSeconds,
    weekSplit.offlineSeconds
  );

  elements.statWeekTotal.textContent = Core.fmtHours(weekTotalSeconds);
  elements.statWeekSessions.textContent = weekSplit.hasOffline
    ? weekSplitText
    : formatSessionCount(weekSessionCount);
  elements.statWeekAverage.textContent = Core.fmtHours(averageSeconds);
  elements.statWeekGoal.textContent = "Goal " + Core.fmtHours(state.goalMinutes * 60);
  elements.statStreak.textContent = streakDays + "d";
  elements.statBestStreak.textContent = "Best " + bestStreak + "d";
}

function renderHeatmap() {
  const gridData = Core.buildHeatmapGrid(state.sessions, new Date(), HEATMAP_WEEKS);
  elements.heatmapContainer.textContent = "";

  // Find today's readout as quiet default.
  state.heatmapDefaultReadout = "";
  for (let w = 0; w < gridData.weeks.length; w += 1) {
    for (let d = 0; d < gridData.weeks[w].length; d += 1) {
      if (gridData.weeks[w][d].isToday) {
        state.heatmapDefaultReadout = gridData.weeks[w][d].readout;
      }
    }
  }
  elements.heatmapReadout.textContent = state.heatmapPinnedReadout || state.heatmapDefaultReadout;

  // Unified CSS Grid aligns month labels to week columns and M / W / F to weekday rows.
  const layout = document.createElement("div");
  layout.className = "heatmap-layout";
  layout.style.setProperty("--heatmap-weeks", String(gridData.weeks.length));

  const daySpacer = document.createElement("div");
  daySpacer.className = "heatmap-day-spacer";
  daySpacer.setAttribute("aria-hidden", "true");

  const dayCol = document.createElement("div");
  dayCol.className = "heatmap-day-col";
  const labelNames = ["M", "", "W", "", "F", "", ""];
  for (let d = 0; d < 7; d += 1) {
    const dl = document.createElement("span");
    dl.className = "heatmap-day-label";
    dl.textContent = labelNames[d];
    dayCol.appendChild(dl);
  }

  // Month labels row shares the exact column tracks as .heatmap-grid.
  const monthsRow = document.createElement("div");
  monthsRow.className = "heatmap-months-row";
  for (let i = 0; i < gridData.monthLabels.length; i += 1) {
    const ml = gridData.monthLabels[i];
    // Skip a label starting on the final column so it does not clip off the right edge.
    if (ml.col >= gridData.weeks.length - 1) {
      continue;
    }
    const span = document.createElement("span");
    span.className = "heatmap-month-label";
    span.textContent = ml.text;
    span.style.gridColumn = String(ml.col + 1);
    monthsRow.appendChild(span);
  }

  const grid = document.createElement("div");
  grid.className = "heatmap-grid";
  grid.setAttribute("role", "grid");
  grid.setAttribute("aria-label", gridData.weeks.length + "-week study consistency heatmap");

  for (let w = 0; w < gridData.weeks.length; w += 1) {
    const weekCol = document.createElement("div");
    weekCol.className = "heatmap-week";

    for (let d = 0; d < 7; d += 1) {
      const cell = gridData.weeks[w][d];
      const cellBtn = document.createElement("button");
      cellBtn.type = "button";
      let classes = "heat-cell heat-level-" + cell.level;
      if (cell.isToday) {
        classes += " is-today";
      }
      if (cell.isFuture) {
        classes += " is-future";
      }
      cellBtn.className = classes;
      cellBtn.setAttribute("data-date", cell.date);
      cellBtn.setAttribute("data-level", String(cell.level));
      if (!cell.isFuture) {
        cellBtn.setAttribute("title", cell.readout);
        cellBtn.setAttribute("aria-label", cell.readout);
        cellBtn.addEventListener("mouseenter", function () {
          elements.heatmapReadout.textContent = cell.readout;
        });
        cellBtn.addEventListener("mouseleave", function () {
          elements.heatmapReadout.textContent = state.heatmapPinnedReadout || state.heatmapDefaultReadout;
        });
        cellBtn.addEventListener("focus", function () {
          elements.heatmapReadout.textContent = cell.readout;
        });
        cellBtn.addEventListener("blur", function () {
          elements.heatmapReadout.textContent = state.heatmapPinnedReadout || state.heatmapDefaultReadout;
        });
        cellBtn.addEventListener("click", function () {
          state.heatmapPinnedReadout = cell.readout;
          elements.heatmapReadout.textContent = cell.readout;
        });
      } else {
        cellBtn.tabIndex = -1;
        cellBtn.setAttribute("aria-hidden", "true");
      }

      weekCol.appendChild(cellBtn);
    }

    grid.appendChild(weekCol);
  }

  layout.appendChild(daySpacer);
  layout.appendChild(monthsRow);
  layout.appendChild(dayCol);
  layout.appendChild(grid);
  elements.heatmapContainer.appendChild(layout);

  // Scroll to newest weeks on narrow viewports so Today is visible immediately.
  window.requestAnimationFrame(function () {
    elements.heatmapScroll.scrollLeft = elements.heatmapScroll.scrollWidth;
  });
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

    const nameWrap = document.createElement("div");
    nameWrap.className = "subject-name-wrap";

    nameWrap.appendChild(createSubjectDot(entry.label));

    const nameEl = document.createElement("span");
    nameEl.className = "subject-name";
    nameEl.textContent = entry.label;
    nameWrap.appendChild(nameEl);

    if (entry.isBehind) {
      const behindEl = document.createElement("span");
      behindEl.className = "subject-behind-tag";
      behindEl.textContent = "· Behind";
      nameWrap.appendChild(behindEl);
    } else if (entry.isComplete) {
      const doneEl = document.createElement("span");
      doneEl.className = "subject-done-tag";
      doneEl.textContent = "· Done";
      nameWrap.appendChild(doneEl);
    }

    const valueEl = document.createElement("span");
    valueEl.className = "subject-value tabular-nums";
    if (entry.hasTarget) {
      const loggedStr = Core.fmtHourValue(entry.loggedSeconds);
      const targetStr = Core.fmtHours(entry.targetSeconds);
      const strong = document.createElement("strong");
      strong.textContent = loggedStr;
      valueEl.appendChild(strong);
      valueEl.appendChild(document.createTextNode(" / " + targetStr));
    } else {
      valueEl.textContent = Core.fmtHours(entry.loggedSeconds);
    }

    meta.appendChild(nameWrap);
    meta.appendChild(valueEl);

    const track = document.createElement("div");
    track.className = "subject-track";
    const fill = document.createElement("div");
    const widthPercent = entry.hasTarget
      ? entry.progressPercent
      : Math.max(2, Math.round((entry.loggedSeconds / maxUntargetedSeconds) * 100));
    fill.className = entry.hasTarget
      ? entry.isBehind
        ? "subject-fill is-targeted is-behind"
        : "subject-fill is-targeted"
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
    elements.sessionModesLegend.textContent = "";
    elements.sessionModesPanel.hidden = true;
    return;
  }

  elements.sessionModesBar.textContent = "";
  elements.sessionModesLegend.textContent = "";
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

    const legendItem = document.createElement("span");
    legendItem.className = "mode-legend-item";

    const dot = document.createElement("span");
    dot.className = "mode-legend-dot is-" + entry.mode;

    const name = document.createElement("span");
    name.className = "mode-legend-name";
    name.textContent = entry.label;

    const stat = document.createElement("span");
    stat.className = "tabular-nums";
    stat.textContent = entry.percent + "% · " + Core.fmtHours(entry.seconds);

    legendItem.appendChild(dot);
    legendItem.appendChild(name);
    legendItem.appendChild(stat);
    elements.sessionModesLegend.appendChild(legendItem);

    ariaParts.push(entry.label + " " + entry.percent + " percent");
  }

  elements.sessionModesBar.setAttribute("aria-label", "Study balance: " + ariaParts.join(", "));
  elements.sessionModesPanel.hidden = false;
}

function renderWeeklyChart() {
  const dateStrings = getLastSevenDateStrings();
  const totalsByDate = Core.groupSecondsByDate(state.sessions);
  const goalSeconds = state.goalMinutes * 60;
  const goalLabel = "Goal " + Core.fmtHours(goalSeconds);

  let maxSeconds = 0;
  const entries = [];
  for (let i = 0; i < dateStrings.length; i += 1) {
    const dateString = dateStrings[i];
    const seconds = totalsByDate[dateString] || 0;
    const isToday = i === dateStrings.length - 1;
    entries.push({
      dateString: dateString,
      seconds: seconds,
      isToday: isToday,
      labelInfo: getChartDayLabel(dateString, isToday),
    });
    if (seconds > maxSeconds) {
      maxSeconds = seconds;
    }
  }

  elements.chartGoalNote.textContent = goalLabel;
  elements.weeklyEmptyNote.hidden = maxSeconds > 0;

  const containerWidth = Math.max(280, Math.round(elements.weeklyChartContainer.clientWidth || 320));
  const chartHeight = containerWidth >= 560 ? 224 : 188;
  const padTop = 24;
  const padBottom = 46;
  const padSide = 4;
  const plotWidth = containerWidth - padSide * 2;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = plotWidth / 7;
  const barWidth = Math.min(48, Math.max(20, Math.round(slotWidth * 0.56)));
  const baselineY = padTop + plotHeight;
  const scaleMax = Math.max(maxSeconds, goalSeconds, 60);

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "weekly-chart-svg");
  svg.setAttribute("viewBox", "0 0 " + containerWidth + " " + chartHeight);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Daily trend over the last 7 days");

  const baseLine = document.createElementNS(SVG_NS, "line");
  baseLine.setAttribute("class", "chart-grid-line");
  baseLine.setAttribute("x1", String(padSide));
  baseLine.setAttribute("y1", String(baselineY));
  baseLine.setAttribute("x2", String(containerWidth - padSide));
  baseLine.setAttribute("y2", String(baselineY));
  svg.appendChild(baseLine);

  const goalY = baselineY - (goalSeconds / scaleMax) * plotHeight;
  if (goalY >= padTop - 4 && goalY < baselineY - 8) {
    const goalLine = document.createElementNS(SVG_NS, "line");
    goalLine.setAttribute("class", "chart-goal-line");
    goalLine.setAttribute("x1", String(padSide));
    goalLine.setAttribute("y1", String(goalY.toFixed(1)));
    goalLine.setAttribute("x2", String(containerWidth - padSide));
    goalLine.setAttribute("y2", String(goalY.toFixed(1)));
    svg.appendChild(goalLine);
  }

  let selectedTooltipText = "";

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const centerX = padSide + slotWidth * i + slotWidth / 2;
    const barX = centerX - barWidth / 2;
    const rawHeight = (entry.seconds / scaleMax) * plotHeight;
    const barHeight = entry.seconds > 0 ? Math.max(4, rawHeight) : 2;
    const barY = baselineY - barHeight;
    const readoutText = entry.labelInfo.fullDate + " — " + Core.fmtHours(entry.seconds);
    const isSelected = state.selectedChartDate === entry.dateString;
    if (isSelected) {
      selectedTooltipText = readoutText;
    }

    const group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("class", isSelected ? "chart-bar-group is-selected" : "chart-bar-group");
    group.setAttribute("tabindex", "0");
    group.setAttribute("role", "button");
    group.setAttribute("data-date", entry.dateString);
    group.setAttribute("aria-label", readoutText);

    const tooltip = document.createElementNS(SVG_NS, "title");
    tooltip.textContent = readoutText;
    group.appendChild(tooltip);

    // Full-slot transparent hit target so small/zero bars remain easy to tap on touch screens.
    const hitRect = document.createElementNS(SVG_NS, "rect");
    hitRect.setAttribute("class", "chart-bar-hit");
    hitRect.setAttribute("x", String((padSide + slotWidth * i).toFixed(1)));
    hitRect.setAttribute("y", String(padTop));
    hitRect.setAttribute("width", String(slotWidth.toFixed(1)));
    hitRect.setAttribute("height", String((plotHeight + 38).toFixed(1)));
    group.appendChild(hitRect);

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
    rect.setAttribute("rx", entry.seconds > 0 ? "5" : "1");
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
      valueText.textContent = Core.fmtHours(entry.seconds);
      group.appendChild(valueText);
    }

    const dayText = document.createElementNS(SVG_NS, "text");
    dayText.setAttribute("class", entry.isToday ? "chart-day-text is-today" : "chart-day-text");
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

    const showHoverTooltip = function () {
      elements.chartTooltip.textContent = readoutText;
      elements.chartTooltip.hidden = false;
    };
    const restoreTooltip = function () {
      if (selectedTooltipText) {
        elements.chartTooltip.textContent = selectedTooltipText;
        elements.chartTooltip.hidden = false;
      } else {
        elements.chartTooltip.textContent = "";
        elements.chartTooltip.hidden = true;
      }
    };
    const toggleSelectBar = function () {
      state.selectedChartDate =
        state.selectedChartDate === entry.dateString ? "" : entry.dateString;
      renderWeeklyChart();
    };

    group.addEventListener("mouseenter", showHoverTooltip);
    group.addEventListener("mouseleave", restoreTooltip);
    group.addEventListener("focus", showHoverTooltip);
    group.addEventListener("blur", restoreTooltip);
    group.addEventListener("click", toggleSelectBar);
    group.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleSelectBar();
      }
    });

    svg.appendChild(group);
  }

  if (selectedTooltipText) {
    elements.chartTooltip.textContent = selectedTooltipText;
    elements.chartTooltip.hidden = false;
  } else {
    elements.chartTooltip.textContent = "";
    elements.chartTooltip.hidden = true;
  }

  elements.weeklyChartContainer.textContent = "";
  elements.weeklyChartContainer.appendChild(svg);
}

function getAllLogFilterSubjects() {
  const subjects = state.labels.slice();
  for (let i = 0; i < state.sessions.length; i += 1) {
    const label = state.sessions[i].label;
    if (label && !Core.hasLabelCaseInsensitive(subjects, label)) {
      subjects.push(label);
    }
  }
  return subjects;
}

function renderStudyLog() {
  const subjects = getAllLogFilterSubjects();
  if (state.logFilterSubject !== "all" && subjects.indexOf(state.logFilterSubject) === -1) {
    state.logFilterSubject = "all";
  }

  elements.logFilterPills.textContent = "";
  const allPill = document.createElement("button");
  allPill.type = "button";
  allPill.className = "filter-pill";
  allPill.textContent = "All";
  allPill.setAttribute("aria-pressed", state.logFilterSubject === "all" ? "true" : "false");
  allPill.addEventListener("click", function () {
    state.logFilterSubject = "all";
    renderStudyLog();
  });
  elements.logFilterPills.appendChild(allPill);

  for (let i = 0; i < subjects.length; i += 1) {
    const subjectName = subjects[i];
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "filter-pill";
    pill.textContent = subjectName;
    pill.setAttribute("aria-pressed", state.logFilterSubject === subjectName ? "true" : "false");
    pill.addEventListener("click", function () {
      state.logFilterSubject = subjectName;
      renderStudyLog();
    });
    elements.logFilterPills.appendChild(pill);
  }

  const grouped = Core.groupSessionsForLog(state.sessions, {
    subject: state.logFilterSubject,
    referenceDate: new Date(),
  });

  elements.studyLogCount.textContent = formatSessionCount(grouped.totalMatchingCount);
  elements.studyLogGroups.textContent = "";

  if (grouped.groups.length === 0) {
    elements.studyLogEmpty.hidden = false;
    elements.studyLogEmpty.textContent =
      state.logFilterSubject === "all"
        ? "No sessions logged yet"
        : "No sessions for " + state.logFilterSubject;
    return;
  }

  elements.studyLogEmpty.hidden = true;

  for (let i = 0; i < grouped.groups.length; i += 1) {
    const group = grouped.groups[i];
    const section = document.createElement("div");
    section.className = "study-log-group";

    const header = document.createElement("div");
    header.className = "study-log-date-header";

    const dateLabel = document.createElement("span");
    dateLabel.className = "study-log-date-label";
    dateLabel.textContent = group.headerLabel;

    const meta = document.createElement("span");
    meta.className = "study-log-date-meta tabular-nums";
    meta.textContent = Core.fmtHours(group.totalSeconds) + " · " + formatSessionCount(group.sessionCount);

    header.appendChild(dateLabel);
    header.appendChild(meta);

    const list = document.createElement("ul");
    list.className = "session-list";
    for (let j = 0; j < group.sessions.length; j += 1) {
      list.appendChild(createSessionRowElement(group.sessions[j]));
    }

    section.appendChild(header);
    section.appendChild(list);
    elements.studyLogGroups.appendChild(section);
  }
}

function renderExamPace() {
  const pace = Core.calculateExamPaceProjection(state.sessions, state.exam, new Date());
  if (!pace) {
    elements.insightsExamPace.hidden = true;
    elements.insightsExamPaceText.textContent = "";
    return;
  }
  elements.insightsExamPaceText.textContent = pace.text;
  elements.insightsExamPace.hidden = false;
}

function renderInsights() {
  renderExamCountdown();
  const hasSessions = state.sessions.length > 0;

  elements.insightsEmptyCard.hidden = hasSessions;
  elements.insightsShareTicketButton.hidden = !hasSessions;
  elements.insightsKpiGrid.hidden = !hasSessions;
  elements.heatmapPanel.hidden = !hasSessions;
  elements.chartPanel.hidden = !hasSessions;
  elements.studyLogPanel.hidden = !hasSessions;

  if (!hasSessions) {
    elements.insightsExamPace.hidden = true;
    elements.subjectBreakdownPanel.hidden = true;
    elements.sessionModesPanel.hidden = true;

    const countdown = Core.getExamCountdown(state.exam);
    if (countdown) {
      let runwayText = "";
      if (countdown.status === "upcoming") {
        const dayWord = countdown.daysRemaining === 1 ? "day" : "days";
        runwayText = countdown.daysRemaining + " " + dayWord + " until " + countdown.name;
      } else if (countdown.status === "today") {
        runwayText = countdown.name + " is today";
      } else {
        runwayText = countdown.name + " · Target date passed";
      }
      elements.insightsEmptyExam.textContent = runwayText;
      elements.insightsEmptyExam.hidden = false;
    } else {
      elements.insightsEmptyExam.textContent = "";
      elements.insightsEmptyExam.hidden = true;
    }
    return;
  }

  renderKpiCards();
  renderExamPace();
  renderHeatmap();
  renderSubjectBreakdown();
  renderSessionModes();
  renderWeeklyChart();
  renderStudyLog();
}

function renderAll() {
  renderExamCountdown();
  renderExamSettings();
  renderLabels();
  renderTimerModeControls();
  renderModeSelector();
  renderTimerControls();
  renderTimerLive(Date.now());
  renderTodayAndStreak();
  if (state.currentView === "insights") {
    renderInsights();
  }
  syncGoalPickerInputs();
  renderThemeToggle();
  renderKeepAwakeToggle();
  renderSoundEnabledToggle();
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
  // Navigation
  for (let i = 0; i < elements.navButtons.length; i += 1) {
    elements.navButtons[i].addEventListener("click", function () {
      switchView(this.getAttribute("data-nav"));
    });
  }

  // Clickable exam countdown pills + Exam Presets button
  elements.focusExamCountdown.addEventListener("click", openPresetsDialog);
  elements.insightsExamCountdown.addEventListener("click", openPresetsDialog);
  elements.openPresetsButtonSettings.addEventListener("click", openPresetsDialog);

  // Desktop Today rail links
  elements.panelGoalRatioButton.addEventListener("click", function () {
    switchView("settings");
    window.requestAnimationFrame(function () {
      elements.goalHoursInput.focus();
      elements.goalHoursInput.select();
    });
  });

  elements.viewFullLogButton.addEventListener("click", function () {
    switchView("insights", { scrollToStudyLog: true });
  });

  // Manual (offline) session entry triggers
  elements.panelLogSessionFooterBtn.addEventListener("click", function () {
    openSessionDialog(null);
  });
  elements.logSessionButton.addEventListener("click", function () {
    openSessionDialog(null);
  });
  elements.insightsEmptyLogBtn.addEventListener("click", function () {
    openSessionDialog(null);
  });
  elements.insightsEmptyStartBtn.addEventListener("click", function () {
    switchView("focus");
  });

  // Study Ticket triggers
  elements.insightsShareTicketButton.addEventListener("click", openStudyTicketDialog);
  elements.panelShareTicketButton.addEventListener("click", openStudyTicketDialog);

  // Timer mode segmented toggle (Stopwatch | Study Block)
  for (let i = 0; i < elements.timerModeButtons.length; i += 1) {
    elements.timerModeButtons[i].addEventListener("click", function () {
      setTimerMode(this.getAttribute("data-timer-mode"));
    });
  }

  // Interactive Study Block duration trigger inside the timer ring
  elements.timerDisplay.addEventListener("click", function () {
    if (state.activeSession !== null || getActiveTimerMode() !== "countdown") {
      return;
    }
    openDurationDialog();
  });

  // Study Block duration picker modal
  elements.durationCloseButton.addEventListener("click", closeDurationDialog);
  elements.durationBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.durationBackdrop) {
      closeDurationDialog();
    }
  });
  for (let i = 0; i < elements.durationPresetButtons.length; i += 1) {
    elements.durationPresetButtons[i].addEventListener("click", function () {
      setCountdownPreset(this.getAttribute("data-countdown-preset"));
    });
  }
  elements.customDurationForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const parsed = Core.normalizeStudyBlockMinutes(elements.customBlockMinutes.value);
    if (!parsed.valid) {
      setFeedback(elements.customDurationFeedback, parsed.error, "error");
      return;
    }
    setCountdownPreset(parsed.minutes);
  });

  // First-time onboarding events
  elements.onboardingSkipButton.addEventListener("click", skipOnboarding);
  for (let i = 0; i < elements.obThemeButtons.length; i += 1) {
    elements.obThemeButtons[i].addEventListener("click", function () {
      const choice = this.getAttribute("data-ob-theme");
      state.onboarding.theme = choice;
      applyThemePreference(choice);
      renderOnboardingThemeTiles();
    });
  }
  elements.obStep1Next.addEventListener("click", function () {
    setOnboardingStep(2);
  });
  elements.obCustomExamInput.addEventListener("input", function () {
    state.onboarding.customExamName = elements.obCustomExamInput.value;
    setFeedback(elements.obStep2Feedback, "", "");
  });
  elements.obExamDateInput.addEventListener("change", function () {
    state.onboarding.examDate = elements.obExamDateInput.value;
    setFeedback(elements.obStep2Feedback, "", "");
  });
  elements.obStep2Back.addEventListener("click", function () {
    setOnboardingStep(1);
  });
  elements.obStep2Next.addEventListener("click", function () {
    if (
      state.onboarding.examPresetId === "custom" &&
      state.onboarding.customExamName.trim().length === 0
    ) {
      setFeedback(elements.obStep2Feedback, "Enter an exam name or pick a preset.", "error");
      return;
    }
    setFeedback(elements.obStep2Feedback, "", "");
    setOnboardingStep(3);
  });
  elements.obAddSubjectForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const trimmed = elements.obSubjectInput.value.trim();
    if (trimmed.length === 0) {
      setFeedback(elements.obStep3Feedback, "Enter a subject name.", "error");
      return;
    }
    if (Core.hasLabelCaseInsensitive(state.onboarding.subjects, trimmed)) {
      setFeedback(elements.obStep3Feedback, "That subject is already listed.", "error");
      return;
    }
    state.onboarding.subjects.push(trimmed);
    state.onboarding.selectedSubjects.push(trimmed);
    state.onboarding.subjectsCustomized = true;
    elements.obSubjectInput.value = "";
    setFeedback(elements.obStep3Feedback, "", "");
    renderOnboardingSubjects();
  });
  for (let i = 0; i < elements.obGoalButtons.length; i += 1) {
    elements.obGoalButtons[i].addEventListener("click", function () {
      const choice = this.getAttribute("data-ob-goal");
      state.onboarding.goalChoice = choice;
      setFeedback(elements.obStep3Feedback, "", "");
      renderOnboardingGoalControls();
      if (choice === "custom") {
        elements.obGoalHours.focus();
      }
    });
  }
  elements.obStep3Back.addEventListener("click", function () {
    setOnboardingStep(2);
  });
  elements.obFinishButton.addEventListener("click", finishOnboarding);
  elements.obStep4Back.addEventListener("click", function () {
    setOnboardingStep(3);
  });
  elements.obContinueBrowserButton.addEventListener("click", completeOnboardingToFocus);
  elements.obInstallAppButton.addEventListener("click", function () {
    if (!state.deferredInstallPrompt) {
      return;
    }
    const promptEvent = state.deferredInstallPrompt;
    state.deferredInstallPrompt = null;
    promptEvent.prompt();
    Promise.resolve(promptEvent.userChoice)
      .then(function (choiceResult) {
        if (choiceResult && choiceResult.outcome === "accepted") {
          markAppInstalled();
          completeOnboardingToFocus();
        } else {
          renderInstallSection();
          renderOnboardingInstallStep();
        }
      })
      .catch(function () {
        renderInstallSection();
        renderOnboardingInstallStep();
      });
  });

  // Primary, Finish, and Discard timer controls
  elements.primaryTimerButton.addEventListener("click", toggleStartPauseResume);
  elements.finishTimerButton.addEventListener("click", function () {
    finishSession({ completedBlock: false });
  });
  for (let i = 0; i < elements.stampBreakButtons.length; i += 1) {
    elements.stampBreakButtons[i].addEventListener("click", function () {
      startBreak(this.getAttribute("data-break-minutes"));
    });
  }
  elements.keepGoingButton.addEventListener("click", keepGoingFromBlockComplete);
  elements.blockCompleteUndoButton.addEventListener("click", undoBlockComplete);
  elements.blockCompleteDoneButton.addEventListener("click", dismissBlockComplete);
  elements.skipBreakButton.addEventListener("click", function () {
    finishBreak(false);
  });
  elements.discardTimerButton.addEventListener("click", function () {
    if (state.activeSession === null) {
      return;
    }
    const elapsedSeconds = Math.floor(Core.getElapsedMilliseconds(state.activeSession, Date.now()) / 1000);
    openConfirmDialog({
      title: "Discard session",
      message: "Discard " + state.activeSession.label + " (" + Core.fmtSessionDur(elapsedSeconds) + ")?",
      confirmLabel: "Discard",
      destructive: true,
      onConfirm: discardSession,
    });
  });

  // Session mode pill (Learn | Revise | Practice)
  for (let i = 0; i < elements.modeButtons.length; i += 1) {
    elements.modeButtons[i].addEventListener("click", function () {
      toggleSessionMode(this.getAttribute("data-mode"));
    });
  }

  // Session note input
  elements.sessionNoteInput.addEventListener("input", handleSessionNoteInput);
  elements.sessionNoteInput.addEventListener("blur", persistActiveNoteNow);

  // Toast Undo
  elements.toastUndoButton.addEventListener("click", function () {
    const callback = state.toastOnUndo;
    hideToast();
    if (typeof callback === "function") {
      callback();
    }
  });

  // Inline quick-add subject on Focus view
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
      renderTimerLive(Date.now());
    }
  });

  elements.inlineLabelInput.addEventListener("input", function () {
    if (elements.inlineLabelFeedback.textContent.length > 0) {
      setFeedback(elements.inlineLabelFeedback, "", "");
    }
  });

  // Settings: Apple-style HH : MM daily goal picker
  const onGoalPickerKeydown = function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitGoalFromPicker();
      event.target.blur();
    }
  };
  elements.goalHoursInput.addEventListener("change", commitGoalFromPicker);
  elements.goalMinutesInput.addEventListener("change", commitGoalFromPicker);
  elements.goalHoursInput.addEventListener("keydown", onGoalPickerKeydown);
  elements.goalMinutesInput.addEventListener("keydown", onGoalPickerKeydown);

  // Settings: Appearance
  for (let i = 0; i < elements.themeButtons.length; i += 1) {
    elements.themeButtons[i].addEventListener("click", function () {
      applyThemePreference(this.getAttribute("data-theme-choice"));
    });
  }

  // Settings: Keep screen on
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

  // Settings: Completion sound
  elements.soundEnabledToggle.addEventListener("click", function () {
    state.soundEnabled = !state.soundEnabled;
    saveSoundEnabled(state.soundEnabled);
    renderSoundEnabledToggle();
    if (state.soundEnabled) {
      playBlockCompleteChime();
    }
  });

  // Settings: Target Exam
  elements.examNameInput.addEventListener("input", updateExamFromInputs);
  elements.examDateInput.addEventListener("change", updateExamFromInputs);
  elements.examNameInput.addEventListener("blur", handleExamInputsBlur);
  elements.examDateInput.addEventListener("blur", handleExamInputsBlur);
  elements.examClearButton.addEventListener("click", clearExam);

  // Settings: Subjects add form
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

  // Settings install button & dismiss controls
  elements.installAppButton.addEventListener("click", function () {
    if (!state.deferredInstallPrompt) {
      return;
    }
    const promptEvent = state.deferredInstallPrompt;
    state.deferredInstallPrompt = null;
    promptEvent.prompt();
    Promise.resolve(promptEvent.userChoice)
      .then(function (choiceResult) {
        if (choiceResult && choiceResult.outcome === "accepted") {
          markAppInstalled();
        }
      })
      .catch(function () {})
      .finally(renderInstallSection);
  });

  elements.dismissInstallButton.addEventListener("click", function () {
    state.installDismissed = true;
    renderInstallSection();
  });

  elements.dismissIosHintButton.addEventListener("click", function () {
    state.iosHintDismissed = true;
    renderInstallSection();
  });

  // Backup export/import
  elements.exportButton.addEventListener("click", exportBackupJson);
  elements.importButton.addEventListener("click", function () {
    elements.importFileInput.click();
  });
  elements.importFileInput.addEventListener("change", handleImportFileChange);

  // Exam Presets dialog
  elements.presetsCloseButton.addEventListener("click", closePresetsDialog);
  elements.presetsBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.presetsBackdrop) {
      closePresetsDialog();
    }
  });

  elements.customPresetBack.addEventListener("click", function () {
    elements.customPresetForm.hidden = true;
    elements.presetsGrid.hidden = false;
  });

  elements.customPresetForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const name = elements.customExamName.value.trim();
    const date = elements.customExamDate.value.trim();
    const goalHours = Number(elements.customExamGoal.value);
    const rawSubjects = elements.customExamSubjects.value
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });

    if (name.length === 0) {
      setFeedback(elements.customPresetFeedback, "Enter an exam name.", "error");
      return;
    }
    if (!Core.isValidDateString(date)) {
      setFeedback(elements.customPresetFeedback, "Choose a valid target date.", "error");
      return;
    }
    if (!Number.isFinite(goalHours) || goalHours <= 0 || goalHours > 16) {
      setFeedback(elements.customPresetFeedback, "Daily goal must be between 0.5 and 16 hours.", "error");
      return;
    }

    applyExamPreset({
      name: name,
      date: date,
      goalMinutes: Math.round(goalHours * 60),
      subjects: rawSubjects,
    });
  });

  // Shortcuts dialog
  elements.openShortcutsButton.addEventListener("click", openShortcutsDialog);
  elements.shortcutsCloseButton.addEventListener("click", closeShortcutsDialog);
  elements.shortcutsBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.shortcutsBackdrop) {
      closeShortcutsDialog();
    }
  });

  // Manual Session Entry & Edit dialog
  elements.sessionDialogCloseButton.addEventListener("click", closeSessionDialog);
  elements.manualSessionCancelButton.addEventListener("click", closeSessionDialog);
  elements.sessionDialogBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.sessionDialogBackdrop) {
      closeSessionDialog();
    }
  });
  elements.manualSessionForm.addEventListener("submit", submitManualSessionForm);
  elements.manualSessionMinutes.addEventListener("input", renderManualDurationChips);
  for (let i = 0; i < elements.manualDurationChips.length; i += 1) {
    elements.manualDurationChips[i].addEventListener("click", function () {
      elements.manualSessionMinutes.value = this.getAttribute("data-manual-duration");
      renderManualDurationChips();
      setFeedback(elements.manualSessionFeedback, "", "");
    });
  }
  for (let i = 0; i < elements.manualModeButtons.length; i += 1) {
    elements.manualModeButtons[i].addEventListener("click", function () {
      const choice = Core.normalizeSessionMode(this.getAttribute("data-manual-mode"));
      state.manualSessionMode = state.manualSessionMode === choice ? null : choice;
      renderManualSessionMode();
    });
  }

  // Daily Study Ticket preview dialog
  elements.ticketCloseButton.addEventListener("click", closeStudyTicketDialog);
  elements.ticketBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.ticketBackdrop) {
      closeStudyTicketDialog();
    }
  });
  for (let i = 0; i < elements.ticketThemeButtons.length; i += 1) {
    elements.ticketThemeButtons[i].addEventListener("click", function () {
      state.ticketTheme = this.getAttribute("data-ticket-theme") === "light" ? "light" : "dark";
      setFeedback(elements.ticketFeedback, "", "");
      generateAndPreviewTicket().catch(function () {
        setFeedback(elements.ticketFeedback, "Could not render ticket preview.", "error");
      });
    });
  }
  elements.ticketDownloadButton.addEventListener("click", downloadStudyTicket);
  elements.ticketCopyButton.addEventListener("click", function () {
    copyStudyTicketImage();
  });

  // Confirm dialog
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

  // Keyboard shortcuts
  document.addEventListener("keydown", function (event) {
    resetImmersiveTimer();

    if (event.key === "Escape") {
      if (!elements.onboardingBackdrop.hidden) {
        return;
      }
      if (!elements.ticketBackdrop.hidden) {
        event.preventDefault();
        closeStudyTicketDialog();
        return;
      }
      if (!elements.sessionDialogBackdrop.hidden) {
        event.preventDefault();
        closeSessionDialog();
        return;
      }
      if (!elements.durationBackdrop.hidden) {
        event.preventDefault();
        closeDurationDialog();
        return;
      }
      if (!elements.presetsBackdrop.hidden) {
        event.preventDefault();
        closePresetsDialog();
        return;
      }
      if (!elements.shortcutsBackdrop.hidden) {
        event.preventDefault();
        closeShortcutsDialog();
        return;
      }
      if (!elements.confirmBackdrop.hidden) {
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

    if (isAnyDialogOpen() || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }

    if (isTypingInFormField(event.target)) {
      return;
    }

    if (event.key === "?") {
      event.preventDefault();
      openShortcutsDialog();
    } else if (event.code === "Space" && state.currentView === "focus") {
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
        finishSession({ completedBlock: false });
      }
    } else if (event.key === "l" || event.key === "L") {
      event.preventDefault();
      focusLabelSelector();
    }
  });

  document.addEventListener("pointermove", resetImmersiveTimer, { passive: true });
  document.addEventListener("pointerdown", resetImmersiveTimer, { passive: true });
  document.addEventListener("touchstart", resetImmersiveTimer, { passive: true });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      clearCompletionTimeout();
      const todayKey = getLocalDateString(new Date());
      if (todayKey !== state.lastKnownDateKey) {
        state.lastKnownDateKey = todayKey;
        invalidateTodayLoggedCache();
        scheduleMidnightRefresh();
      }
      renderAll();
      requestWakeLock();
      if (
        (state.activeSession !== null && state.activeSession.status === "running") ||
        state.breakSession !== null
      ) {
        startAnimationLoop();
      }
    } else {
      stopAnimationLoop();
      scheduleCompletionTimeout(Date.now());
    }
  });

  window.addEventListener("resize", function () {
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
  state.themePreference = loadThemePreference();
  updateThemeColorMeta();

  let hydrated = null;
  try {
    hydrated = await storageClient.init();
  } catch (error) {
    console.warn("Storage init failed:", error);
    hydrated = {
      backend: "localstorage",
      migrated: false,
      warnings: ["Browser storage is unavailable."],
      data: {
        labels: DEFAULT_LABELS.slice(),
        goalMinutes: DEFAULT_GOAL_MINUTES,
        sessions: [],
        activeSession: null,
        theme: state.themePreference,
        keepAwake: true,
        soundEnabled: true,
        exam: null,
        labelTargets: {},
        timerMode: "stopwatch",
        countdownMinutes: DEFAULT_COUNTDOWN_MINUTES,
        breakSession: null,
        onboardingCompleted: false,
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
  state.soundEnabled = Core.normalizeSoundEnabled(hydrated.data.soundEnabled);
  state.labels = hydrated.data.labels;
  state.goalMinutes = hydrated.data.goalMinutes;
  state.timerMode = Core.normalizeTimerMode(hydrated.data.timerMode);
  state.countdownMinutes = Core.normalizeCountdownMinutes(hydrated.data.countdownMinutes);
  state.exam = Core.normalizeExam(hydrated.data.exam);
  state.labelTargets = Core.normalizeLabelTargets(hydrated.data.labelTargets, state.labels);
  state.sessions = hydrated.data.sessions;
  invalidateTodayLoggedCache();
  state.lastKnownDateKey = getLocalDateString(new Date());
  state.activeSession = hydrated.data.activeSession;
  state.onboardingCompleted = Boolean(hydrated.data.onboardingCompleted);

  const restoredBreak = Core.normalizeBreakSession(hydrated.data.breakSession);
  if (restoredBreak !== null && state.activeSession === null) {
    const breakState = Core.getBreakCountdownState(restoredBreak, Date.now());
    if (breakState.isComplete) {
      state.breakSession = null;
      saveBreakSession(null);
    } else {
      state.breakSession = restoredBreak;
      state.timerMode = "countdown";
    }
  } else {
    state.breakSession = null;
    if (restoredBreak !== null) {
      saveBreakSession(null);
    }
  }

  const showOnboarding = Core.shouldShowOnboarding({
    onboardingCompleted: state.onboardingCompleted,
    sessions: state.sessions,
    hasLegacyData: Boolean(hydrated.data.hasLegacyData),
  });

  // Default fresh installs to Dark theme before displaying Step 1.
  if (showOnboarding) {
    const savedTheme = storageClient.getSavedTheme();
    const hasSavedTheme = savedTheme === "light" || savedTheme === "dark";
    if (!hasSavedTheme) {
      state.themePreference = "dark";
      document.documentElement.setAttribute("data-theme", "dark");
      updateThemeColorMeta();
    }
  }

  if (state.activeSession !== null) {
    state.selectedLabel = state.activeSession.label;
    state.selectedMode = state.activeSession.mode || null;
    state.sessionNoteDraft = state.activeSession.note || "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
    if (state.activeSession.timerMode === "countdown") {
      state.timerMode = "countdown";
    }
  } else {
    state.selectedLabel = state.labels[0];
    state.selectedMode = null;
    state.sessionNoteDraft = "";
    elements.sessionNoteInput.value = "";
  }

  elements.examNameInput.value = state.exam ? state.exam.name : "";
  elements.examDateInput.value = state.exam ? state.exam.date : "";
  syncGoalPickerInputs();

  const todayStats = getTodaySecondsWithLive(Date.now());
  state.wasGoalReached = todayStats.totalSeconds >= state.goalMinutes * 60;

  renderChronographTicks();
  setupEventListeners();
  renderStorageWarning();
  renderAll();
  registerServiceWorker();
  scheduleMidnightRefresh();

  if (showOnboarding) {
    openOnboarding();
  }

  const isRunningStudy = state.activeSession !== null && state.activeSession.status === "running";
  const isRunningBreak = state.breakSession !== null;
  if (isRunningStudy || isRunningBreak) {
    if (document.hidden) {
      scheduleCompletionTimeout(Date.now());
    } else {
      startAnimationLoop();
    }
    if (isRunningStudy) {
      requestWakeLock();
      resetImmersiveTimer();
    }
  }
}

init().catch(function (error) {
  console.warn("App initialization failed:", error);
});
