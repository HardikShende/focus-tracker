// ==========================================================================
// 1. Constants (pure logic delegated to core.js so tests exercise real code)
// ==========================================================================
const Core = window.DFTCore;
const Storage = window.DFTStorage;

const STORAGE_KEYS = Core.STORAGE_KEYS;
const DEFAULT_LABELS = Core.DEFAULT_LABELS;
const DEFAULT_GOAL_MINUTES = Core.DEFAULT_GOAL_MINUTES;
const DEFAULT_COUNTDOWN_MINUTES = Core.DEFAULT_COUNTDOWN_MINUTES;
const DEFAULT_TITLE = "Paperlamp";

const TOAST_UNDO_DURATION_MS = 6000;
const TOAST_INFO_DURATION_MS = 3000;
const IMMERSIVE_IDLE_DELAY_MS = 3000;
const HOURS_BAR_MAX = 20;
const NOTE_SAVE_DEBOUNCE_MS = 300;
const LOG_INITIAL_LIMIT = 15;
const LOG_PAGE_STEP = 20;

const SVG_NS = "http://www.w3.org/2000/svg";
const HEATMAP_WEEKS = Core.HEATMAP_WEEKS;

const elements = {
  storageWarning: document.getElementById("storage-warning"),
  memoryStorageBanner: document.getElementById("memory-storage-banner"),
  memoryExportButton: document.getElementById("memory-export-button"),
  memoryBannerDismiss: document.getElementById("memory-banner-dismiss"),
  navButtons: document.querySelectorAll("[data-nav]"),
  views: {
    map: document.getElementById("view-map"),
    focus: document.getElementById("view-focus"),
    syllabus: document.getElementById("view-syllabus"),
    insights: document.getElementById("view-insights"),
    settings: document.getElementById("view-settings"),
  },
  syllabusRoot: document.getElementById("syllabus-root"),
  mapRoot: document.getElementById("map-root"),

  // Top Navigation Bar

  // Focus view
  zenToggleButton: document.getElementById("zen-toggle-button"),
  zenExitPill: document.getElementById("zen-exit-pill"),
  clockSizeButton: document.getElementById("clock-size-button"),
  clockSizePopover: document.getElementById("clock-size-popover"),
  timerModeToggle: document.getElementById("timer-mode-toggle"),
  timerModeButtons: document.querySelectorAll("[data-timer-mode]"),
  subjectSelectorWrap: document.getElementById("subject-selector-wrap"),
  subjectSelectorButton: document.getElementById("subject-selector-button"),
  subjectSelectorLabel: document.getElementById("subject-selector-label"),
  subjectPopover: document.getElementById("subject-popover"),
  subjectPopoverList: document.getElementById("subject-popover-list"),
  openAddLabelButton: document.getElementById("open-add-label-button"),
  inlineAddLabelForm: document.getElementById("inline-add-label-form"),
  inlineLabelInput: document.getElementById("inline-label-input"),
  cancelAddLabelButton: document.getElementById("cancel-add-label-button"),
  inlineLabelFeedback: document.getElementById("inline-label-feedback"),
  timerRingShell: document.getElementById("timer-ring-shell"),
  timerProgressFill: document.getElementById("timer-progress-fill"),
  timerProgressOvertimeFill: document.getElementById("timer-progress-overtime-fill"),
  timerStatus: document.getElementById("timer-status"),
  timerStatusGroup: document.getElementById("timer-status-group"),
  timerStatusDot: document.getElementById("timer-status-dot"),
  timerStatusText: document.getElementById("timer-status-text"),
  timerContextSub: document.getElementById("timer-context-sub"),
  timerContextMode: document.getElementById("timer-context-mode"),
  timerDisplay: document.getElementById("timer-display"),
  timerRingMeta: document.getElementById("timer-ring-meta"),
  sequenceStepIndicator: document.getElementById("sequence-step-indicator"),
  sequenceBuilder: document.getElementById("sequence-builder"),
  sequencePresetButtons: document.querySelectorAll("[data-seq-preset]"),
  sequenceAutoPlanBtn: document.getElementById("sequence-auto-plan-btn"),
  minutesMinus: document.getElementById("minutes-minus"),
  minutesPlus: document.getElementById("minutes-plus"),
  pomodoroStudy: document.getElementById("pomodoro-study"),
  pomodoroBreak: document.getElementById("pomodoro-break"),
  pomodoroRounds: document.getElementById("pomodoro-rounds"),
  blockMinutes: document.getElementById("block-minutes"),
  blockTypeButtons: document.querySelectorAll("[data-block-type]"),
  pomodoroStrip: document.getElementById("pomodoro-strip"),
  pomodoroPresets: document.getElementById("pomodoro-presets"),
  pomodoroEdit: document.getElementById("pomodoro-edit"),
  roundEarlier: document.getElementById("round-earlier"),
  roundLater: document.getElementById("round-later"),
  roundRemove: document.getElementById("round-remove"),
  roundDone: document.getElementById("round-done"),
  todaySegments: document.getElementById("today-segments"),
  focusIntentRow: document.getElementById("focus-intent-row"),
  focusIntentDivider: document.getElementById("focus-intent-divider"),
  modeButtons: document.querySelectorAll("[data-mode]"),
  sessionNoteInput: document.getElementById("session-note-input"),
  modeSelector: document.getElementById("mode-selector"),
  sessionNoteWrap: document.querySelector(".session-note-wrap"),
  activeSessionNote: document.getElementById("active-session-note"),
  timerActions: document.getElementById("timer-actions"),
  primaryTimerButton: document.getElementById("primary-timer-button"),
  finishTimerButton: document.getElementById("finish-timer-button"),
  shareButton: document.getElementById("share-button"),
  shareBackdrop: document.getElementById("share-backdrop"),
  shareCloseButton: document.getElementById("share-close-button"),
  shareScopeGroup: document.getElementById("share-scope-group"),
  shareScopeButtons: document.querySelectorAll("[data-share-scope]"),
  sharePreview: document.getElementById("share-preview"),
  shareFeedback: document.getElementById("share-feedback"),
  shareSendButton: document.getElementById("share-send-button"),
  shareSaveButton: document.getElementById("share-save-button"),
  discardTimerButton: document.getElementById("discard-timer-button"),
  blockCompletePanel: document.getElementById("block-complete-panel"),
  manualTopicField: document.getElementById("manual-topic-field"),
  manualSessionTopic: document.getElementById("manual-session-topic"),
  stampTile: document.getElementById("stamp-tile"),
  stampMore: document.getElementById("stamp-more"),
  stampMemoryLine: document.getElementById("stamp-memory-line"),
  stampEyebrow: document.getElementById("stamp-eyebrow"),
  stampStreak: document.getElementById("stamp-streak"),
  stampSubjectDot: document.getElementById("stamp-subject-dot"),
  stampSubjectName: document.getElementById("stamp-subject-name"),
  stampModeBadge: document.getElementById("stamp-mode-badge"),
  stampModeButtons: document.querySelectorAll("[data-stamp-mode]"),
  stampNoteInput: document.getElementById("stamp-note-input"),
  stampConfidenceButtons: document.querySelectorAll("[data-confidence]"),
  stampDuration: document.getElementById("stamp-duration"),
  stampGoalRatio: document.getElementById("stamp-goal-ratio"),
  stampGoalFill: document.getElementById("stamp-goal-fill"),
  stampGoalOvertimeFill: document.getElementById("stamp-goal-overtime-fill"),
  stampBreakButtons: document.querySelectorAll("[data-break-minutes]"),
  stampReviseStatus: document.getElementById("stamp-revise-status"),
  stampReviseChips: document.querySelectorAll("[data-revise-days]"),
  keepGoingButton: document.getElementById("keep-going-button"),
  blockCompleteUndoButton: document.getElementById("block-complete-undo-button"),
  blockCompleteDoneButton: document.getElementById("block-complete-done-button"),
  breakActions: document.getElementById("break-actions"),
  skipBreakButton: document.getElementById("skip-break-button"),
  endSequenceButton: document.getElementById("end-sequence-button"),
  breakCompleteCue: document.getElementById("break-complete-cue"),

  // Desktop right Today rail
  panelGoalRatioButton: document.getElementById("panel-goal-ratio-button"),
  panelGoalBar: document.getElementById("panel-goal-bar"),
  panelGoalFill: document.getElementById("panel-goal-fill"),
  panelGoalOvertimeFill: document.getElementById("panel-goal-overtime-fill"),

  // Insights view
  insightsTabButtons: document.querySelectorAll("[data-insights-tab]"),
  insightsTabPanels: {
    overview: document.getElementById("insights-tab-overview"),
    revisions: document.getElementById("insights-tab-revisions"),
    log: document.getElementById("insights-tab-log"),
  },
  insightsEmptyCard: document.getElementById("insights-empty-card"),
  insightsEmptyExam: document.getElementById("insights-empty-exam"),
  insightsEmptyStartBtn: document.getElementById("insights-empty-start-btn"),
  insightsEmptyLogBtn: document.getElementById("insights-empty-log-btn"),
  coveragePanel: document.getElementById("coverage-panel"),
  coverageHeading: document.getElementById("coverage-heading"),
  coverageLine: document.getElementById("coverage-line"),
  coverageVerdict: document.getElementById("coverage-verdict"),
  coverageChart: document.getElementById("coverage-chart"),
  insightsKpiGrid: document.getElementById("insights-kpi-grid"),
  heatmapPanel: document.getElementById("heatmap-panel"),
  chartPanel: document.getElementById("chart-panel"),
  chartTooltip: document.getElementById("chart-tooltip"),
  logSessionButton: document.getElementById("log-session-button"),
  statWeekTotal: document.getElementById("stat-week-total"),
  statWeekSessions: document.getElementById("stat-week-sessions"),
  statWeekAverage: document.getElementById("stat-week-average"),
  sessionModesSummary: document.getElementById("session-modes-summary"),
  examName: document.getElementById("exam-name"),
  examDays: document.getElementById("exam-days"),
  planHours: document.getElementById("plan-hours"),
  planLine: document.getElementById("plan-line"),
  upscSetupRow: document.getElementById("upsc-setup-row"),
  upscSetupButton: document.getElementById("upsc-setup-button"),
  editSubjectsButton: document.getElementById("edit-subjects-button"),
  attentionPanel: document.getElementById("attention-panel"),
  attentionList: document.getElementById("attention-list"),
  dayDetail: document.getElementById("day-detail"),
  clockSizeSlider: document.getElementById("clock-size-slider"),
  topicSelectorLabel: document.getElementById("topic-selector-label"),
  topicOptions: document.getElementById("topic-options"),
  upNext: document.getElementById("up-next"),
  upNextList: document.getElementById("up-next-list"),
  statStreak: document.getElementById("stat-streak"),
  heatmapReadout: document.getElementById("heatmap-readout"),
  heatmapScroll: document.getElementById("heatmap-scroll"),
  heatmapContainer: document.getElementById("heatmap-container"),
  subjectBreakdownPanel: document.getElementById("subject-breakdown-panel"),
  subjectBreakdownList: document.getElementById("subject-breakdown-list"),
  sessionModesPanel: document.getElementById("session-modes-panel"),
  sessionModesBar: document.getElementById("session-modes-bar"),
  chartGoalNote: document.getElementById("chart-goal-note"),
  weeklyChartContainer: document.getElementById("weekly-chart-container"),
  weeklyEmptyNote: document.getElementById("weekly-empty-note"),
  logMockButton: document.getElementById("log-mock-button"),
  mockTestsEmpty: document.getElementById("mock-tests-empty"),
  mockTestsContent: document.getElementById("mock-tests-content"),
  mockStatLatest: document.getElementById("mock-stat-latest"),
  mockStatBest: document.getElementById("mock-stat-best"),
  mockStatAvg: document.getElementById("mock-stat-avg"),
  mockStatTrend: document.getElementById("mock-stat-trend"),
  mockChartWrap: document.getElementById("mock-chart-wrap"),
  mockChartTooltip: document.getElementById("mock-chart-tooltip"),
  mockChartCutoffNote: document.getElementById("mock-chart-cutoff-note"),
  mockChartContainer: document.getElementById("mock-chart-container"),
  mockTestsList: document.getElementById("mock-tests-list"),
  revisionQueueCounts: document.getElementById("revision-queue-counts"),
  addRevisionButton: document.getElementById("add-revision-button"),
  revisionQueueEmpty: document.getElementById("revision-queue-empty"),
  revisionQueueList: document.getElementById("revision-queue-list"),
  studyLogPanel: document.getElementById("study-log-panel"),
  studyLogCount: document.getElementById("study-log-count"),
  logSubjectFilter: document.getElementById("log-subject-filter"),
  logDateTrigger: document.getElementById("log-date-trigger"),
  logDateDisplay: document.getElementById("log-date-display"),
  logDateFilter: document.getElementById("log-date-filter"),
  logDateClear: document.getElementById("log-date-clear"),
  studyLogEmptyWrap: document.getElementById("study-log-empty-wrap"),
  studyLogEmpty: document.getElementById("study-log-empty"),
  studyLogClearDateEmpty: document.getElementById("study-log-clear-date-empty"),
  studyLogGroups: document.getElementById("study-log-groups"),
  studyLogPagination: document.getElementById("study-log-pagination"),
  studyLogShowMore: document.getElementById("study-log-show-more"),

  // Settings view
  goalHoursInput: document.getElementById("goal-hours-input"),
  goalMinutesInput: document.getElementById("goal-minutes-input"),
  goalFeedback: document.getElementById("goal-feedback"),
  themeButtons: document.querySelectorAll("[data-theme-choice]"),
  keepAwakeToggle: document.getElementById("keep-awake-toggle"),
  soundEnabledToggle: document.getElementById("sound-enabled-toggle"),
  reminderToggle: document.getElementById("reminder-toggle"),
  reminderTime: document.getElementById("reminder-time"),
  reminderHint: document.getElementById("reminder-hint"),
  reminderCalendar: document.getElementById("reminder-calendar"),
  examDateTrigger: document.getElementById("exam-date-trigger"),
  examDateDisplay: document.getElementById("exam-date-display"),
  examDateInput: document.getElementById("exam-date-input"),
  examFeedback: document.getElementById("exam-feedback"),
  settingsLabelsList: document.getElementById("settings-labels-list"),
  settingsAddLabelForm: document.getElementById("settings-add-label-form"),
  settingsLabelInput: document.getElementById("settings-label-input"),
  settingsLabelFeedback: document.getElementById("settings-label-feedback"),

  // Install prompt & deferred post-session banner
  installBanner: document.getElementById("install-banner"),
  installBannerButton: document.getElementById("install-banner-button"),
  installBannerDismiss: document.getElementById("install-banner-dismiss"),
  installBannerGuide: document.getElementById("install-banner-guide"),

  // Backup
  exportButton: document.getElementById("export-button"),
  exportCsvButton: document.getElementById("export-csv-button"),
  importButton: document.getElementById("import-button"),
  importFileInput: document.getElementById("import-file-input"),
  backupFeedback: document.getElementById("backup-feedback"),
  storageBackupStatus: document.getElementById("storage-backup-status"),

  // Toast
  toast: document.getElementById("toast"),
  toastMessage: document.getElementById("toast-message"),
  toastUndoButton: document.getElementById("toast-undo-button"),

  // Study Block duration picker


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
  manualSessionTime: document.getElementById("manual-session-time"),
  manualSessionMinutes: document.getElementById("manual-session-minutes"),
  manualSourceField: document.getElementById("manual-source-field"),
  manualSourceButtons: document.querySelectorAll("[data-manual-source]"),
  manualDurationChipsWrap: document.getElementById("manual-duration-chips"),
  manualDurationChips: document.querySelectorAll("[data-manual-duration]"),
  manualSessionLockNote: document.getElementById("manual-session-lock-note"),
  manualModeButtons: document.querySelectorAll("[data-manual-mode]"),
  manualConfidenceButtons: document.querySelectorAll("[data-manual-confidence]"),
  manualSessionNote: document.getElementById("manual-session-note"),
  manualSessionFeedback: document.getElementById("manual-session-feedback"),
  manualSessionCancelButton: document.getElementById("manual-session-cancel-button"),
  manualSessionSaveButton: document.getElementById("manual-session-save-button"),


  // Confirm dialog
  confirmBackdrop: document.getElementById("confirm-backdrop"),
  confirmTitle: document.getElementById("confirm-title"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmCancelButton: document.getElementById("confirm-cancel-button"),
  confirmOkButton: document.getElementById("confirm-ok-button"),

  // Mock Test dialog
  mockDialogBackdrop: document.getElementById("mock-dialog-backdrop"),
  mockDialogTitle: document.getElementById("mock-dialog-title"),
  mockDialogCloseButton: document.getElementById("mock-dialog-close-button"),
  mockTestForm: document.getElementById("mock-test-form"),
  mockTitleInput: document.getElementById("mock-title-input"),
  mockDateInput: document.getElementById("mock-date-input"),
  mockScoreInput: document.getElementById("mock-score-input"),
  mockMaxInput: document.getElementById("mock-max-input"),
  mockCutoffInput: document.getElementById("mock-cutoff-input"),
  mockAccuracyInput: document.getElementById("mock-accuracy-input"),
  mockNoteInput: document.getElementById("mock-note-input"),
  mockWeakField: document.getElementById("mock-weak-field"),
  mockWeakSelect: document.getElementById("mock-weak-select"),
  mockWeakList: document.getElementById("mock-weak-list"),
  mockWeakHint: document.getElementById("mock-weak-hint"),
  mockQueueDetails: document.getElementById("mock-queue-details"),
  mockQueueTopicInput: document.getElementById("mock-queue-topic-input"),
  mockQueueSubjectSelect: document.getElementById("mock-queue-subject-select"),
  mockFormFeedback: document.getElementById("mock-form-feedback"),
  mockCancelButton: document.getElementById("mock-cancel-button"),
  mockSaveButton: document.getElementById("mock-save-button"),

  // Revision dialog
  revisionDialogBackdrop: document.getElementById("revision-dialog-backdrop"),
  revisionDialogCloseButton: document.getElementById("revision-dialog-close-button"),
  revisionForm: document.getElementById("revision-form"),
  revisionSubjectSelect: document.getElementById("revision-subject-select"),
  revisionTopicInput: document.getElementById("revision-topic-input"),
  revisionDueInput: document.getElementById("revision-due-input"),
  revisionFormFeedback: document.getElementById("revision-form-feedback"),
  revisionCancelButton: document.getElementById("revision-cancel-button"),
};

// ==========================================================================
// 2. State
// ==========================================================================
const state = {
  currentView: "focus",
  insightsTab: "overview",
  labels: [],
  sessions: [],
  goalMinutes: DEFAULT_GOAL_MINUTES,
  timerMode: "stopwatch", // "stopwatch" | "sequence" (Pomodoro)
  selectedStepId: null,
  countdownMinutes: DEFAULT_COUNTDOWN_MINUTES,
  sequenceSteps: Core.buildSequencePreset("50-10-2", "General"),
  sequenceRun: null, // { steps: [...], currentIndex: 0 } while actively running a sequence
  activeSession: null,
  selectedLabel: "",
  selectedMode: Core.DEFAULT_STUDY_MODE,
  lastStudyMode: Core.DEFAULT_STUDY_MODE,
  lastBackupAt: null,
  sessionNoteDraft: "",
  exam: null,
  labelTargets: {},
  themePreference: "system",
  clockScale: 100,
  isEditingSubjects: false,
  selectedDay: "",
  keepAwake: true,
  soundEnabled: true,
  audioPrefs: { mode: "off", volume: 0.45, autoPause: true },
  isZenMode: false,
  mockTests: [],
  revisionQueue: [],
  planner: Core.normalizePlanner(null),
  topics: [],
  weeklyReviews: [],
  activePackId: null,
  activePackVersion: null,
  setupMode: null,
  setupCompletedAt: null,
  skippedToday: null,
  selectedMockId: "",
  pendingRevisionId: null,
  pendingTopicId: null,
  litTopicId: null,
  blockComplete: null,
  breakSession: null,
  breakCompleteCueTimeoutId: null,
  lastCompletedBlockSessionId: null,
  audioContext: null,
  logFilterSubject: "all",
  logFilterDate: "",
  logVisibleLimit: LOG_INITIAL_LIMIT,
  editingSessionId: null,
  editingMockId: null,
  editingLabelName: null,
  manualSessionMode: Core.DEFAULT_STUDY_MODE,
  manualSessionConfidence: null,
  manualSessionSource: "offline",
  stampNoteSaveTimeoutId: null,
  lastHeatmapBucket: "",
  mockWeakIds: [],
  shareScope: "today",
  shareBlob: null,
  heatmapDefaultReadout: "",
  wakeLockSentinel: null,
  rafId: null,
  completionTimeoutId: null,
  midnightTimeoutId: null,
  lastKnownDateKey: "",
  todayLoggedCacheDate: "",
  todayLoggedCacheSeconds: null,
  hasRequestedPersistentStorage: false,
  storageWarnings: [],
  wasGoalReached: false,
  goalPulseTimeoutId: null,
  isFinishingCountdown: false,
  lateRounds: 0,
  pendingTimerSaves: 0,
  lastRenderedTitle: "",
  lastRenderedClockText: "",
  lastRenderedMetaText: "",
  lastRenderedStatusText: "",
  lastRenderedStatusInk: "",
  lastRenderedRingState: "",
  lastRenderedIsBreak: null,
  lastRenderedIsOvertime: null,
  lastRenderedTimerFillWidth: "",
  lastRenderedTimerOvertimeWidth: "",
  lastRenderedGoalFillWidth: "",
  lastRenderedGoalOvertimeWidth: "",
  lastRenderedGoalAriaValue: "",
  noteSaveTimeoutId: null,
  toastTimeoutId: null,
  toastOnUndo: null,
  immersiveTimeoutId: null,
  deferredInstallPrompt: null,
  installBannerDismissed: false,
  memoryBannerDismissed: false,
  installBannerGuideOpen: false,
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
  onVersionChange: function (message) {
    addStorageWarning(
      message ||
        "Paperlamp was updated in another tab. Reload this page to keep saving your data safely."
    );
    renderStorageWarning();
  },
  onBlocked: function (message) {
    addStorageWarning(
      message ||
        "Database access is blocked by another open Paperlamp tab. Close other Paperlamp tabs and reload to load your saved data."
    );
    renderStorageWarning();
  },
});

// Cross-tab synchronization (feature-detected, never clobbers an active timer).
const TAB_SYNC_ID = Core.createUuid(window.crypto);
let syncChannel = null;
let syncReloadTimeoutId = null;

function broadcastSync(scope) {
  if (!syncChannel) {
    return;
  }
  try {
    syncChannel.postMessage({
      type: "sync",
      scope: scope || "all",
      sourceId: TAB_SYNC_ID,
      ts: Date.now(),
    });
  } catch (error) {
    // Ignore closed or restricted BroadcastChannel errors.
  }
}

// Another tab changed the timer: show the same one, or stop when it was finished there.
function showStoredTimer(rawActive, settings) {
  const previous = state.activeSession;
  state.activeSession = Core.normalizeActiveSession(rawActive);
  state.breakSession =
    state.activeSession === null ? Core.normalizeBreakSession(settings.breakSession) : null;
  state.sequenceRun = Core.matchSequenceRun(
    settings.sequenceRun,
    state.activeSession,
    state.breakSession
  );
  state.isFinishingCountdown = false;

  if (state.activeSession === null) {
    ensureValidSelectedLabel();
    if (previous !== null) {
      state.sessionNoteDraft = "";
      elements.sessionNoteInput.value = "";
    }
  } else {
    state.blockComplete = null;
    if (!previous || previous.startedAtOriginal !== state.activeSession.startedAtOriginal) {
      state.selectedLabel = state.activeSession.label;
      state.selectedMode =
        Core.normalizeSessionMode(state.activeSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
      state.sessionNoteDraft = state.activeSession.note || "";
      elements.sessionNoteInput.value = state.sessionNoteDraft;
    }
  }

  stopAnimationLoop();
  clearCompletionTimeout();
  const isRunning =
    state.breakSession !== null ||
    (state.activeSession !== null && state.activeSession.status === "running");
  if (!isRunning) {
    releaseWakeLock();
    exitImmersiveMode();
  } else if (document.hidden) {
    scheduleCompletionTimeout(Date.now());
  } else {
    startAnimationLoop();
  }
}

async function reloadStateFromStorage(isTimerSync) {
  try {
    const results = await Promise.all([
      storageClient.getSessions(),
      storageClient.getLabels(),
      storageClient.getSettings(),
      storageClient.getActiveSession(),
      storageClient.getTopics(),
      storageClient.getWeeklyReviews(),
    ]);
    const remoteSessions = Array.isArray(results[0]) ? results[0] : [];
    const remoteLabels = Array.isArray(results[1]) && results[1].length > 0
      ? results[1]
      : DEFAULT_LABELS.slice();
    const remoteSettings = results[2] || {};
    const remoteActive = results[3] || null;
    const remoteTopics = Array.isArray(results[4]) ? results[4] : [];
    const remoteWeeklyReviews = Array.isArray(results[5]) ? results[5] : [];

    state.sessions = remoteSessions;
    invalidateTodayLoggedCache();
    state.labels = remoteLabels;
    state.topics = remoteTopics;
    state.weeklyReviews = remoteWeeklyReviews;
    state.activePackId = Core.normalizeActivePackId(remoteSettings.activePackId);
    state.activePackVersion = Core.normalizeActivePackVersion(remoteSettings.activePackVersion);
    state.setupMode = Core.normalizeSetupMode(remoteSettings.setupMode);
    state.setupCompletedAt = Core.normalizeSetupCompletedAt(remoteSettings.setupCompletedAt);
    state.skippedToday = Core.normalizeSkippedToday(remoteSettings.skippedToday);
    state.goalMinutes = Core.normalizeGoalMinutes(remoteSettings.goalMinutes).goalMinutes;
    state.keepAwake = Core.normalizeKeepAwake(remoteSettings.keepAwake);
    state.soundEnabled = Core.normalizeSoundEnabled(remoteSettings.soundEnabled);
    if (Object.prototype.hasOwnProperty.call(remoteSettings, "audioPrefs")) {
      state.audioPrefs = Core.normalizeAudioPrefs(remoteSettings.audioPrefs);
    }
    state.exam = Core.normalizeExam(remoteSettings.exam);
    state.labelTargets = Core.normalizeLabelTargets(remoteSettings.labelTargets, state.labels);
    if (Array.isArray(remoteSettings.mockTests)) {
      state.mockTests = remoteSettings.mockTests;
    }
    if (Array.isArray(remoteSettings.revisionQueue)) {
      state.revisionQueue = remoteSettings.revisionQueue;
    }
    state.planner = Core.normalizePlanner(remoteSettings.planner);
    if (remoteSettings.lastStudyMode) {
      state.lastStudyMode = Core.normalizeSessionMode(remoteSettings.lastStudyMode) || Core.DEFAULT_STUDY_MODE;
    }
    if (Object.prototype.hasOwnProperty.call(remoteSettings, "lastBackupAt")) {
      state.lastBackupAt = remoteSettings.lastBackupAt || null;
    }
    state.installBannerDismissed = Core.normalizeInstallBannerDismissed(
      remoteSettings.installBannerDismissed
    );

    const nextTheme = Core.normalizeThemePreference(remoteSettings.theme);
    if (nextTheme !== state.themePreference) {
      state.themePreference = nextTheme;
      if (nextTheme === "light" || nextTheme === "dark") {
        document.documentElement.setAttribute("data-theme", nextTheme);
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      updateThemeColorMeta();
    }

    if (isTimerSync && state.pendingTimerSaves === 0) {
      showStoredTimer(remoteActive, remoteSettings);
    } else if (state.activeSession === null) {
      ensureValidSelectedLabel();
    }

    elements.examDateInput.value = state.exam ? state.exam.date : "";
    state.lastRenderedMetaText = "";
    syncGoalPickerInputs();
    renderAll();
  } catch (error) {
    // Ignore transient storage errors during background cross-tab sync.
  }
}

let syncIncludesTimer = false;

function scheduleCrossTabReload(scope) {
  syncIncludesTimer = syncIncludesTimer || scope === "timer";
  if (syncReloadTimeoutId !== null) {
    window.clearTimeout(syncReloadTimeoutId);
  }
  syncReloadTimeoutId = window.setTimeout(function () {
    syncReloadTimeoutId = null;
    const isTimerSync = syncIncludesTimer;
    syncIncludesTimer = false;
    reloadStateFromStorage(isTimerSync);
  }, 60);
}

function initCrossTabSync() {
  if (syncChannel || typeof window.BroadcastChannel !== "function") {
    return;
  }
  try {
    syncChannel = new window.BroadcastChannel("cadence_sync");
    syncChannel.addEventListener("message", function (event) {
      if (Core.isCrossTabSyncMessage(event.data, TAB_SYNC_ID)) {
        scheduleCrossTabReload(event.data.scope);
      }
    });
  } catch (error) {
    syncChannel = null;
  }
}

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
  return persistPromise(storageClient.saveLabels(labels).then(function (ok) {
    if (ok) broadcastSync("labels");
    return ok;
  }));
}

// Tells other open tabs once the timer is stored. They then show exactly what is stored.
function saveTimer(saving) {
  state.pendingTimerSaves += 1;
  const settle = function () {
    state.pendingTimerSaves -= 1;
  };
  saving.then(settle, settle);
  return persistPromise(saving.then(function (ok) {
    if (ok) broadcastSync("timer");
    return ok;
  }));
}

function saveTimerSetting(key, value) {
  return saveTimer(storageClient.saveSetting(key, value));
}

function saveActiveSession(session) {
  return saveTimer(storageClient.saveActiveSession(session));
}

function persistSessionPut(session) {
  return persistPromise(storageClient.putSession(session).then(function (ok) {
    if (ok) broadcastSync("sessions");
    return ok;
  }));
}

function persistSessionDelete(sessionId) {
  return persistPromise(storageClient.deleteSession(sessionId).then(function (ok) {
    if (ok) broadcastSync("sessions");
    return ok;
  }));
}

function saveGoalMinutes(goalMinutes) {
  return persistPromise(storageClient.saveSetting("goalMinutes", goalMinutes).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveTimerModeSetting(timerMode) {
  return persistPromise(storageClient.saveSetting("timerMode", timerMode).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveKeepAwake(enabled) {
  return persistPromise(storageClient.saveSetting("keepAwake", Boolean(enabled)).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveSoundEnabled(enabled) {
  const flag = Boolean(enabled);
  return persistPromise(storageClient.saveSetting("soundEnabled", flag).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveMockTests(mockTests) {
  return persistPromise(storageClient.saveSetting("mockTests", mockTests).then(function (ok) {
    if (ok) broadcastSync("mockTests");
    return ok;
  }));
}

function saveRevisionQueue(revisionQueue) {
  return persistPromise(storageClient.saveSetting("revisionQueue", revisionQueue).then(function (ok) {
    if (ok) broadcastSync("revisionQueue");
    return ok;
  }));
}

// ==========================================================================
// 3b. Signature "Paperlamp" Completion Chime (100% offline Web Audio API)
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

function toggleClockSizePopover(forceOpen) {
  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : elements.clockSizePopover.hidden;
  elements.clockSizePopover.hidden = !shouldOpen;
  elements.clockSizeButton.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
}

function renderClockScale() {
  document.body.style.setProperty("--clock-scale", String(state.clockScale / 100));
  elements.clockSizeSlider.value = String(state.clockScale);
}

function setZenMode(enabled) {
  const next = Boolean(enabled) && state.currentView === "focus";
  state.isZenMode = next;
  document.body.classList.toggle("is-zen", next);
  elements.zenToggleButton.setAttribute("aria-pressed", next ? "true" : "false");
  elements.zenToggleButton.setAttribute(
    "aria-label",
    next ? "Exit full screen (Esc)" : "Full screen (F)"
  );
  if (next) {
    toggleClockSizePopover(false);
    closeInlineAddLabel();
    wakeZen();
  }
  if (next && !document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(function () {
      // The page still fills the window when the browser refuses.
    });
  } else if (!next && document.fullscreenElement) {
    document.exitFullscreen();
  }
}

let zenAwakeTimer = null;

// In full screen the way out shows only after a move or a tap, then fades again.
function wakeZen() {
  if (!state.isZenMode) {
    return;
  }
  document.body.classList.add("is-zen-awake");
  window.clearTimeout(zenAwakeTimer);
  zenAwakeTimer = window.setTimeout(function () {
    document.body.classList.remove("is-zen-awake");
  }, 2500);
}

function toggleZenMode() {
  setZenMode(!state.isZenMode);
}

function saveThemeSetting(preference) {
  return persistPromise(storageClient.saveSetting("theme", preference).then(function (ok) {
    if (ok) broadcastSync("theme");
    return ok;
  }));
}

function saveExam(exam) {
  return persistPromise(storageClient.saveSetting("exam", exam).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveLabelTargets(labelTargets) {
  return persistPromise(storageClient.saveSetting("labelTargets", labelTargets).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveInstallBannerDismissed(dismissed) {
  return persistPromise(
    storageClient.saveSetting("installBannerDismissed", Boolean(dismissed)).then(function (ok) {
      if (ok) broadcastSync("settings");
      return ok;
    })
  );
}

function savePlanner(changes) {
  state.planner = Core.normalizePlanner(Object.assign({}, state.planner, changes));
  return persistPromise(
    storageClient.saveSetting("planner", state.planner).then(function (ok) {
      if (ok) broadcastSync("settings");
      return ok;
    })
  );
}

function saveSequenceSteps(steps) {
  return persistPromise(storageClient.saveSetting("sequenceSteps", steps).then(function (ok) {
    if (ok) broadcastSync("sequenceSteps");
    return ok;
  }));
}

function saveBreakSession(breakSession) {
  return saveTimerSetting("breakSession", breakSession);
}

function saveLastStudyMode(mode) {
  const normalized = Core.normalizeSessionMode(mode) || Core.DEFAULT_STUDY_MODE;
  return persistPromise(storageClient.saveSetting("lastStudyMode", normalized).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveLastBackupAt(isoString) {
  return persistPromise(storageClient.saveSetting("lastBackupAt", isoString).then(function (ok) {
    if (ok) broadcastSync("settings");
    return ok;
  }));
}

function saveAllSessionsAtomic(sessions) {
  return persistPromise(storageClient.replaceAllSessions(sessions).then(function (ok) {
    if (ok) broadcastSync("sessions");
    return ok;
  }));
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
      metaTags[i].setAttribute("content", "#F6F6F4");
    } else if (state.themePreference === "dark") {
      metaTags[i].setAttribute("content", "#18191B");
    } else {
      const media = metaTags[i].getAttribute("media") || "";
      metaTags[i].setAttribute("content", media.indexOf("light") !== -1 ? "#F6F6F4" : "#18191B");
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
  state.installBannerGuideOpen = false;
  renderInstallSection();
});

window.addEventListener("appinstalled", function () {
  markAppInstalled();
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
  if (state.sequenceRun !== null) {
    return "sequence";
  }
  if (state.activeSession !== null && state.activeSession.timerMode === "countdown") {
    return "countdown";
  }
  if (state.activeSession !== null) {
    return "stopwatch";
  }
  // A single countdown is a Pomodoro with one round, so idle only knows two modes.
  return Core.normalizeTimerMode(state.timerMode) === "stopwatch" ? "stopwatch" : "sequence";
}

// The run is saved, so a reload or a closed tab picks up at the right round.
function setSequenceRun(run) {
  if (run === null && state.sequenceRun === null) {
    return;
  }
  state.sequenceRun = run;
  saveTimerSetting("sequenceRun", run);
}

// "startMs" is in the past when rounds ended while the phone slept or the tab was closed.
function startSequenceStepAt(sequenceRun, startMs) {
  if (!sequenceRun || !Array.isArray(sequenceRun.steps) || sequenceRun.steps.length === 0) {
    setSequenceRun(null);
    renderAll();
    return;
  }
  const idx = Math.max(0, Math.min(sequenceRun.steps.length - 1, sequenceRun.currentIndex || 0));
  const step = sequenceRun.steps[idx];
  const startedAt = typeof startMs === "number" ? startMs : Date.now();
  setSequenceRun({ steps: sequenceRun.steps, currentIndex: idx });
  state.blockComplete = null;
  hideBreakCompleteCue();
  closeInlineAddLabel();

  if (step.type === "break") {
    startBreak(step.minutes, startedAt);
    return;
  }

  const labelToUse = step.label || state.selectedLabel || state.labels[0];
  const modeToUse = Core.normalizeSessionMode(state.selectedMode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
  const stepTopic = step.topicId ? getTopicById(step.topicId) : null;
  const stepNote = Core.normalizeSessionNote(step.note || (stepTopic ? stepTopic.name : ""));
  state.selectedLabel = labelToUse;
  state.selectedMode = modeToUse;
  state.lastStudyMode = modeToUse;
  state.sessionNoteDraft = stepNote;
  elements.sessionNoteInput.value = stepNote;
  state.activeSession = Core.createRunningSession(
    labelToUse,
    startedAt,
    modeToUse,
    {
      timerMode: "countdown",
      targetDurationMs: step.minutes * 60 * 1000,
      note: stepNote,
      topicId: stepTopic ? stepTopic.id : null,
      revisionId: step.revisionId || null,
    }
  );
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

// "override" starts every round on one topic without changing the saved plan.
function startSequence(override) {
  if (state.activeSession !== null || state.breakSession !== null) {
    return;
  }
  const normalized = Core.normalizeSequenceSteps(
    state.sequenceSteps,
    state.labels,
    state.selectedLabel || state.labels[0]
  );
  if (normalized.length === 0) {
    return;
  }
  state.sequenceSteps = normalized;
  saveSequenceSteps(normalized);
  unlockAudioContext();
  state.selectedStepId = null;
  const picked = state.pendingRevisionId
    ? { revisionId: state.pendingRevisionId, note: state.sessionNoteDraft }
    : null;
  state.pendingRevisionId = null;
  const steps = normalized.map(function (step) {
    return step.type === "study" ? Object.assign({}, step, override || picked) : Object.assign({}, step);
  });
  const firstRound = steps.find(function (step) {
    return step.type === "study";
  });
  steps.forEach(function (step) {
    if (step !== firstRound) {
      delete step.revisionId;
    }
  });
  state.lateRounds = 0;
  startSequenceStepAt({ steps: steps, currentIndex: 0 });
}

function endSequence() {
  setSequenceRun(null);
  if (state.breakSession !== null) {
    state.breakSession = null;
    saveBreakSession(null);
  }
  if (state.activeSession !== null) {
    discardSession();
    return;
  }
  stopAnimationLoop();
  clearCompletionTimeout();
  releaseWakeLock();
  exitImmersiveMode();
  renderAll();
}

function isPomodoroIdle() {
  return (
    getActiveTimerMode() === "sequence" &&
    state.sequenceRun === null &&
    state.activeSession === null &&
    state.breakSession === null &&
    state.blockComplete === null
  );
}

function getSelectedStep() {
  return (
    state.sequenceSteps.find(function (step) {
      return step.id === state.selectedStepId;
    }) || null
  );
}

function getStudySteps() {
  return state.sequenceSteps.filter(function (step) {
    return step.type === "study";
  });
}

// The block the clock shows: the selected one, or the first round.
function getShownStep() {
  return getSelectedStep() || getStudySteps()[0] || state.sequenceSteps[0];
}

function hasMixedRounds() {
  const rounds = getStudySteps();
  return rounds.some(function (step) {
    return step.label !== rounds[0].label || (step.topicId || "") !== (rounds[0].topicId || "");
  });
}

// With nothing selected the clock edits every round, so only when they are equal.
function canEditMinutes() {
  const rounds = getStudySteps();
  return (
    isPomodoroIdle() &&
    (getSelectedStep() !== null ||
      rounds.every(function (step) {
        return step.minutes === rounds[0].minutes;
      }))
  );
}

function setPomodoroSteps(steps) {
  state.sequenceSteps = steps;
  saveSequenceSteps(steps);
  renderLabels();
  renderTimerModeControls();
  renderTimerControls();
  renderTimerLive(Date.now());
}

// Applies a change to the selected block, or to every round when none is selected.
function patchPomodoro(patch) {
  const selected = getSelectedStep();
  setPomodoroSteps(
    state.sequenceSteps.map(function (step) {
      const isTarget = selected ? step === selected : step.type === "study";
      return isTarget ? Object.assign({}, step, patch) : step;
    })
  );
}

// The subject and topic pickers show the same block as the clock.
function syncPickerToPomodoro() {
  state.sequenceSteps = Core.normalizeSequenceSteps(
    state.sequenceSteps,
    state.labels,
    state.selectedLabel || state.labels[0]
  );
  const step = getShownStep();
  if (step.type === "study") {
    state.selectedLabel = step.label;
    state.pendingTopicId = step.topicId || null;
  }
}

function applyPickToPomodoro() {
  if (isPomodoroIdle()) {
    patchPomodoro({ label: state.selectedLabel, topicId: state.pendingTopicId, note: "" });
  }
}

function getStudyCount(steps) {
  return steps.filter(function (step) {
    return step.type === "study";
  }).length;
}

function describeRound(steps, index) {
  const rounds = getStudyCount(steps);
  const round = getStudyCount(steps.slice(0, index + 1));
  return steps[index].type === "break"
    ? round === 0 ? "Break first" : "Break after round " + round
    : "Round " + round + " of " + rounds;
}

function getPomodoroCaption() {
  if (state.sequenceRun !== null) {
    const steps = state.sequenceRun.steps;
    if (steps.length === 1) {
      return "";
    }
    const next = steps[state.sequenceRun.currentIndex + 1];
    const text = describeRound(steps, state.sequenceRun.currentIndex);
    if (!next) {
      return text;
    }
    return text + ", then " + (next.type === "break" ? next.minutes + " min break" : next.label);
  }
  if (!isPomodoroIdle()) {
    return "";
  }
  const selected = getSelectedStep();
  if (selected) {
    return describeRound(state.sequenceSteps, state.sequenceSteps.indexOf(selected));
  }
  const studySeconds = Core.getSequenceRunTotals(state.sequenceSteps).studyMinutes * 60;
  return Core.fmtSessionDur(studySeconds) + " of study. Tap a block to change it.";
}

function renderPomodoroCaption() {
  const text = getPomodoroCaption();
  if (elements.sequenceStepIndicator.textContent !== text) {
    elements.sequenceStepIndicator.textContent = text;
  }
  elements.sequenceStepIndicator.hidden = text === "";
  elements.sequenceStepIndicator.classList.toggle("visually-hidden", state.sequenceRun !== null);
}

function renderPomodoroStrip() {
  const idle = isPomodoroIdle();
  const run = state.sequenceRun;
  const steps = run ? run.steps : idle ? state.sequenceSteps : [];
  const strip = elements.pomodoroStrip;
  const hadFocus = strip.contains(document.activeElement);
  strip.textContent = "";
  strip.classList.toggle("is-run", run !== null);
  strip.hidden = steps.length === 0 || (run !== null && getStudyCount(steps) === 1);
  steps.forEach(function (step, index) {
    const isBreak = step.type === "break";
    const isSelected = idle && step.id === state.selectedStepId;
    const block = document.createElement("button");
    block.type = "button";
    block.className = "pomodoro-block" + (isBreak ? " is-break" : "");
    block.textContent = String(step.minutes);
    block.style.flexGrow = String(isBreak ? 1 : Math.max(20, Math.min(90, step.minutes)));
    if (!isBreak) {
      block.setAttribute("data-ink", Core.getSubjectInk(step.label, state.labels).id);
    }
    const topic = step.topicId ? getTopicById(step.topicId) : null;
    const name = describeRound(steps, index) + (isBreak ? "" : ", " + (topic ? topic.name : step.label));
    block.setAttribute("aria-label", name + ", " + step.minutes + " minutes");
    if (idle) {
      block.setAttribute("aria-pressed", isSelected ? "true" : "false");
      block.addEventListener("click", function (event) {
        state.selectedStepId = isSelected ? null : step.id;
        setPomodoroSteps(state.sequenceSteps);
        focusBlockMinutes(event);
      });
    } else {
      block.disabled = true;
      block.setAttribute(
        "data-progress",
        index < run.currentIndex ? "done" : index === run.currentIndex ? "now" : "later"
      );
    }
    strip.appendChild(block);
    if (isSelected && hadFocus) {
      block.focus();
    }
  });
  if (idle && steps.length < Core.LIMITS.MAX_SEQUENCE_STEPS) {
    const add = document.createElement("button");
    add.type = "button";
    add.id = "round-add";
    add.className = "pomodoro-block is-add";
    add.textContent = "+";
    add.setAttribute("aria-label", "Add a block");
    add.addEventListener("click", function (event) {
      const at = steps.indexOf(getSelectedStep());
      const result = Core.addSequenceBlock(steps, at, state.selectedLabel);
      state.selectedStepId = result.block.id;
      setPomodoroSteps(result.steps);
      focusBlockMinutes(event);
    });
    strip.appendChild(add);
  }
}

// With a mouse or keyboard you can type the minutes right away. On a phone that would
// throw the keyboard over the screen, so there it waits for a tap.
function focusBlockMinutes(event) {
  const isKeyboard = event.detail === 0;
  if (getSelectedStep() && !isKeyboard && window.matchMedia("(pointer: fine)").matches) {
    elements.blockMinutes.focus();
  }
}

// The same number for every block of a kind, or "" when they differ.
function getSharedMinutes(type) {
  const blocks = state.sequenceSteps.filter(function (step) {
    return step.type === type;
  });
  if (blocks.length === 0) {
    return "0";
  }
  const isSame = blocks.every(function (step) {
    return step.minutes === blocks[0].minutes;
  });
  return isSame ? String(blocks[0].minutes) : "";
}

function renderPomodoroFields() {
  const selected = getSelectedStep();
  showFieldValue(elements.pomodoroStudy, getSharedMinutes("study"));
  showFieldValue(elements.pomodoroBreak, getSharedMinutes("break"));
  showFieldValue(elements.pomodoroRounds, String(getStudySteps().length));
  showFieldValue(elements.blockMinutes, selected ? String(selected.minutes) : "");
}

function showFieldValue(input, value) {
  if (document.activeElement !== input) {
    input.value = value;
  }
}

// Every keystroke is worked out from the plan as it was when typing began, so
// passing through "1" on the way to "12" does not lose the other rounds.
function bindPomodoroField(input, applyNumber) {
  let before = state.sequenceSteps;
  input.addEventListener("focus", function () {
    before = state.sequenceSteps;
    input.select();
  });
  input.addEventListener("input", function () {
    const number = Number(input.value);
    if (input.value !== "" && Number.isInteger(number) && number >= Number(input.min) && number <= Number(input.max)) {
      setPomodoroSteps(applyNumber(before, number));
    }
  });
  // Only the numbers: redrawing the blocks here would swallow the tap that caused the blur.
  input.addEventListener("blur", renderPomodoroFields);
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      input.blur();
      if (input === elements.blockMinutes) {
        elements.roundDone.click();
      }
    }
  });
}

function setBlockMinutes(steps, matches, minutes) {
  return steps.map(function (step) {
    return matches(step) ? Object.assign({}, step, { minutes: minutes }) : step;
  });
}

function renderSequenceBuilder() {
  const idle = isPomodoroIdle();
  elements.sequenceBuilder.hidden = !idle;
  elements.minutesMinus.hidden = !canEditMinutes();
  elements.minutesPlus.hidden = !canEditMinutes();
  renderPomodoroStrip();
  renderPomodoroCaption();
  if (!idle) {
    return;
  }

  const steps = state.sequenceSteps;
  const selected = getSelectedStep();
  elements.pomodoroPresets.hidden = selected !== null;
  elements.pomodoroEdit.hidden = selected === null;
  elements.sequenceAutoPlanBtn.hidden = Core.buildAutoSequence(state, new Date()) === null;
  const shape = steps.map(function (step) { return step.type + step.minutes; }).join();
  elements.sequencePresetButtons.forEach(function (button) {
    const preset = Core.buildSequencePreset(button.getAttribute("data-seq-preset"), "");
    const presetShape = preset.map(function (step) { return step.type + step.minutes; }).join();
    button.setAttribute("aria-pressed", shape === presetShape ? "true" : "false");
  });
  renderPomodoroFields();
  if (!selected) {
    return;
  }
  const index = steps.indexOf(selected);
  const isStudy = selected.type === "study";
  const isOnlyRound = isStudy && getStudySteps().length === 1;
  elements.roundEarlier.hidden = Core.findNeighbourRound(steps, index, -1) === -1;
  elements.roundLater.hidden = Core.findNeighbourRound(steps, index, 1) === -1;
  elements.roundRemove.hidden = isOnlyRound;
  elements.blockTypeButtons.forEach(function (button) {
    const type = button.getAttribute("data-block-type");
    button.setAttribute("aria-pressed", type === selected.type ? "true" : "false");
    button.disabled = type === "break" && isOnlyRound;
  });
}

function moveSelectedRound(direction) {
  const steps = state.sequenceSteps.slice();
  const from = steps.indexOf(getSelectedStep());
  const to = Core.findNeighbourRound(steps, from, direction);
  if (from === -1 || to === -1) {
    return;
  }
  const moved = steps[from];
  steps[from] = steps[to];
  steps[to] = moved;
  setPomodoroSteps(steps);
}

function bindPomodoroEvents() {
  elements.minutesMinus.addEventListener("click", function () {
    patchPomodoro({ minutes: Core.nudgeMinutes(getShownStep().minutes, -1) });
  });
  elements.minutesPlus.addEventListener("click", function () {
    patchPomodoro({ minutes: Core.nudgeMinutes(getShownStep().minutes, 1) });
  });
  elements.roundEarlier.addEventListener("click", function () {
    moveSelectedRound(-1);
  });
  elements.roundLater.addEventListener("click", function () {
    moveSelectedRound(1);
  });
  elements.blockTypeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const index = state.sequenceSteps.indexOf(getSelectedStep());
      const type = button.getAttribute("data-block-type");
      setPomodoroSteps(
        Core.setSequenceStepType(state.sequenceSteps, index, type, state.selectedLabel || state.labels[0])
      );
    });
  });
  bindPomodoroField(elements.pomodoroStudy, function (steps, minutes) {
    return setBlockMinutes(steps, function (step) { return step.type === "study"; }, minutes);
  });
  bindPomodoroField(elements.pomodoroBreak, Core.setSequenceBreaks);
  bindPomodoroField(elements.pomodoroRounds, function (steps, count) {
    return Core.setSequenceRounds(steps, count, state.selectedLabel);
  });
  bindPomodoroField(elements.blockMinutes, function (steps, minutes) {
    return setBlockMinutes(steps, function (step) { return step.id === state.selectedStepId; }, minutes);
  });
  elements.roundRemove.addEventListener("click", function () {
    const index = state.sequenceSteps.indexOf(getSelectedStep());
    state.selectedStepId = null;
    setPomodoroSteps(Core.removeSequenceStep(state.sequenceSteps, index));
  });
  elements.roundDone.addEventListener("click", function () {
    state.selectedStepId = null;
    setPomodoroSteps(state.sequenceSteps);
  });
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
  const pick = { label: state.selectedLabel, topicId: state.pendingTopicId };
  const isEntering = normalized === "sequence" && getActiveTimerMode() !== "sequence";
  state.timerMode = normalized;
  state.selectedStepId = null;
  saveTimerModeSetting(normalized);
  // Bring the subject and topic along, unless the rounds already differ.
  if (isEntering && !hasMixedRounds()) {
    patchPomodoro(pick);
  }
  renderLabels();
  renderTimerModeControls();
  renderTimerControls();
  renderTimerLive(Date.now());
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

  if (getActiveTimerMode() === "sequence" && state.sequenceRun === null) {
    startSequence();
    return;
  }

  unlockAudioContext();
  state.blockComplete = null;
  hideBreakCompleteCue();
  closeInlineAddLabel();
  const labelToUse = state.selectedLabel || state.labels[0];
  state.selectedLabel = labelToUse;

  const opts = {
    note: elements.sessionNoteInput.value,
  };
  if (state.pendingRevisionId) {
    opts.revisionId = state.pendingRevisionId;
    state.pendingRevisionId = null;
  }
  if (state.pendingTopicId) {
    opts.topicId = state.pendingTopicId;
    const topic = getTopicById(state.pendingTopicId);
    if (topic && opts.note.trim().length === 0) {
      opts.note = topic.name;
      elements.sessionNoteInput.value = topic.name;
    }
    state.pendingTopicId = null;
  }

  const modeToUse = Core.normalizeSessionMode(state.selectedMode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
  state.selectedMode = modeToUse;
  state.lastStudyMode = modeToUse;
  state.sessionNoteDraft = opts.note;
  state.activeSession = Core.createRunningSession(labelToUse, Date.now(), modeToUse, opts);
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

// A round that ended longer ago than this ended while nobody was looking: no chime for it.
const LATE_FINISH_MS = 90 * 1000;

function startBreak(minutes, startMs) {
  const breakMins = Math.max(1, Math.round(Number(minutes) || 5));
  const nowMs = typeof startMs === "number" ? startMs : Date.now();
  const targetDurationMs = breakMins * 60 * 1000;

  unlockAudioContext();
  state.blockComplete = null;
  hideBreakCompleteCue();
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
    scheduleCompletionTimeout(Date.now());
  } else {
    startAnimationLoop();
  }
  renderAll();
}

function finishBreak(completedNaturally) {
  if (state.breakSession === null) {
    return;
  }
  const nowMs = Date.now();
  const endMs = completedNaturally ? Math.min(nowMs, state.breakSession.breakEndsAt) : nowMs;
  const isLate = nowMs - endMs > LATE_FINISH_MS;
  state.breakSession = null;
  saveBreakSession(null);
  stopAnimationLoop();
  clearCompletionTimeout();

  if (state.sequenceRun !== null) {
    const adv = Core.advanceSequenceRun(state.sequenceRun);
    if (adv.done) {
      setSequenceRun(null);
      renderAll();
      showToast("All rounds done", { durationMs: TOAST_INFO_DURATION_MS });
      if (completedNaturally && !isLate && state.soundEnabled) {
        playBreakCompleteChime();
      }
      return;
    }
    if (completedNaturally && !isLate && state.soundEnabled) {
      playBreakCompleteChime();
    }
    startSequenceStepAt(adv.nextRun, endMs);
    if (completedNaturally && !isLate) {
      const nextStep = adv.nextStep;
      const msg = nextStep.type === "study"
        ? "Break over. " + nextStep.minutes + " minutes of " + nextStep.label
        : nextStep.minutes + " minute break";
      showToast(msg, { durationMs: TOAST_INFO_DURATION_MS });
    }
    return;
  }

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

  const modeToUse =
    Core.normalizeSessionMode(previous.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
  state.selectedLabel = previous.label || state.labels[0];
  state.selectedMode = modeToUse;
  state.lastStudyMode = modeToUse;
  state.sessionNoteDraft = previous.note || "";
  elements.sessionNoteInput.value = state.sessionNoteDraft;

  state.activeSession = Core.createRunningSession(
    state.selectedLabel,
    Date.now(),
    modeToUse,
    {
      timerMode: "countdown",
      targetDurationMs: 15 * 60 * 1000,
      note: state.sessionNoteDraft,
      topicId: previous.previousActiveSession ? previous.previousActiveSession.topicId : null,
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
  flushStampNoteSave();
  state.blockComplete = null;
  hideBreakCompleteCue();
  renderAll();
}

function toggleSessionMode(modeChoice) {
  const normalized = Core.normalizeSessionMode(modeChoice) || Core.DEFAULT_STUDY_MODE;
  state.selectedMode = normalized;
  state.lastStudyMode = normalized;
  saveLastStudyMode(normalized);
  if (state.activeSession !== null) {
    state.activeSession = Object.assign({}, state.activeSession, { mode: normalized });
    saveActiveSession(state.activeSession);
  }

  renderModeSelector();
  renderTimerLive(Date.now());
}

function flushStampNoteSave() {
  if (state.stampNoteSaveTimeoutId !== null) {
    window.clearTimeout(state.stampNoteSaveTimeoutId);
    state.stampNoteSaveTimeoutId = null;
  }
  if (!state.blockComplete || !elements.stampNoteInput) {
    return;
  }
  const nextNote = Core.normalizeSessionNote(elements.stampNoteInput.value).trim();
  if (state.blockComplete.note === nextNote) {
    return;
  }
  applyBlockCompleteSessionPatch({ note: nextNote });
}

function applyBlockCompleteSessionPatch(patch) {
  if (!state.blockComplete) {
    return;
  }
  const stamp = state.blockComplete;
  let sessionIndex = -1;
  for (let i = 0; i < state.sessions.length; i += 1) {
    if (state.sessions[i].id === stamp.sessionId) {
      sessionIndex = i;
      break;
    }
  }
  if (sessionIndex === -1) {
    return;
  }

  const existing = state.sessions[sessionIndex];
  const updated = Object.assign({}, existing);
  if (patch.mode !== undefined) {
    const cleanMode = Core.normalizeSessionMode(patch.mode) || Core.DEFAULT_STUDY_MODE;
    updated.mode = cleanMode;
    stamp.mode = cleanMode;
    state.selectedMode = cleanMode;
    state.lastStudyMode = cleanMode;
    saveLastStudyMode(cleanMode);
  }
  if (patch.note !== undefined) {
    const cleanNote = Core.normalizeSessionNote(patch.note).trim();
    updated.note = cleanNote;
    stamp.note = cleanNote;
  }
  if (patch.confidence !== undefined) {
    const cleanConfidence = Core.normalizeConfidenceLevel(patch.confidence);
    if (cleanConfidence !== null) {
      updated.confidence = cleanConfidence;
    } else {
      delete updated.confidence;
    }
    stamp.confidence = cleanConfidence;
  }

  state.sessions[sessionIndex] = updated;
  persistSessionPut(updated);
  if (patch.confidence !== undefined && updated.topicId && updated.confidence) {
    const topicSync = Core.syncTopicConfidenceFromSession(state.topics, updated, Date.now());
    if (topicSync.changed) {
      state.topics = topicSync.topics;
      persistPromise(
        storageClient.saveTopic(topicSync.updatedTopic).then(function (ok) {
          if (ok) broadcastSync("topics");
          return ok;
        })
      );
    }
  }
  renderModeSelector();
  renderStampEditControls();
  renderStampTopic(stamp);
  renderTodayAndStreak();
  renderTimerLive(Date.now());
  if (state.currentView === "insights") {
    renderSessionModes();
    renderStudyLog();
  }
}

function renderStampEditControls() {
  if (!state.blockComplete) {
    return;
  }
  const currentMode = Core.normalizeSessionMode(state.blockComplete.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
  for (let i = 0; i < elements.stampModeButtons.length; i += 1) {
    const btn = elements.stampModeButtons[i];
    const mode = btn.getAttribute("data-stamp-mode");
    btn.setAttribute("aria-pressed", mode === currentMode ? "true" : "false");
  }
  const currentConfidence = Core.normalizeConfidenceLevel(state.blockComplete.confidence);
  for (let i = 0; i < elements.stampConfidenceButtons.length; i += 1) {
    const btn = elements.stampConfidenceButtons[i];
    const level = btn.getAttribute("data-confidence");
    btn.setAttribute("aria-pressed", level === currentConfidence ? "true" : "false");
  }
  if (elements.stampNoteInput && document.activeElement !== elements.stampNoteInput) {
    elements.stampNoteInput.value = state.blockComplete.note || "";
  }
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

  const nowMs = Date.now();
  const endMs = isCompletedBlock ? Core.getCountdownEndMs(state.activeSession, nowMs) : nowMs;
  const isLate = nowMs - endMs > LATE_FINISH_MS;
  const outcome = Core.computeFinishOutcome(state.activeSession, endMs, {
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
    setSequenceRun(null);
    renderAll();
    showToast("Too short to save", { durationMs: TOAST_INFO_DURATION_MS });
    return;
  }

  const savedSession = outcome.savedSession;
  let completedRevisionSnapshot = null;
  if (previousActiveSession.revisionId) {
    for (let i = 0; i < state.revisionQueue.length; i += 1) {
      if (
        state.revisionQueue[i].id === previousActiveSession.revisionId &&
        state.revisionQueue[i].completedAt === null
      ) {
        completedRevisionSnapshot = Object.assign({}, state.revisionQueue[i]);
        state.revisionQueue[i] = Core.completeRevisionItem(state.revisionQueue[i], Date.now());
        saveRevisionQueue(state.revisionQueue);
        break;
      }
    }
  }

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

    // If running inside a Sequence, advance straight to the next scheduled step (or complete).
    if (state.sequenceRun !== null) {
      const adv = Core.advanceSequenceRun(state.sequenceRun);
      if (state.soundEnabled && !isLate) {
        playBlockCompleteChime();
      }
      state.lateRounds = isLate ? state.lateRounds + 1 : 0;
      if (isLate) {
        showToast(
          state.lateRounds === 1
            ? "A round finished while you were away"
            : state.lateRounds + " rounds finished while you were away",
          { durationMs: TOAST_INFO_DURATION_MS }
        );
      }
      maybeRequestPersistentStorage();
      if (!adv.done) {
        startSequenceStepAt(adv.nextRun, endMs);
        return;
      }
      setSequenceRun(null);
      const resolvedMode =
        Core.normalizeSessionMode(previousActiveSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
      state.selectedLabel = sessionLabel;
      state.selectedMode = resolvedMode;
      state.blockComplete = {
        kind: "block",
        sessionId: savedSession.id,
        label: sessionLabel,
        mode: resolvedMode,
        note: savedSession.note || "",
        confidence: Core.normalizeConfidenceLevel(savedSession.confidence),
        durationSeconds: durationSeconds,
        blockMinutes: blockMinutes,
        breakMinutes: Core.getRecommendedBreakMinutes(blockMinutes),
        previousActiveSession: previousActiveSession,
        scheduledRevisionId: null,
        scheduledRevisionDays: null,
        completedRevisionSnapshot: completedRevisionSnapshot,
      };
      hideBreakCompleteCue();
      renderAll();
      if (!isLate) {
        showToast("All rounds done", { durationMs: TOAST_INFO_DURATION_MS });
      }
      return;
    }

    const resolvedBlockMode =
      Core.normalizeSessionMode(previousActiveSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.selectedLabel = sessionLabel;
    state.selectedMode = resolvedBlockMode;
    state.blockComplete = {
      kind: "block",
      sessionId: savedSession.id,
      label: sessionLabel,
      mode: resolvedBlockMode,
      note: savedSession.note || "",
      confidence: Core.normalizeConfidenceLevel(savedSession.confidence),
      durationSeconds: durationSeconds,
      blockMinutes: blockMinutes,
      breakMinutes: Core.getRecommendedBreakMinutes(blockMinutes),
      previousActiveSession: previousActiveSession,
      scheduledRevisionId: null,
      scheduledRevisionDays: null,
      completedRevisionSnapshot: completedRevisionSnapshot,
    };
    hideBreakCompleteCue();
    renderAll();
    maybeRequestPersistentStorage();
    if (state.soundEnabled && !isLate) {
      playBlockCompleteChime();
    }
    return;
  }

  // Manual finish exits any active sequence so user sees the debrief stamp.
  setSequenceRun(null);

  state.sessions.push(savedSession);
  invalidateTodayLoggedCache();
  persistSessionPut(savedSession);

  const elapsedMinutes = Math.max(1, Math.round(durationSeconds / 60));
  const resolvedSwMode =
    Core.normalizeSessionMode(previousActiveSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
  state.selectedLabel = sessionLabel;
  state.selectedMode = resolvedSwMode;
  state.blockComplete = {
    kind: "stopwatch",
    sessionId: savedSession.id,
    label: sessionLabel,
    mode: resolvedSwMode,
    note: savedSession.note || "",
    confidence: Core.normalizeConfidenceLevel(savedSession.confidence),
    durationSeconds: durationSeconds,
    blockMinutes: elapsedMinutes,
    breakMinutes: Core.getRecommendedBreakMinutes(elapsedMinutes),
    previousActiveSession: previousActiveSession,
    scheduledRevisionId: null,
    scheduledRevisionDays: null,
    completedRevisionSnapshot: completedRevisionSnapshot,
  };
  hideBreakCompleteCue();
  renderAll();
  maybeRequestPersistentStorage();
}

function toggleStampRevision(days) {
  if (!state.blockComplete) {
    return;
  }
  const stamp = state.blockComplete;
  const intervalDays = Math.max(1, Math.round(Number(days) || 1));

  // Clicking the already-scheduled chip cancels it.
  if (stamp.scheduledRevisionId && stamp.scheduledRevisionDays === intervalDays) {
    state.revisionQueue = state.revisionQueue.filter(function (item) {
      return item.id !== stamp.scheduledRevisionId;
    });
    stamp.scheduledRevisionId = null;
    stamp.scheduledRevisionDays = null;
    saveRevisionQueue(state.revisionQueue);
    renderTimerControls();
    renderTodayAndStreak();
    return;
  }

  // Replace previous chip selection from this stamp rather than stacking duplicates.
  if (stamp.scheduledRevisionId) {
    state.revisionQueue = state.revisionQueue.filter(function (item) {
      return item.id !== stamp.scheduledRevisionId;
    });
  }

  const topic = String(stamp.note || "").trim() || stamp.label;
  const created = Core.createRevisionItem(
    {
      subject: stamp.label,
      topic: topic,
      intervalDays: intervalDays,
      createdFromSessionId: stamp.sessionId,
    },
    { crypto: window.crypto, nowMs: Date.now(), referenceDate: new Date() }
  );
  if (created.valid) {
    state.revisionQueue.push(created.item);
    stamp.scheduledRevisionId = created.item.id;
    stamp.scheduledRevisionDays = intervalDays;
    saveRevisionQueue(state.revisionQueue);
  }
  renderTimerControls();
  renderTodayAndStreak();
}

function undoBlockComplete() {
  if (!state.blockComplete) {
    return;
  }
  if (state.stampNoteSaveTimeoutId !== null) {
    window.clearTimeout(state.stampNoteSaveTimeoutId);
    state.stampNoteSaveTimeoutId = null;
  }
  const stamp = state.blockComplete;
  state.blockComplete = null;
  if (state.lastCompletedBlockSessionId === stamp.sessionId) {
    state.lastCompletedBlockSessionId = null;
  }

  if (stamp.scheduledRevisionId) {
    state.revisionQueue = state.revisionQueue.filter(function (item) {
      return item.id !== stamp.scheduledRevisionId;
    });
    saveRevisionQueue(state.revisionQueue);
  }
  if (stamp.completedRevisionSnapshot) {
    for (let i = 0; i < state.revisionQueue.length; i += 1) {
      if (state.revisionQueue[i].id === stamp.completedRevisionSnapshot.id) {
        state.revisionQueue[i] = stamp.completedRevisionSnapshot;
        saveRevisionQueue(state.revisionQueue);
        break;
      }
    }
  }

  state.sessions = state.sessions.filter(function (session) {
    return session.id !== stamp.sessionId;
  });
  invalidateTodayLoggedCache();
  persistSessionDelete(stamp.sessionId);

  if (stamp.kind === "stopwatch" && stamp.previousActiveSession) {
    state.activeSession = stamp.previousActiveSession;
    state.selectedLabel = stamp.previousActiveSession.label;
    state.selectedMode =
      Core.normalizeSessionMode(stamp.previousActiveSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.sessionNoteDraft = stamp.previousActiveSession.note || "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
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
    state.selectedMode = Core.normalizeSessionMode(stamp.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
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
  setSequenceRun(null);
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

function ensureValidSelectedLabel() {
  if (!Array.isArray(state.labels) || state.labels.length === 0) {
    state.labels = DEFAULT_LABELS.slice();
  }
  if (state.activeSession !== null) {
    state.selectedLabel = state.activeSession.label;
    return state.selectedLabel;
  }
  if (state.labels.indexOf(state.selectedLabel) !== -1) {
    return state.selectedLabel;
  }
  if (typeof state.selectedLabel === "string" && state.selectedLabel.length > 0) {
    const lower = state.selectedLabel.toLowerCase();
    for (let i = 0; i < state.labels.length; i += 1) {
      if (state.labels[i].toLowerCase() === lower) {
        state.selectedLabel = state.labels[i];
        return state.selectedLabel;
      }
    }
  }
  state.selectedLabel = state.labels[0];
  return state.selectedLabel;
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
  if (trimmed.length > Core.LIMITS.MAX_SUBJECT_LENGTH) {
    setFeedback(
      feedbackElement,
      "Subject name must be " + Core.LIMITS.MAX_SUBJECT_LENGTH + " characters or fewer.",
      "error"
    );
    return false;
  }
  if (state.labels.length >= Core.LIMITS.MAX_SUBJECTS) {
    setFeedback(
      feedbackElement,
      "Maximum of " + Core.LIMITS.MAX_SUBJECTS + " subjects reached.",
      "error"
    );
    return false;
  }

  state.labels.push(trimmed);
  saveLabels(state.labels);
  setTopicsHidden(trimmed, false);

  if (state.activeSession === null) {
    state.selectedLabel = trimmed;
    state.pendingTopicId = null;
    applyPickToPomodoro();
    setFeedback(feedbackElement, "", "");
  } else {
    setFeedback(feedbackElement, "Added " + trimmed + ".", "success");
  }

  renderLabels();
  renderTimerLive(Date.now());
  renderSequenceBuilder();
  if (state.currentView === "insights") {
    renderStudyLog();
  }
  return true;
}

function renameLabel(oldLabel, rawNewName, feedbackElement) {
  const feedback = feedbackElement || elements.settingsLabelFeedback;
  const result = Core.renameSubjectAcrossState(
    {
      labels: state.labels,
      labelTargets: state.labelTargets,
      sessions: state.sessions,
      revisionQueue: state.revisionQueue,
      sequenceSteps: state.sequenceSteps,
      activeSession: state.activeSession,
      blockComplete: state.blockComplete,
      topics: state.topics,
      weeklyReviews: state.weeklyReviews,
    },
    oldLabel,
    rawNewName
  );
  if (!result.valid) {
    setFeedback(feedback, result.error, "error");
    return false;
  }

  state.editingLabelName = null;
  setFeedback(feedback, "", "");

  if (result.unchanged) {
    renderLabels();
    return true;
  }

  const nextName = result.name;
  state.labels = result.labels;
  state.labelTargets = result.labelTargets;
  state.sessions = result.sessions;
  state.revisionQueue = result.revisionQueue;
  state.sequenceSteps = result.sequenceSteps;
  state.activeSession = result.activeSession;
  state.blockComplete = result.blockComplete;
  invalidateTodayLoggedCache();
  if (result.changedTopics > 0) {
    state.topics = result.topics;
    persistTopics();
  }
  savePlanner({
    items: state.planner.items.map(function (item) {
      return item.subject === oldLabel ? Object.assign({}, item, { subject: nextName }) : item;
    }),
  });

  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);
  if (result.changedSessions > 0) {
    saveAllSessionsAtomic(state.sessions);
  }
  if (result.changedRevisions > 0) {
    saveRevisionQueue(state.revisionQueue);
  }
  if (result.changedSequenceSteps > 0) {
    saveSequenceSteps(state.sequenceSteps);
  }
  if (result.activeSessionChanged) {
    saveActiveSession(state.activeSession);
  }

  if (state.selectedLabel === oldLabel) {
    state.selectedLabel = nextName;
  }
  if (state.logFilterSubject === oldLabel) {
    state.logFilterSubject = nextName;
  }

  renderAll();
  return true;
}

function persistTopics() {
  persistPromise(
    storageClient.saveTopics(state.topics).then(function (ok) {
      if (ok) broadcastSync("topics");
      return ok;
    })
  );
}

function setTopicsHidden(subject, hidden) {
  const now = Date.now();
  state.topics = state.topics.map(function (topic) {
    return topic.subject.toLowerCase() === subject.toLowerCase() && topic.hidden !== hidden
      ? Object.assign({}, topic, { hidden: hidden, updatedAt: now })
      : topic;
  });
  persistTopics();
}

// Removing a subject takes it off the map and out of the plan. Study time already
// logged stays, and Undo (or adding the subject again) brings its topics back.
function deleteLabel(labelToDelete) {
  if (state.labels.length <= 1) {
    setFeedback(elements.settingsLabelFeedback, "Keep at least one subject.", "error");
    return;
  }
  const before = {
    labels: state.labels,
    labelTargets: state.labelTargets,
    topics: state.topics,
    items: state.planner.items,
  };
  const saveSubjects = function () {
    saveLabels(state.labels);
    saveLabelTargets(state.labelTargets);
    ensureValidSelectedLabel();
    setFeedback(elements.settingsLabelFeedback, "", "");
    renderAll();
  };

  state.labels = state.labels.filter(function (label) {
    return label !== labelToDelete;
  });
  if (state.editingLabelName === labelToDelete) {
    state.editingLabelName = null;
  }
  state.labelTargets = Core.syncLabelTargetsOnDelete(state.labelTargets, labelToDelete);
  setTopicsHidden(labelToDelete, true);
  savePlanner({
    items: before.items.filter(function (item) {
      return item.subject !== labelToDelete;
    }),
  });
  if (state.activeSession === null && state.selectedLabel === labelToDelete) {
    state.selectedLabel = state.labels[0];
  }
  saveSubjects();

  showToast("Removed " + labelToDelete, {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      state.labels = before.labels;
      state.labelTargets = before.labelTargets;
      state.topics = before.topics;
      persistTopics();
      savePlanner({ items: before.items });
      saveSubjects();
    },
  });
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
  renderPlanLead();
  renderSequenceBuilder();
  if (state.currentView === "insights") {
    renderSubjectBreakdown();
  }
  return true;
}

function updateExamDate() {
  const normalized = Core.normalizeExam({
    name: state.exam ? state.exam.name : getExamPack("upsc").shortName,
    date: elements.examDateInput.value.trim(),
  });
  if (!normalized) {
    setFeedback(elements.examFeedback, "Enter a valid date.", "error");
    return;
  }
  state.exam = normalized;
  saveExam(state.exam);
  setFeedback(elements.examFeedback, "", "");
  renderExamSettings();
}

function getExamPack(packId) {
  if (!packId || !window.DFTExamPacks || typeof window.DFTExamPacks.getExamPackById !== "function") {
    return null;
  }
  return window.DFTExamPacks.getExamPackById(packId);
}

function commitExamPreset(plan, packId) {
  state.exam = plan.exam;
  const datedPack = getExamPack(packId);
  if (
    !state.exam.date &&
    datedPack &&
    datedPack.officialExamDate >= getLocalDateString(new Date())
  ) {
    state.exam.date = datedPack.officialExamDate;
  }
  state.goalMinutes = plan.goalMinutes;
  state.labels = plan.labels.slice();
  state.labelTargets = Object.assign({}, plan.labelTargets);

  saveExam(state.exam);
  saveGoalMinutes(state.goalMinutes);
  saveLabels(state.labels);
  saveLabelTargets(state.labelTargets);

  let toastMessage = state.exam.name + " is ready";
  const pack = getExamPack(packId);
  if (pack) {
    const packMerge = Core.applyExamPackTopics(state.topics, pack, Date.now());
    // Topics from any other exam stay saved, but leave the map.
    const packKeys = getPackTopicKeys(pack.id);
    packMerge.topics = packMerge.topics.map(function (topic) {
      return topic.packTopicKey && !packKeys.has(topic.packTopicKey)
        ? Object.assign({}, topic, { hidden: true })
        : topic;
    });
    state.topics = packMerge.topics;
    state.activePackId = pack.id;
    state.activePackVersion = pack.version;
    persistPromise(
      storageClient.saveTopics(packMerge.topics).then(function (ok) {
        if (ok) broadcastSync("topics");
        return ok;
      })
    );
    persistPromise(
      storageClient.saveSetting("activePackId", pack.id).then(function (ok) {
        if (ok) broadcastSync("settings");
        return ok;
      })
    );
    persistPromise(
      storageClient.saveSetting("activePackVersion", pack.version).then(function (ok) {
        if (ok) broadcastSync("settings");
        return ok;
      })
    );
    toastMessage =
      packMerge.addedCount > 0
        ? state.exam.name + " is ready, " + packMerge.addedCount + " topics added"
        : state.exam.name + " is ready, your progress is kept";
  }

  if (state.activeSession === null) {
    state.selectedLabel = state.labels[0];
  }

  elements.examDateInput.value = state.exam.date;
  syncGoalPickerInputs();
  renderAll();
  showToast(toastMessage, { durationMs: TOAST_INFO_DURATION_MS });
}

function applyExamPreset(presetConfig) {
  const plan = Core.planExamPresetSwitch(
    {
      exam: state.exam,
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

  const packId = presetConfig && typeof presetConfig.packId === "string" ? presetConfig.packId : null;
  if (plan.unmatchedSessionSubjects.length > 0) {
    const shown = plan.unmatchedSessionSubjects.slice(0, 3);
    const remaining = plan.unmatchedSessionSubjects.length - shown.length;
    const subjectSummary =
      remaining > 0 ? shown.join(", ") + " +" + remaining + " more" : shown.join(", ");
    openConfirmDialog({
      title: "Use the UPSC syllabus?",
      message:
        "This replaces your subjects, topics and weekly hours. Past sessions under " +
        subjectSummary +
        " stay in your Study log.",
      confirmLabel: "Use UPSC",
      destructive: false,
      onConfirm: function () {
        commitExamPreset(plan, packId);
      },
    });
    return;
  }

  commitExamPreset(plan, packId);
}

// ==========================================================================
// 6. Backup Export & Import (backward-compatible, duplicate-free merge)
// ==========================================================================
function exportBackupJson() {
  try {
    const exportedAtIso = new Date().toISOString();
    const backupData = Core.buildBackupPayload({
      goalMinutes: state.goalMinutes,
      labels: state.labels,
      sessions: state.sessions,
      exam: state.exam,
      labelTargets: state.labelTargets,
      mockTests: state.mockTests,
      revisionQueue: state.revisionQueue,
      planner: state.planner,
      topics: state.topics,
      weeklyReviews: state.weeklyReviews,
      activePackId: state.activePackId,
      activePackVersion: state.activePackVersion,
      setupMode: state.setupMode,
      setupCompletedAt: state.setupCompletedAt,
      sequenceSteps: state.sequenceSteps,
      timerMode: state.timerMode,
      countdownMinutes: state.countdownMinutes,
      lastStudyMode: state.lastStudyMode,
      audioPrefs: state.audioPrefs,
      soundEnabled: state.soundEnabled,
      keepAwake: state.keepAwake,
      theme: state.themePreference,
      exportedAt: exportedAtIso,
      crypto: window.crypto,
    });

    const jsonText = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonText], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const fileName = "paperlamp-backup-" + getLocalDateString(new Date()) + ".json";

    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    window.setTimeout(function () {
      URL.revokeObjectURL(objectUrl);
    }, 1000);

    state.lastBackupAt = exportedAtIso;
    saveLastBackupAt(exportedAtIso);
    renderStorageBackupStatus();
    setFeedback(elements.backupFeedback, "Exported " + fileName, "success");
  } catch (error) {
    console.warn("Could not export backup JSON:", error);
    setFeedback(elements.backupFeedback, "Could not export backup.", "error");
  }
}

function exportSessionsCsv() {
  try {
    const csvText = Core.sessionsToCsv(state.sessions);
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const fileName = "paperlamp-sessions-" + getLocalDateString(new Date()) + ".csv";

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
    console.warn("Could not export CSV:", error);
    setFeedback(elements.backupFeedback, "Could not export CSV.", "error");
  }
}

function handleImportFileChange(event) {
  const files = event.target.files;
  if (!files || files.length === 0) {
    return;
  }

  const file = files[0];
  if (file && typeof file.size === "number" && file.size > Core.LIMITS.MAX_IMPORT_BYTES) {
    elements.importFileInput.value = "";
    const msg = "Import failed: backup file exceeds 5 MB limit.";
    setFeedback(elements.backupFeedback, msg, "error");
    showToast(msg, { durationMs: TOAST_INFO_DURATION_MS });
    return;
  }
  const reader = new FileReader();

  reader.onload = function () {
    elements.importFileInput.value = "";

    let parsed = null;
    try {
      parsed = JSON.parse(String(reader.result));
    } catch (error) {
      setFeedback(elements.backupFeedback, "Invalid JSON file.", "error");
      showToast("Invalid JSON file.", { durationMs: TOAST_INFO_DURATION_MS });
      return;
    }

    const validation = Core.validateAndMigrateBackup(parsed, { crypto: window.crypto });
    if (!validation.valid) {
      const errMsg = "Import failed: " + validation.error;
      setFeedback(elements.backupFeedback, errMsg, "error");
      showToast(errMsg, { durationMs: TOAST_INFO_DURATION_MS });
      return;
    }

    const preview = Core.mergeImportedBackup(
      {
        labels: state.labels,
        activeSession: state.activeSession,
        goalMinutes: state.goalMinutes,
        sessions: state.sessions,
        exam: state.exam,
        labelTargets: state.labelTargets,
        mockTests: state.mockTests,
        revisionQueue: state.revisionQueue,
        planner: state.planner,
        topics: state.topics,
        weeklyReviews: state.weeklyReviews,
        activePackId: state.activePackId,
        activePackVersion: state.activePackVersion,
        setupMode: state.setupMode,
        setupCompletedAt: state.setupCompletedAt,
        sequenceSteps: state.sequenceSteps,
        timerMode: state.timerMode,
        countdownMinutes: state.countdownMinutes,
        lastStudyMode: state.lastStudyMode,
        audioPrefs: state.audioPrefs,
        soundEnabled: state.soundEnabled,
        keepAwake: state.keepAwake,
        theme: state.themePreference,
      },
      validation
    );
    const summaryParts = [
      preview.addedCount + " new sessions",
      preview.skippedDuplicateCount + " duplicates skipped",
      preview.labels.length + " subjects",
      Core.fmtHours(preview.goalMinutes * 60) + " goal",
    ];
    if (preview.addedMocksCount > 0) {
      summaryParts.push(preview.addedMocksCount + " mocks");
    }
    if (preview.addedRevisionsCount > 0) {
      summaryParts.push(preview.addedRevisionsCount + " revisions");
    }
    const summary = summaryParts.join(" · ");

    openConfirmDialog({
      title: "Import backup",
      message: summary,
      confirmLabel: "Merge",
      destructive: false,
      onConfirm: async function () {
        if (storageClient.getBackend() === "blocked") {
          setFeedback(
            elements.backupFeedback,
            "Database access is blocked by another tab. Close other tabs and reload before importing.",
            "error"
          );
          return;
        }

        let currentForMerge = {
          labels: state.labels,
          activeSession: state.activeSession,
          goalMinutes: state.goalMinutes,
          sessions: state.sessions,
          exam: state.exam,
          labelTargets: state.labelTargets,
          mockTests: state.mockTests,
          revisionQueue: state.revisionQueue,
          planner: state.planner,
          topics: state.topics,
          weeklyReviews: state.weeklyReviews,
          activePackId: state.activePackId,
          activePackVersion: state.activePackVersion,
          setupMode: state.setupMode,
          setupCompletedAt: state.setupCompletedAt,
          sequenceSteps: state.sequenceSteps,
          timerMode: state.timerMode,
          countdownMinutes: state.countdownMinutes,
          lastStudyMode: state.lastStudyMode,
          audioPrefs: state.audioPrefs,
          soundEnabled: state.soundEnabled,
          keepAwake: state.keepAwake,
          theme: state.themePreference,
        };

        try {
          const fresh = await Promise.all([
            storageClient.getSessions(),
            storageClient.getLabels(),
            storageClient.getSettings(),
            storageClient.getTopics(),
            storageClient.getWeeklyReviews(),
          ]);
          const freshSessions = Array.isArray(fresh[0]) ? fresh[0] : state.sessions;
          const freshLabels =
            Array.isArray(fresh[1]) && fresh[1].length > 0 ? fresh[1] : state.labels;
          const freshSettings = fresh[2] || {};
          const freshTopics = Array.isArray(fresh[3]) ? fresh[3] : state.topics;
          const freshWeeklyReviews = Array.isArray(fresh[4]) ? fresh[4] : state.weeklyReviews;
          currentForMerge = {
            labels: freshLabels,
            activeSession: state.activeSession,
            goalMinutes: Core.normalizeGoalMinutes(freshSettings.goalMinutes).goalMinutes,
            sessions: freshSessions,
            exam: Core.normalizeExam(freshSettings.exam),
            labelTargets: Core.normalizeLabelTargets(freshSettings.labelTargets, freshLabels),
            mockTests: Array.isArray(freshSettings.mockTests)
              ? freshSettings.mockTests
              : state.mockTests,
            revisionQueue: Array.isArray(freshSettings.revisionQueue)
              ? freshSettings.revisionQueue
              : state.revisionQueue,
            planner: freshSettings.planner,
            topics: freshTopics,
            weeklyReviews: freshWeeklyReviews,
            activePackId: Core.normalizeActivePackId(freshSettings.activePackId),
            activePackVersion: Core.normalizeActivePackVersion(freshSettings.activePackVersion),
            setupMode: Core.normalizeSetupMode(freshSettings.setupMode),
            setupCompletedAt: Core.normalizeSetupCompletedAt(freshSettings.setupCompletedAt),
            sequenceSteps: Core.normalizeSequenceSteps(
              freshSettings.sequenceSteps,
              freshLabels,
              freshLabels[0]
            ),
            timerMode: Core.normalizeTimerMode(freshSettings.timerMode),
            countdownMinutes: Core.normalizeCountdownMinutes(freshSettings.countdownMinutes),
            lastStudyMode:
              Core.normalizeSessionMode(freshSettings.lastStudyMode) || Core.DEFAULT_STUDY_MODE,
            audioPrefs: Core.normalizeAudioPrefs(freshSettings.audioPrefs),
            soundEnabled: Core.normalizeSoundEnabled(freshSettings.soundEnabled),
            keepAwake: Core.normalizeKeepAwake(freshSettings.keepAwake),
            theme: Core.normalizeThemePreference(freshSettings.theme),
          };
        } catch (error) {
          console.warn("Could not reload latest state before backup import:", error);
        }

        const merged = Core.mergeImportedBackup(currentForMerge, validation);
        state.labels = merged.labels;
        state.goalMinutes = merged.goalMinutes;
        state.sessions = merged.sessions;
        invalidateTodayLoggedCache();
        state.exam = merged.exam;
        state.labelTargets = merged.labelTargets;
        state.mockTests = merged.mockTests;
        state.revisionQueue = merged.revisionQueue;
        state.planner = merged.planner;
        state.topics = merged.topics;
        state.weeklyReviews = merged.weeklyReviews;
        state.activePackId = merged.activePackId;
        state.activePackVersion = merged.activePackVersion;
        state.setupMode = merged.setupMode;
        state.setupCompletedAt = merged.setupCompletedAt;
        state.sequenceSteps = merged.sequenceSteps;
        if (state.activeSession === null && state.breakSession === null) {
          state.timerMode = merged.timerMode;
        }
        state.countdownMinutes = merged.countdownMinutes;
        state.lastStudyMode = merged.lastStudyMode;
        state.audioPrefs = merged.audioPrefs;
        state.soundEnabled = merged.soundEnabled;
        state.keepAwake = merged.keepAwake;
        if (merged.theme !== state.themePreference) {
          state.themePreference = merged.theme;
          if (merged.theme === "light" || merged.theme === "dark") {
            document.documentElement.setAttribute("data-theme", merged.theme);
          } else {
            document.documentElement.removeAttribute("data-theme");
          }
          updateThemeColorMeta();
        }

        if (state.activeSession === null) {
          ensureValidSelectedLabel();
        }

        syncGoalPickerInputs();
        renderAll();

        try {
          const ok = await storageClient.importData({
            labels: state.labels,
            goalMinutes: state.goalMinutes,
            sessions: state.sessions,
            exam: state.exam,
            labelTargets: state.labelTargets,
            mockTests: state.mockTests,
            revisionQueue: state.revisionQueue,
            planner: state.planner,
            topics: state.topics,
            weeklyReviews: state.weeklyReviews,
            activePackId: state.activePackId,
            activePackVersion: state.activePackVersion,
            setupMode: state.setupMode,
            setupCompletedAt: state.setupCompletedAt,
            sequenceSteps: merged.sequenceSteps,
            timerMode: merged.timerMode,
            countdownMinutes: merged.countdownMinutes,
            lastStudyMode: merged.lastStudyMode,
            audioPrefs: merged.audioPrefs,
            soundEnabled: merged.soundEnabled,
            keepAwake: merged.keepAwake,
            theme: merged.theme,
          });
          if (ok) {
            broadcastSync("import");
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
        } catch (error) {
          console.warn("Could not save imported backup:", error);
          setFeedback(elements.backupFeedback, "Could not save all imported data.", "error");
        }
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
  return getActiveOpenDialog() !== null;
}

function getActiveOpenDialog() {
  const stack = [
    elements.confirmBackdrop,
    elements.mockDialogBackdrop,
    elements.revisionDialogBackdrop,
    elements.shareBackdrop,
    elements.sessionDialogBackdrop,
    elements.shortcutsBackdrop,
  ];
  for (let i = 0; i < stack.length; i += 1) {
    const backdrop = stack[i];
    if (backdrop && !backdrop.hidden) {
      return backdrop.querySelector('[role="dialog"]') || backdrop;
    }
  }
  return null;
}

function getFocusableElements(container) {
  if (!container) {
    return [];
  }
  const candidates = container.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const visible = [];
  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (el.hidden || el.closest("[hidden]")) {
      continue;
    }
    if (el.offsetParent === null && window.getComputedStyle(el).position !== "fixed") {
      continue;
    }
    visible.push(el);
  }
  return visible;
}

function trapFocusInDialog(event) {
  if (event.key !== "Tab") {
    return false;
  }
  const dialog = getActiveOpenDialog();
  if (!dialog) {
    return false;
  }
  const focusable = getFocusableElements(dialog);
  if (focusable.length === 0) {
    event.preventDefault();
    return true;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (!dialog.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return true;
  }
  if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return true;
}

function getInstallGuideSteps(platform) {
  if (platform === "ios") {
    return [
      [["strong", "Tap Share"], ["text", " in Safari"]],
      [["strong", 'Tap "Add to Home Screen"']],
    ];
  }
  if (platform === "android") {
    return [
      [["strong", "Open browser menu"], ["text", " in the top-right corner"]],
      [["strong", 'Tap "Install app"'], ["text", " or "], ["strong", '"Add to Home screen"']],
    ];
  }
  return [
    [["strong", "Open browser menu"], ["text", " or click the install icon in the address bar"]],
    [["strong", 'Choose "Install Paperlamp"'], ["text", " to launch standalone"]],
  ];
}

function populateInstallGuide(container) {
  if (!container) {
    return;
  }
  const platform = Core.detectInstallPlatform(
    window.navigator.userAgent,
    window.navigator.maxTouchPoints
  );
  const steps = getInstallGuideSteps(platform);
  container.textContent = "";
  container.setAttribute("data-platform", platform);

  for (let i = 0; i < steps.length; i += 1) {
    const row = document.createElement("div");
    row.className = "install-banner-guide-step";

    const num = document.createElement("span");
    num.className = "install-banner-step-num tabular-nums";
    num.textContent = String(i + 1);

    const copy = document.createElement("span");
    copy.className = "install-banner-guide-copy";
    const segments = steps[i];
    for (let j = 0; j < segments.length; j += 1) {
      if (segments[j][0] === "strong") {
        const strong = document.createElement("strong");
        strong.textContent = segments[j][1];
        copy.appendChild(strong);
      } else {
        copy.appendChild(document.createTextNode(segments[j][1]));
      }
    }

    row.appendChild(num);
    row.appendChild(copy);
    container.appendChild(row);
  }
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

function renderManualSessionConfidence() {
  const current = Core.normalizeConfidenceLevel(state.manualSessionConfidence);
  for (let i = 0; i < elements.manualConfidenceButtons.length; i += 1) {
    const btn = elements.manualConfidenceButtons[i];
    const level = btn.getAttribute("data-manual-confidence");
    btn.setAttribute("aria-pressed", level === current ? "true" : "false");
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

function renderManualSessionSource() {
  for (let i = 0; i < elements.manualSourceButtons.length; i += 1) {
    const btn = elements.manualSourceButtons[i];
    const src = btn.getAttribute("data-manual-source");
    btn.setAttribute("aria-pressed", src === state.manualSessionSource ? "true" : "false");
    btn.disabled = true;
  }
}

function formatSessionTimeInputValue(session) {
  const startMs =
    typeof session.startedAtOriginal === "number" &&
    Number.isFinite(session.startedAtOriginal) &&
    session.startedAtOriginal >= 0
      ? session.startedAtOriginal
      : Math.max(0, session.createdAt - session.durationSeconds * 1000);
  const d = new Date(startMs);
  return Core.padTwoDigits(d.getHours()) + ":" + Core.padTwoDigits(d.getMinutes());
}

function openSessionDialog(sessionToEdit, topic) {
  const isEditing = Boolean(sessionToEdit && sessionToEdit.id);
  // Timed sessions are immutable verified focus proof (delete only; never editable).
  if (isEditing && !Core.isOfflineSession(sessionToEdit)) {
    return;
  }

  state.dialogLastFocus = document.activeElement;
  setFeedback(elements.manualSessionFeedback, "", "");

  if (isEditing) {
    state.editingSessionId = sessionToEdit.id;
    elements.sessionDialogTitle.textContent = "Edit offline session";
    elements.manualSessionSaveButton.textContent = "Save changes";
    populateManualSubjectOptions(sessionToEdit.label);
    renderManualTopicOptions(sessionToEdit.topicId);
    elements.manualSessionDate.value = sessionToEdit.date;
    if (elements.manualSessionTime) {
      elements.manualSessionTime.value = formatSessionTimeInputValue(sessionToEdit);
    }
    elements.manualSessionMinutes.value = String(
      Math.max(1, Math.round(sessionToEdit.durationSeconds / 60))
    );
    state.manualSessionMode =
      Core.normalizeSessionMode(sessionToEdit.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.manualSessionConfidence = Core.normalizeConfidenceLevel(sessionToEdit.confidence);
    state.manualSessionSource = "offline";
    elements.manualSessionNote.value = Core.normalizeSessionNote(sessionToEdit.note);
  } else {
    state.editingSessionId = null;
    elements.sessionDialogTitle.textContent = "Log offline study";
    elements.manualSessionSaveButton.textContent = "Save offline session";
    const defaultLabel = topic ? topic.subject : state.selectedLabel || state.labels[0] || "General";
    populateManualSubjectOptions(defaultLabel);
    renderManualTopicOptions(topic ? topic.id : state.pendingTopicId);
    const now = new Date();
    elements.manualSessionDate.value = getLocalDateString(now);
    if (elements.manualSessionTime) {
      elements.manualSessionTime.value =
        Core.padTwoDigits(now.getHours()) + ":" + Core.padTwoDigits(now.getMinutes());
    }
    elements.manualSessionMinutes.value = "45";
    state.manualSessionMode =
      Core.normalizeSessionMode(state.selectedMode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.manualSessionConfidence = null;
    state.manualSessionSource = "offline";
    elements.manualSessionNote.value = "";
  }

  elements.manualSessionDate.disabled = false;
  elements.manualSessionMinutes.disabled = false;
  if (elements.manualSessionTime) {
    elements.manualSessionTime.disabled = false;
  }
  elements.manualDurationChipsWrap.hidden = false;
  elements.manualSessionLockNote.hidden = true;
  if (elements.manualSourceField) {
    elements.manualSourceField.hidden = !isEditing;
  }

  renderManualSessionMode();
  renderManualSessionConfidence();
  renderManualSessionSource();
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
    confidence: state.manualSessionConfidence,
    note: elements.manualSessionNote.value,
    topicId: elements.manualSessionTopic.value,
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

    const existing = state.sessions[existingIndex];
    if (!Core.isOfflineSession(existing)) {
      setFeedback(elements.manualSessionFeedback, "Timed sessions cannot be edited.", "error");
      return;
    }
    const patch = {
      label: payload.label,
      date: payload.date,
      startTime: elements.manualSessionTime ? elements.manualSessionTime.value : "",
      durationMinutes: payload.durationMinutes,
      mode: payload.mode,
      confidence: payload.confidence,
      note: payload.note,
      topicId: payload.topicId,
    };
    const updatedResult = Core.updateSessionRecord(existing, patch);
    if (!updatedResult.valid) {
      setFeedback(elements.manualSessionFeedback, updatedResult.error, "error");
      return;
    }

    state.sessions[existingIndex] = updatedResult.session;
    invalidateTodayLoggedCache();
    persistSessionPut(updatedResult.session);
    if (updatedResult.session.topicId && updatedResult.session.confidence) {
      const topicSync = Core.syncTopicConfidenceFromSession(
        state.topics,
        updatedResult.session,
        Date.now()
      );
      if (topicSync.changed) {
        state.topics = topicSync.topics;
        persistPromise(
          storageClient.saveTopic(topicSync.updatedTopic).then(function (ok) {
            if (ok) broadcastSync("topics");
            return ok;
          })
        );
      }
    }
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
  state.litTopicId = createdResult.session.topicId || null;
  closeSessionDialog();
  renderAll();
  maybeRequestPersistentStorage();
  showToast(
    "Logged " + createdResult.session.label + " · " + Core.fmtSessionDur(createdResult.session.durationSeconds),
    { durationMs: TOAST_INFO_DURATION_MS }
  );
}

// ==========================================================================
// 7d. Share image: how long you studied, and what
// ==========================================================================
const SHARE_MAX_ROWS = 6;

function getShareSessions(scope) {
  const dates = scope === "today" ? [getLocalDateString(new Date())] : getLastSevenDateStrings();
  return state.sessions.filter(function (session) {
    return dates.includes(session.date);
  });
}

function canShareStudy() {
  return getShareSessions("week").length > 0;
}

function getShareCard() {
  const map = getSyllabusMapNow();
  return Core.buildShareCard({
    sessions: state.sessions,
    topics: state.topics,
    exam: state.exam,
    scope: state.shareScope,
    doneMinutes: map.doneMinutes,
    neededMinutes: map.neededMinutes,
    referenceDate: new Date(),
  });
}

function fitCanvasText(ctx, text, maxWidth) {
  let shown = text;
  while (shown.length > 1 && ctx.measureText(shown === text ? text : shown + "…").width > maxWidth) {
    shown = shown.slice(0, -1).trimEnd();
  }
  return shown === text ? text : shown + "…";
}

// The colours on screen, so the image always matches the app and its theme.
function readShareColors(labels) {
  const page = window.getComputedStyle(document.body);
  const swatch = document.createElement("span");
  swatch.hidden = true;
  document.body.appendChild(swatch);
  const tiles = {};
  labels.forEach(function (label) {
    swatch.setAttribute("data-ink", Core.getSubjectInk(label, state.labels).id);
    tiles[label] = window.getComputedStyle(swatch).getPropertyValue("--tile").trim();
  });
  swatch.remove();
  const read = function (name) {
    return page.getPropertyValue(name).trim();
  };
  return { bg: read("--bg"), text: read("--text"), muted: read("--muted"), idle: read("--surface-active"), tiles: tiles };
}

function drawShareWeek(ctx, days, colors, write, left, top, width, height) {
  const gap = 18;
  const barWidth = (width - gap * 6) / 7;
  const longest = Math.max.apply(null, days.map(function (day) {
    return day.seconds;
  }));
  days.forEach(function (day, index) {
    const x = left + index * (barWidth + gap);
    const middle = x + barWidth / 2;
    const isToday = index === days.length - 1;
    const name = new Date(day.date + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short" });
    write(name, middle, top + height + 44, 28, isToday ? colors.text : colors.muted, isToday ? "600" : "400", "center");
    if (day.seconds === 0) {
      ctx.fillStyle = colors.idle;
      ctx.fillRect(x, top + height - 6, barWidth, 6);
      return;
    }
    let y = top + height;
    day.parts.forEach(function (part) {
      const partHeight = Math.max(3, (part.seconds / longest) * height);
      y -= partHeight;
      ctx.fillStyle = colors.tiles[part.label];
      ctx.fillRect(x, y, barWidth, partHeight);
    });
    write(Core.fmtSessionDur(day.seconds), middle, y - 14, 25, colors.text, "500", "center");
  });
}

// The image is only as tall as what is in it.
function renderShareCanvas(card) {
  const width = 1080;
  const margin = 72;
  const inner = width - margin * 2;
  const isWeek = card.days.length > 0;
  const rows = card.rows.slice(0, SHARE_MAX_ROWS);
  const hiddenRows = card.rows.length - rows.length;
  const rowHeights = rows.map(function (row) {
    return row.topics.length > 0 ? 112 : 78;
  });
  const chartTop = 420;
  const chartHeight = isWeek ? 250 : 36;
  const rowsTop = chartTop + chartHeight + (isWeek ? 116 : 64);
  const rowsHeight = rowHeights.reduce(function (sum, height) {
    return sum + height;
  }, hiddenRows > 0 ? 56 : 0);
  const height = rowsTop + rowsHeight + 130;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const font = window.getComputedStyle(document.body).fontFamily;
  const colors = readShareColors(card.rows.map(function (row) {
    return row.label;
  }));
  const setFont = function (size, weight) {
    ctx.font = weight + " " + size + "px " + font;
  };
  const write = function (text, x, y, size, color, weight, align) {
    setFont(size, weight || "400");
    ctx.fillStyle = color;
    ctx.textAlign = align || "left";
    ctx.fillText(text, x, y);
  };

  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, width, height);
  write(card.dateText, margin, 104, 34, colors.muted);
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = "-7px";
  }
  write(card.totalText, margin - 8, 278, 184, colors.text, "600");
  if ("letterSpacing" in ctx) {
    ctx.letterSpacing = "0px";
  }
  setFont(42, "400");
  write(fitCanvasText(ctx, card.caption, inner), margin, 346, 42, colors.text);

  if (isWeek) {
    drawShareWeek(ctx, card.days, colors, write, margin, chartTop + 20, inner, chartHeight);
  } else {
    let x = margin;
    card.rows.forEach(function (row) {
      const rowWidth = (row.seconds / card.totalSeconds) * inner;
      ctx.fillStyle = colors.tiles[row.label];
      ctx.fillRect(x, chartTop, Math.max(2, rowWidth - 4), chartHeight);
      x += rowWidth;
    });
  }

  let y = rowsTop;
  rows.forEach(function (row, index) {
    ctx.fillStyle = colors.tiles[row.label];
    ctx.fillRect(margin, y + 9, 26, 26);
    const time = Core.fmtSessionDur(row.seconds);
    write(time, width - margin, y + 35, 38, colors.text, "600", "right");
    const nameWidth = inner - 48 - ctx.measureText(time).width - 24;
    setFont(38, "600");
    write(fitCanvasText(ctx, row.label, nameWidth), margin + 48, y + 35, 38, colors.text, "600");
    if (row.topics.length > 0) {
      setFont(29, "400");
      write(fitCanvasText(ctx, row.topics.join("  ·  "), inner - 48), margin + 48, y + 77, 29, colors.muted);
    }
    y += rowHeights[index];
  });
  if (hiddenRows > 0) {
    write("and " + hiddenRows + " more", margin + 48, y + 28, 29, colors.muted);
  }

  write("paperlamp", width - margin, height - 60, 34, colors.text, "600", "right");
  write(card.footer, margin, height - 60, 29, colors.muted);
  return canvas;
}

function getShareFile() {
  if (!state.shareBlob || typeof navigator.canShare !== "function") {
    return null;
  }
  const file = new File([state.shareBlob], getShareFileName(), { type: "image/png" });
  return navigator.canShare({ files: [file] }) ? file : null;
}

function getShareFileName() {
  return "paperlamp-" + getLocalDateString(new Date()) + ".png";
}

function clearShareImage() {
  if (elements.sharePreview.src.startsWith("blob:")) {
    URL.revokeObjectURL(elements.sharePreview.src);
  }
  elements.sharePreview.removeAttribute("src");
  state.shareBlob = null;
}

async function renderShareImage() {
  const scope = state.shareScope;
  elements.shareScopeButtons.forEach(function (button) {
    button.setAttribute("aria-pressed", button.getAttribute("data-share-scope") === scope ? "true" : "false");
  });
  setFeedback(elements.shareFeedback, "", "");
  await document.fonts.ready;
  const card = getShareCard();
  const canvas = renderShareCanvas(card);
  const blob = await new Promise(function (resolve) {
    canvas.toBlob(resolve, "image/png");
  });
  if (scope !== state.shareScope || elements.shareBackdrop.hidden) {
    return;
  }
  if (!blob) {
    setFeedback(elements.shareFeedback, "Could not make the image.", "error");
    return;
  }
  clearShareImage();
  state.shareBlob = blob;
  elements.sharePreview.src = URL.createObjectURL(blob);
  elements.sharePreview.alt =
    card.totalText + " " + card.caption + ". " +
    card.rows.map(function (row) {
      return row.label + " " + Core.fmtSessionDur(row.seconds);
    }).join(", ");
  elements.shareSendButton.textContent = getShareFile() ? "Send" : "Copy image";
}

function openShareDialog() {
  const studiedToday = getShareSessions("today").length > 0;
  state.dialogLastFocus = document.activeElement;
  state.shareScope = studiedToday ? "today" : "week";
  elements.shareScopeGroup.hidden = !studiedToday;
  elements.shareBackdrop.hidden = false;
  elements.shareSaveButton.focus();
  renderShareImage();
}

function closeShareDialog() {
  elements.shareBackdrop.hidden = true;
  clearShareImage();
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function saveShareImage() {
  if (!state.shareBlob) {
    return;
  }
  const link = document.createElement("a");
  link.href = elements.sharePreview.src;
  link.download = getShareFileName();
  link.click();
  setFeedback(elements.shareFeedback, "Image saved.", "success");
}

// Phones hand the image straight to WhatsApp and friends. Laptops copy it.
async function sendShareImage() {
  if (!state.shareBlob) {
    return;
  }
  const file = getShareFile();
  try {
    if (file) {
      await navigator.share({ files: [file] });
      return;
    }
    await navigator.clipboard.write([new ClipboardItem({ "image/png": state.shareBlob })]);
    setFeedback(elements.shareFeedback, "Image copied. Paste it in any chat.", "success");
  } catch (err) {
    if (err.name !== "AbortError") {
      setFeedback(elements.shareFeedback, "That did not work here. Use Save image instead.", "error");
    }
  }
}

function bindShareEvents() {
  elements.shareButton.addEventListener("click", openShareDialog);
  elements.shareCloseButton.addEventListener("click", closeShareDialog);
  elements.shareBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.shareBackdrop) {
      closeShareDialog();
    }
  });
  elements.shareScopeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      state.shareScope = button.getAttribute("data-share-scope");
      renderShareImage();
    });
  });
  elements.shareSaveButton.addEventListener("click", saveShareImage);
  elements.shareSendButton.addEventListener("click", sendShareImage);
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

function renderStorageBackupStatus() {
  if (!elements.storageBackupStatus) {
    return;
  }
  const backend =
    storageClient && typeof storageClient.getBackend === "function"
      ? storageClient.getBackend()
      : "localstorage";
  const storageLabel =
    backend === "blocked"
      ? "Saving is blocked. Reload the page."
      : backend === "memory"
        ? "Not saved: this browser is only keeping data until you close it."
        : "Saved on this device.";

  let backupLabel = "never";
  if (state.lastBackupAt) {
    const parsedDate = new Date(state.lastBackupAt);
    if (!Number.isNaN(parsedDate.getTime())) {
      backupLabel = Core.formatReadableDate(getLocalDateString(parsedDate));
    } else if (Core.isValidDateString(state.lastBackupAt)) {
      backupLabel = Core.formatReadableDate(state.lastBackupAt);
    }
  }
  elements.storageBackupStatus.textContent =
    storageLabel + " Last backup: " + backupLabel + ".";
}

function renderStorageWarning() {
  renderStorageBackupStatus();
  const isMemoryMode = storageClient && typeof storageClient.getMode === "function" && storageClient.getMode() === "memory";
  if (elements.memoryStorageBanner) {
    elements.memoryStorageBanner.hidden = !isMemoryMode || state.memoryBannerDismissed;
  }
  if (isMemoryMode) {
    elements.storageWarning.textContent = "";
    elements.storageWarning.hidden = true;
    return;
  }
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

  const viewKeys = ["map", "focus", "syllabus", "insights", "settings"];
  for (let i = 0; i < viewKeys.length; i += 1) {
    const key = viewKeys[i];
    elements.views[key].hidden = key !== viewName;
  }

  for (let i = 0; i < elements.navButtons.length; i += 1) {
    const btn = elements.navButtons[i];
    const isActive = btn.getAttribute("data-nav") === (viewName === "syllabus" ? "map" : viewName);
    btn.classList.toggle("is-active", isActive);
    if (isActive) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  }

  if (viewName === "map") {
    window.DFTSyllabus.openHome();
    renderMapView();
    window.scrollTo(0, 0);
  } else if (viewName === "syllabus") {
    renderSyllabusView();
    window.scrollTo(0, 0);
  } else if (viewName === "insights") {
    if (opts.insightsTab && elements.insightsTabPanels[opts.insightsTab]) {
      state.insightsTab = opts.insightsTab;
    } else if (opts.scrollToStudyLog) {
      state.insightsTab = "log";
    }
    renderInsights();
    window.scrollTo(0, 0);
  } else {
    window.scrollTo(0, 0);
  }

  if (viewName === "focus") {
    renderFocusTopic(); // The plan may have changed on the map.
    resetImmersiveTimer();
  } else {
    setZenMode(false);
    toggleClockSizePopover(false);
    toggleSubjectPopover(false);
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
  renderReminder();
}

function renderInstallSection() {
  const ui = Core.getInstallUiState({
    isInstalled: isAppInstalled(),
    sessionCount: state.sessions.length,
    bannerDismissed: state.installBannerDismissed,
    hasDeferredPrompt: state.deferredInstallPrompt !== null,
    isIosSafari: isIosSafari(),
  });

  if (elements.installBanner) {
    elements.installBanner.hidden = !ui.showInstallBanner;
    if (!ui.showInstallBanner) {
      state.installBannerGuideOpen = false;
      elements.installBannerGuide.hidden = true;
      elements.installBannerButton.setAttribute("aria-expanded", "false");
    } else if (ui.installBannerMode === "prompt") {
      state.installBannerGuideOpen = false;
      elements.installBannerGuide.hidden = true;
      elements.installBannerButton.textContent = "Install";
      elements.installBannerButton.setAttribute("aria-expanded", "false");
    } else {
      elements.installBannerButton.textContent = "Install";
      elements.installBannerButton.setAttribute(
        "aria-expanded",
        state.installBannerGuideOpen ? "true" : "false"
      );
      if (state.installBannerGuideOpen) {
        populateInstallGuide(elements.installBannerGuide);
        elements.installBannerGuide.hidden = false;
      } else {
        elements.installBannerGuide.hidden = true;
      }
    }
  }
}

// Profile opens with the week you have planned, next to what your daily goal allows.
function renderPlanLead() {
  const plannedMinutes = state.labels.reduce(function (sum, label) {
    return sum + (state.labelTargets[label] || 0);
  }, 0);
  const goalMinutes = state.goalMinutes * 7;
  const hours = Core.formatTargetHours(plannedMinutes);
  elements.planHours.textContent =
    plannedMinutes === 0 ? "No plan yet" : hours + (plannedMinutes === 60 ? " hour" : " hours");
  const gap = Core.formatTargetHours(Math.abs(plannedMinutes - goalMinutes));
  elements.planLine.textContent =
    plannedMinutes === 0
      ? "Drag a bar to plan hours for a subject."
      : plannedMinutes === goalMinutes
        ? "planned a week, the same as your daily goal"
        : "planned a week, " + gap + (plannedMinutes > goalMinutes ? " more" : " less") + " than your daily goal gives you";
}

function renderExamSettings() {
  if (document.activeElement !== elements.examDateInput) {
    elements.examDateInput.value = state.exam ? state.exam.date : "";
  }
  const readable = Core.formatReadableDate(state.exam ? state.exam.date : "");
  elements.examDateDisplay.textContent = readable || "Set date";
  elements.examDateDisplay.classList.toggle("is-placeholder", !readable);

  elements.examName.textContent = state.exam ? state.exam.name : getExamPack("upsc").shortName;
  const countdown = Core.getExamCountdown(state.exam, new Date());
  const days = countdown ? countdown.daysRemaining : null;
  elements.examDays.textContent =
    days === null
      ? "No date set"
      : days < 0
        ? "Date has passed"
        : days === 0
          ? "Today"
          : days + (days === 1 ? " day" : " days") + " to go";
  elements.upscSetupRow.hidden = isUpscSetUp();
  renderPlanLead();
}

// False for data from before the app was only for UPSC, when other exams could be picked.
function isUpscSetUp() {
  const upscKeys = getPackTopicKeys("upsc");
  return (
    state.activePackId === "upsc" &&
    !state.topics.some(function (topic) {
      return !topic.hidden && topic.packTopicKey && !upscKeys.has(topic.packTopicKey);
    })
  );
}

function getPackTopicKeys(packId) {
  return new Set(
    getExamPack(packId).topics.map(function (topic) {
      return topic.packTopicKey;
    })
  );
}

function renderTimerModeControls() {
  const activeMode = getActiveTimerMode();
  const isLocked =
    state.activeSession !== null ||
    state.breakSession !== null ||
    state.blockComplete !== null;
  const canEditDuration = canEditMinutes();

  // Hide the Stopwatch | Study Block toggle while a session, break, or block summary is active.
  elements.timerModeToggle.hidden = isLocked;

  for (let i = 0; i < elements.timerModeButtons.length; i += 1) {
    const btn = elements.timerModeButtons[i];
    const mode = btn.getAttribute("data-timer-mode");
    btn.setAttribute("aria-pressed", mode === activeMode ? "true" : "false");
    btn.disabled = isLocked;
  }

  elements.timerDisplay.disabled = !canEditDuration;
  elements.timerDisplay.classList.toggle("is-editable", canEditDuration);

  renderSequenceBuilder();
}

function renderModeSelector() {
  const activeMode =
    Core.normalizeSessionMode(
      state.activeSession !== null ? state.activeSession.mode : state.selectedMode
    ) ||
    state.lastStudyMode ||
    Core.DEFAULT_STUDY_MODE;
  for (let i = 0; i < elements.modeButtons.length; i += 1) {
    const btn = elements.modeButtons[i];
    const mode = btn.getAttribute("data-mode");
    btn.setAttribute("aria-pressed", mode === activeMode ? "true" : "false");
  }
}

function toggleSubjectPopover(forceOpen) {
  if (!elements.subjectPopover || !elements.subjectSelectorButton) {
    return;
  }
  const shouldOpen =
    typeof forceOpen === "boolean" ? forceOpen : elements.subjectPopover.hidden;
  if (shouldOpen) {
    toggleClockSizePopover(false);
  }
  elements.subjectPopover.hidden = !shouldOpen;
  elements.subjectSelectorButton.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
  if (!shouldOpen) {
    closeInlineAddLabel();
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

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "icon icon-sm subject-option-check");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const poly = document.createElementNS(SVG_NS, "polyline");
  poly.setAttribute("points", "20 6 9 17 4 12");
  svg.appendChild(poly);
  return svg;
}

function renderLabels() {
  const isLocked =
    state.activeSession !== null ||
    state.breakSession !== null ||
    state.blockComplete !== null;
  if (isPomodoroIdle()) {
    syncPickerToPomodoro();
  }
  elements.subjectSelectorWrap.hidden = isLocked;

  if (isLocked) {
    toggleSubjectPopover(false);
  } else {
    const activeLabel = ensureValidSelectedLabel();
    elements.subjectSelectorLabel.textContent = activeLabel;

    elements.subjectPopoverList.textContent = "";
    for (let i = 0; i < state.labels.length; i += 1) {
      const labelText = state.labels[i];
      const isSelected = labelText === activeLabel;

      const option = document.createElement("button");
      option.type = "button";
      option.className = isSelected ? "subject-option is-selected" : "subject-option";
      option.setAttribute("role", "option");
      option.setAttribute("data-ink", Core.getSubjectInk(labelText, state.labels).id);
      option.setAttribute("aria-selected", isSelected ? "true" : "false");

      const leftWrap = document.createElement("span");
      leftWrap.className = "subject-option-left";
      leftWrap.appendChild(createSubjectDot(labelText));
      const textEl = document.createElement("span");
      textEl.className = "subject-option-name";
      textEl.textContent = labelText;
      leftWrap.appendChild(textEl);
      option.appendChild(leftWrap);

      if (isSelected) {
        option.appendChild(createCheckIcon());
      }

      option.addEventListener("click", function () {
        state.selectedLabel = labelText;
        state.pendingRevisionId = null;
        state.pendingTopicId = null;
        if (getSubjectTopics(labelText).length === 0) {
          toggleSubjectPopover(false);
        }
        applyPickToPomodoro();
        renderLabels();
        renderFocusTopic();
        renderTimerLive(Date.now());
      });
      elements.subjectPopoverList.appendChild(option);
    }
  }

  // Settings subject rows (Subject Ink dot + inline rename, weekly target input, delete button)
  elements.settingsLabelsList.textContent = "";
  elements.editSubjectsButton.textContent = state.isEditingSubjects ? "Done" : "Edit";
  elements.editSubjectsButton.setAttribute("aria-pressed", state.isEditingSubjects ? "true" : "false");
  elements.settingsAddLabelForm.hidden = !state.isEditingSubjects;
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
    const bar = createHoursBar(labelText, targetInput);
    targetInput.addEventListener("change", function () {
      updateLabelTarget(labelText, targetInput.value, targetInput);
      bar.showHours(targetInput.value);
    });
    targetInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        targetInput.blur();
      }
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

    row.setAttribute("data-ink", Core.getSubjectInk(labelText, state.labels).id);
    row.appendChild(bar.element);
    row.appendChild(targetInput);
    if (state.isEditingSubjects) {
      row.appendChild(deleteBtn);
    }
    elements.settingsLabelsList.appendChild(row);
  }

  if (renameInputToFocus) {
    renameInputToFocus.focus();
    renameInputToFocus.select();
  }
}

// Weekly hours as a bar in the subject's colour. Drag it, use arrow keys, or type the number beside it.
function createHoursBar(labelText, targetInput) {
  const bar = document.createElement("input");
  bar.type = "range";
  bar.className = "hours-bar";
  bar.min = "0";
  bar.max = String(HOURS_BAR_MAX);
  bar.step = "1";
  bar.setAttribute("aria-label", "Weekly hours for " + labelText);
  const showHours = function (hours) {
    const shown = Math.min(HOURS_BAR_MAX, Number(hours) || 0);
    bar.value = String(shown);
    bar.style.setProperty("--filled", (shown / HOURS_BAR_MAX) * 100 + "%");
  };
  bar.addEventListener("input", function () {
    targetInput.value = bar.value === "0" ? "" : bar.value;
    showHours(bar.value);
  });
  bar.addEventListener("change", function () {
    updateLabelTarget(labelText, targetInput.value, targetInput);
  });
  showHours(targetInput.value);
  return { element: bar, showHours: showHours };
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
    nextTitle = formattedTime + " · Break · Paperlamp";
  } else if (state.activeSession !== null) {
    nextTitle =
      state.activeSession.status === "running"
        ? formattedTime + " · Paperlamp"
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

function setTimerProgressBar(baseFraction, isOvertime, overtimeFraction) {
  const baseWidth = (Math.max(0, Math.min(1, baseFraction)) * 100).toFixed(2) + "%";
  const overtimeWidth = isOvertime
    ? (Math.max(0, Math.min(1, overtimeFraction)) * 100).toFixed(2) + "%"
    : "0%";

  if (state.lastRenderedTimerFillWidth !== baseWidth) {
    elements.timerProgressFill.style.width = baseWidth;
    state.lastRenderedTimerFillWidth = baseWidth;
  }
  if (state.lastRenderedTimerOvertimeWidth !== overtimeWidth) {
    elements.timerProgressOvertimeFill.style.width = overtimeWidth;
    state.lastRenderedTimerOvertimeWidth = overtimeWidth;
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

// Every digit gets the same width, so the clock does not shake as it counts.
function setClockText(text) {
  elements.timerDisplay.textContent = "";
  text.split("").forEach(function (character) {
    const cell = document.createElement("span");
    cell.className = character === ":" ? "clock-colon" : "clock-digit";
    cell.textContent = character;
    elements.timerDisplay.appendChild(cell);
  });
}

function setTimerStatusDisplay(subjectText, subjectNameForInk, modeLabel, noteText) {
  if (state.lastRenderedStatusText !== subjectText) {
    elements.timerStatusText.textContent = subjectText;
    state.lastRenderedStatusText = subjectText;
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
  if (elements.timerContextSub && elements.timerContextMode && elements.activeSessionNote) {
    const safeMode = modeLabel ? String(modeLabel).trim() : "";
    const safeNote = noteText ? String(noteText).trim() : "";
    const hasSub = safeMode.length > 0 || safeNote.length > 0;
    elements.timerContextMode.textContent = safeMode;
    elements.timerContextMode.hidden = safeMode.length === 0;
    elements.activeSessionNote.textContent = safeNote;
    elements.activeSessionNote.hidden = safeNote.length === 0;
    elements.timerContextSub.hidden = !hasSub;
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
    if (elements.timerStatusGroup) {
      elements.timerStatusGroup.hidden = false;
    }
    elements.timerStatus.hidden = false;
    setRingClassFlag("break", "is-break", "lastRenderedIsBreak", true);
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
    setTimerProgressBar(br.progressFraction, false, 0);

    const breakClock = Core.formatClockDisplay(br.remainingMs);
    setTimerStatusDisplay("Break", "", "", "");
    renderPomodoroCaption();
    if (state.lastRenderedClockText !== breakClock.text) {
      setClockText(breakClock.text);
      elements.timerDisplay.classList.toggle("is-long", breakClock.isLong);
      state.lastRenderedClockText = breakClock.text;
    }
    const todayStatsBreak = getTodaySecondsWithLive(referenceNow);
    const ratioBreak = Core.fmtRatio(todayStatsBreak.totalSeconds, state.goalMinutes * 60);
    if (state.lastRenderedMetaText !== ratioBreak) {
      elements.timerRingMeta.textContent = "Today · " + ratioBreak;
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
    if (elements.timerStatusGroup) {
      elements.timerStatusGroup.hidden = false;
    }
    elements.timerStatus.hidden = false;
    const todayStatsDone = getTodaySecondsWithLive(referenceNow);
    const dailyGoalSecondsDone = state.goalMinutes * 60;
    const doneRing = Core.calculateDailyGoalRingProgress(
      todayStatsDone.loggedMs,
      0,
      dailyGoalSecondsDone * 1000
    );
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
    setTimerProgressBar(1, false, 0);

    const doneModeLabel = Core.formatSessionModeLabel(state.blockComplete.mode);
    setTimerStatusDisplay(state.blockComplete.label, state.blockComplete.label, doneModeLabel, "");
    if (elements.sequenceStepIndicator) {
      elements.sequenceStepIndicator.textContent = "";
      elements.sequenceStepIndicator.hidden = true;
    }

    const stampClock = Core.formatClockDisplay(state.blockComplete.durationSeconds * 1000);
    if (state.lastRenderedClockText !== stampClock.text) {
      setClockText(stampClock.text);
      elements.timerDisplay.classList.toggle("is-long", stampClock.isLong);
      state.lastRenderedClockText = stampClock.text;
    }
    const ratioDone = Core.fmtRatio(todayStatsDone.totalSeconds, dailyGoalSecondsDone);
    if (state.lastRenderedMetaText !== ratioDone) {
      elements.timerRingMeta.textContent = "Today · " + ratioDone;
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

  if (activeTimerMode === "countdown" || activeTimerMode === "sequence") {
    const fallbackMs = getShownStep().minutes * 60 * 1000;
    const cd = Core.getCountdownState(session, referenceNow, fallbackMs);

    if (
      session !== null &&
      session.status === "running" &&
      cd.isComplete &&
      !state.isFinishingCountdown
    ) {
      state.isFinishingCountdown = true;
      setTimerProgressBar(1, false, 0);
      if (state.lastRenderedClockText !== "00:00") {
        setClockText("00:00");
        state.lastRenderedClockText = "00:00";
      }
      finishSession({ completedBlock: true });
      return;
    }

    formattedClock = Core.formatClockDisplay(cd.remainingMs);
    setTimerProgressBar(cd.progressFraction, false, 0);
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", false);
  } else {
    const elapsedMs = Core.getElapsedMilliseconds(session, referenceNow);
    formattedClock = Core.formatClockDisplay(elapsedMs);
    setTimerProgressBar(dailyRing.baseFraction, dailyRing.isOvertime, dailyRing.overtimeFraction);
    setRingClassFlag("overtime", "is-overtime", "lastRenderedIsOvertime", dailyRing.isOvertime);
  }

  // Show context label above clock only while a session/break is active (selector is hidden).
  const isIdleSession = session === null;
  if (elements.timerStatusGroup) {
    elements.timerStatusGroup.hidden = isIdleSession;
  }
  elements.timerStatus.hidden = isIdleSession;
  if (!isIdleSession) {
    const activeSubject = session.label;
    const activeMode = Core.normalizeSessionMode(session.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    const modeLabel = Core.formatSessionModeLabel(activeMode);
    const activeTopic = session.topicId ? getTopicById(session.topicId) : null;
    const title = activeTopic ? activeTopic.name : activeSubject;
    const liveNote =
      timerState === "running"
        ? String(elements.sessionNoteInput.value || session.note || "").trim()
        : "";
    setTimerStatusDisplay(
      title,
      activeSubject,
      timerState === "paused" ? "Paused" : modeLabel,
      liveNote === title ? "" : liveNote
    );
  } else {
    setTimerStatusDisplay("", "", "", "");
  }

  if (state.lastRenderedClockText !== formattedClock.text) {
    setClockText(formattedClock.text);
    elements.timerDisplay.classList.toggle("is-long", formattedClock.isLong);
    state.lastRenderedClockText = formattedClock.text;
  }

  const ratioText = Core.fmtRatio(todayStats.totalSeconds, dailyGoalSeconds);
  if (state.lastRenderedMetaText !== ratioText) {
    elements.timerRingMeta.textContent = "Today · " + ratioText;
    elements.panelGoalRatioButton.textContent = ratioText;
    state.lastRenderedMetaText = ratioText;
  }

  renderPomodoroCaption();

  // Sync desktop right rail daily goal bar (with overtime overlay)
  setGoalBar(dailyRing.baseFraction, dailyRing.isOvertime, dailyRing.overtimeFraction);

  updateDocumentTitle(formattedClock.text);
}

// The topic to load for a suggested subject, unless the plan already names one.
function getPlanTopic(plan) {
  if (plan.note && plan.note.trim().length > 0) {
    return null;
  }
  const map = Core.buildSyllabusMap(getSubjectTopics(plan.label), state.sessions, Date.now(), state.mockTests);
  const pick = Core.pickNextTopics(map, 1)[0];
  return pick ? pick.topic : null;
}

function applyAutoSequence() {
  if (state.activeSession !== null || state.breakSession !== null) {
    return;
  }
  const plan = Core.buildAutoSequence(state, new Date());
  if (!plan) {
    renderSequenceBuilder();
    return;
  }

  state.selectedStepId = null;
  state.sequenceSteps = Core.normalizeSequenceSteps(
    plan.steps.map(function (step) {
      const topic = step.type === "study" ? getPlanTopic(step) : null;
      return topic ? Object.assign({}, step, { topicId: topic.id }) : step;
    }),
    state.labels,
    state.selectedLabel || state.labels[0]
  );
  saveSequenceSteps(state.sequenceSteps);

  const nextMode = Core.normalizeSessionMode(plan.mode) || Core.DEFAULT_STUDY_MODE;
  state.selectedMode = nextMode;
  state.lastStudyMode = nextMode;
  saveLastStudyMode(nextMode);

  renderModeSelector();
  setPomodoroSteps(state.sequenceSteps);
  showToast(plan.summary, { durationMs: TOAST_INFO_DURATION_MS });
}

function renderTimerControls() {
  const session = state.activeSession;
  const isRunning = session !== null && session.status === "running";
  const isBreak = state.breakSession !== null;
  const isComplete = state.blockComplete !== null;

  renderFocusTopic();

  // Collapse intent row while actively running, break, or stamp.
  // In Sequence idle mode, keep the shared Learn/Revise/Practice toggle visible above the step list.
  const isSequenceIdle = getActiveTimerMode() === "sequence" && session === null && !isBreak && !isComplete;
  const hideIntentRow = isBreak || isComplete || isRunning;
  elements.focusIntentRow.hidden = hideIntentRow;
  elements.focusIntentRow.classList.toggle("is-mode-only", isSequenceIdle);
  elements.modeSelector.hidden = hideIntentRow;
  if (elements.focusIntentDivider) {
    elements.focusIntentDivider.hidden = hideIntentRow || isSequenceIdle;
  }
  elements.sessionNoteWrap.hidden = hideIntentRow || isSequenceIdle;

  if (elements.endSequenceButton) {
    elements.endSequenceButton.hidden = !(isBreak && state.sequenceRun !== null);
  }

  document.body.classList.toggle("is-timer-running", isRunning || isBreak);

  elements.timerActions.hidden = isBreak || isComplete;
  elements.breakActions.hidden = !isBreak;
  elements.blockCompletePanel.hidden = !isComplete;
  document.body.classList.toggle("is-block-complete", isComplete);

  if (isComplete) {
    const stamp = state.blockComplete;
    const ink = Core.getSubjectInk(stamp.label, state.labels);
    elements.stampEyebrow.textContent =
      stamp.kind === "block" ? "Round done" : "Session logged";
    elements.stampSubjectDot.setAttribute("data-ink", ink.id);
    renderStampTopic(stamp);

    if (elements.stampModeBadge) {
      elements.stampModeBadge.textContent = "";
      elements.stampModeBadge.hidden = true;
    }
    renderStampEditControls();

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

    const streakInfo = Core.getStreakInfo(state.sessions, {
      minMinutes: Core.STREAK_MIN_MINUTES,
      referenceDate: new Date(),
    });
    if (streakInfo.streak >= 1) {
      elements.stampStreak.textContent = streakInfo.streak + "d streak";
      elements.stampStreak.hidden = false;
    } else {
      elements.stampStreak.textContent = "";
      elements.stampStreak.hidden = true;
    }

    for (let i = 0; i < elements.stampBreakButtons.length; i += 1) {
      elements.stampBreakButtons[i].classList.remove("is-recommended");
    }

    const scheduledDays = stamp.scheduledRevisionDays || null;
    for (let i = 0; i < elements.stampReviseChips.length; i += 1) {
      const chip = elements.stampReviseChips[i];
      const days = Number(chip.getAttribute("data-revise-days"));
      chip.setAttribute("aria-pressed", scheduledDays === days ? "true" : "false");
    }
    elements.stampReviseStatus.hidden = !scheduledDays;
    elements.stampReviseStatus.textContent = scheduledDays
      ? "Scheduled · +" + scheduledDays + "d"
      : "";
    return;
  }

  if (isBreak) {
    return;
  }

  const timerState = session === null
    ? "idle"
    : session.status === "running"
      ? "running"
      : "paused";
  elements.timerActions.setAttribute("data-state", timerState);
  elements.timerActions.classList.toggle("has-secondary", timerState === "paused");

  if (session === null) {
    elements.primaryTimerButton.textContent = "Start";
    elements.finishTimerButton.hidden = true;
    elements.discardTimerButton.hidden = true;
  } else if (session.status === "running") {
    // One button while studying. Finish and Discard wait behind Pause.
    elements.primaryTimerButton.textContent = "Pause";
    elements.finishTimerButton.hidden = true;
    elements.discardTimerButton.hidden = true;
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

  const confidenceLabel = Core.formatConfidenceLabel(session.confidence);
  if (confidenceLabel) {
    const confidenceTag = document.createElement("span");
    confidenceTag.className = "session-confidence-tag";
    confidenceTag.textContent = confidenceLabel;
    titleRow.appendChild(confidenceTag);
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
  // Only offline sessions get an Edit button; timed sessions are immutable (delete only).
  if (Core.isOfflineSession(session)) {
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
    right.appendChild(editBtn);
  }
  right.appendChild(deleteBtn);

  row.appendChild(main);
  row.appendChild(right);
  return row;
}

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "icon icon-sm");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");

  const poly = document.createElementNS(SVG_NS, "polyline");
  poly.setAttribute("points", "20 6 9 17 4 12");
  svg.appendChild(poly);
  return svg;
}

function startRevisionSession(item) {
  if (!item) {
    return;
  }
  if (state.activeSession !== null) {
    showToast("Finish or discard the active session first.", {
      durationMs: TOAST_INFO_DURATION_MS,
    });
    return;
  }
  if (state.breakSession !== null) {
    finishBreak(false);
  }
  if (state.blockComplete !== null) {
    state.blockComplete = null;
  }

  // Ensure the revision subject is selected if present (otherwise keep current selection).
  if (Core.hasLabelCaseInsensitive(state.labels, item.subject)) {
    for (let i = 0; i < state.labels.length; i += 1) {
      if (state.labels[i].toLowerCase() === item.subject.toLowerCase()) {
        state.selectedLabel = state.labels[i];
        break;
      }
    }
  } else {
    state.labels.push(item.subject);
    saveLabels(state.labels);
    state.selectedLabel = item.subject;
  }

  const mode = item.mode || "revise";
  state.selectedMode = mode;
  state.lastStudyMode = mode;
  saveLastStudyMode(mode);
  state.pendingTopicId = item.topicId || null;
  state.sessionNoteDraft = item.topic || "";
  elements.sessionNoteInput.value = state.sessionNoteDraft;
  state.pendingRevisionId = item.id;
  if (state.currentView !== "focus") {
    switchView("focus");
  }
  if (getActiveTimerMode() === "sequence") {
    startSequence({
      label: state.selectedLabel,
      topicId: item.topicId || null,
      note: state.sessionNoteDraft,
      revisionId: item.id || null,
    });
    return;
  }
  startSession();
}

function markRevisionDone(itemId) {
  let previous = null;
  let idx = -1;
  for (let i = 0; i < state.revisionQueue.length; i += 1) {
    if (state.revisionQueue[i].id === itemId) {
      previous = state.revisionQueue[i];
      idx = i;
      break;
    }
  }
  if (idx === -1 || previous.completedAt !== null) {
    return;
  }

  state.revisionQueue[idx] = Core.completeRevisionItem(previous, Date.now());
  saveRevisionQueue(state.revisionQueue);
  renderTodayAndStreak();
  if (state.currentView === "insights") {
    renderRevisionQueue();
  }

  showToast("Revision completed · " + previous.topic, {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      for (let j = 0; j < state.revisionQueue.length; j += 1) {
        if (state.revisionQueue[j].id === previous.id) {
          state.revisionQueue[j] = previous;
          saveRevisionQueue(state.revisionQueue);
          renderTodayAndStreak();
          if (state.currentView === "insights") {
            renderRevisionQueue();
          }
          break;
        }
      }
    },
  });
}

function deleteRevisionItem(itemId) {
  let removed = null;
  for (let i = 0; i < state.revisionQueue.length; i += 1) {
    if (state.revisionQueue[i].id === itemId) {
      removed = state.revisionQueue[i];
      break;
    }
  }
  if (!removed) {
    return;
  }
  state.revisionQueue = state.revisionQueue.filter(function (item) {
    return item.id !== itemId;
  });
  saveRevisionQueue(state.revisionQueue);
  renderTodayAndStreak();
  if (state.currentView === "insights") {
    renderRevisionQueue();
  }

  showToast("Removed " + removed.topic, {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      if (!state.revisionQueue.some(function (item) { return item.id === removed.id; })) {
        state.revisionQueue.push(removed);
        saveRevisionQueue(state.revisionQueue);
        renderTodayAndStreak();
        if (state.currentView === "insights") {
          renderRevisionQueue();
        }
      }
    },
  });
}

function renderTodayAndStreak() {
  const now = new Date();
  const todayString = getLocalDateString(now);
  const todaySessions = getSessionsForDate(todayString);
  const loggedSeconds = Core.calculateTotalSeconds(todaySessions);

  // Each session is a segment; past the goal the bar stretches to fit them all.
  const scale = Math.max(state.goalMinutes * 60, loggedSeconds, 1);
  elements.todaySegments.textContent = "";
  todaySessions
    .slice()
    .sort(function (a, b) {
      return a.createdAt - b.createdAt;
    })
    .forEach(function (session) {
      const segment = document.createElement("span");
      segment.setAttribute("data-ink", Core.getSubjectInk(session.label, state.labels).id);
      segment.style.width = ((session.durationSeconds / scale) * 100).toFixed(2) + "%";
      segment.title = session.label + ", " + Core.fmtSessionDur(session.durationSeconds);
      elements.todaySegments.appendChild(segment);
    });
}

function renderKpiCards() {
  const dateStrings = getLastSevenDateStrings();
  const totalsByDate = Core.groupSecondsByDate(state.sessions);
  let weekTotalSeconds = 0;
  for (let i = 0; i < dateStrings.length; i += 1) {
    weekTotalSeconds += totalsByDate[dateStrings[i]] || 0;
  }
  const weekSessionCount = Core.countSessionsInDates(state.sessions, dateStrings);
  const dailyAverage = Core.calculateDailyAverage(state.sessions, new Date(), 7);
  const streakInfo = Core.getStreakInfo(state.sessions, {
    minMinutes: Core.STREAK_MIN_MINUTES,
    referenceDate: new Date(),
  });

  const weekSplit = Core.calculateTimedOfflineSplit(state.sessions, dateStrings);

  elements.statWeekTotal.textContent = Core.fmtHours(weekTotalSeconds);
  elements.statWeekSessions.textContent = weekSplit.hasOffline
    ? Core.fmtHours(weekSplit.timedSeconds) + " timed, " + Core.fmtHours(weekSplit.offlineSeconds) + " offline"
    : formatSessionCount(weekSessionCount);
  elements.statWeekAverage.textContent = dailyAverage.label + " a day on average";
  const days = streakInfo.streak + (streakInfo.streak === 1 ? " day" : " days") + " in a row";
  elements.statStreak.classList.toggle("is-at-risk", streakInfo.atRiskToday);
  elements.statStreak.textContent = streakInfo.streak === 0
    ? "Study " + streakInfo.minMinutes + " minutes in a day to start a streak"
    : streakInfo.atRiskToday
    ? days + ", study " + streakInfo.minMinutes + " minutes today to keep it"
    : days + ", best " + streakInfo.bestStreak;
}

function getTrailingHeatmapWeeksCount() {
  const isMobile = window.innerWidth <= 640;
  const isDesktop = window.innerWidth >= 1024;
  state.lastHeatmapBucket = isMobile ? "mobile" : isDesktop ? "desktop-lg" : "desktop";
  const baseWeeks = isMobile ? 13 : isDesktop ? 34 : 18;
  const fullNeeded = Core.getHeatmapWeeksCount(state.sessions, new Date());
  if (fullNeeded <= Core.HEATMAP_DEFAULT_WEEKS) {
    // Check if any session actually falls older than baseWeeks so empty months aren't shown.
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const cutoff = new Date(today.getTime());
    cutoff.setDate(today.getDate() - baseWeeks * 7);
    const cutoffKey = Core.getLocalDateString(cutoff);
    let earliest = "";
    for (let i = 0; i < state.sessions.length; i += 1) {
      const s = state.sessions[i];
      if (s && s.durationSeconds > 0 && Core.isValidDateString(s.date)) {
        if (earliest === "" || s.date < earliest) {
          earliest = s.date;
        }
      }
    }
    if (earliest === "" || earliest >= cutoffKey) {
      return baseWeeks;
    }
    const diffDays = Math.ceil((cutoff.getTime() - new Date(earliest + "T12:00:00").getTime()) / (24 * 60 * 60 * 1000));
    const extraWeeks = Math.ceil(Math.max(0, diffDays) / 7);
    return Math.min(Core.HEATMAP_WEEKS, baseWeeks + extraWeeks);
  }
  return fullNeeded;
}

// The topics most worth going back to: wrong in a mock first, then the most faded.
function renderAttention() {
  const tiles = [];
  getSyllabusMapNow().groups.forEach(function (group) {
    group.tiles.forEach(function (tile) {
      if (tile.memory.missed || tile.memory.state === "fading") {
        tiles.push(tile);
      }
    });
  });
  tiles.sort(function (a, b) {
    return (
      Number(b.memory.missed) - Number(a.memory.missed) || b.memory.urgency - a.memory.urgency
    );
  });
  elements.attentionPanel.hidden = tiles.length === 0;
  elements.attentionList.textContent = "";
  tiles.slice(0, 6).forEach(function (tile) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "attention-btn";
    button.setAttribute("data-ink", Core.getSubjectInk(tile.topic.subject, state.labels).id);
    const words = document.createElement("span");
    words.className = "attention-words";
    const name = document.createElement("strong");
    name.textContent = tile.topic.name;
    const reason = document.createElement("span");
    reason.textContent = tile.topic.subject + ". " + window.DFTSyllabus.describeNext(tile.memory);
    words.append(name, reason);
    const go = document.createElement("span");
    go.className = "attention-go";
    go.textContent = "Study";
    button.append(words, go);
    button.addEventListener("click", function () {
      startTopicSession(tile.topic.id);
    });
    item.appendChild(button);
    elements.attentionList.appendChild(item);
  });
}

// Seconds per subject for one day, longest first.
function getSubjectTotals(dateString) {
  const totals = Object.create(null);
  getSessionsForDate(dateString).forEach(function (session) {
    totals[session.label] = (totals[session.label] || 0) + session.durationSeconds;
  });
  return Object.keys(totals)
    .map(function (label) {
      return { label: label, seconds: totals[label] };
    })
    .sort(function (a, b) {
      return b.seconds - a.seconds;
    });
}

function selectDay(dateString, panel) {
  state.selectedDay = state.selectedDay === dateString ? "" : dateString;
  panel.appendChild(elements.dayDetail);
  renderHeatmap();
  renderWeeklyChart();
  renderDayDetail();
}

// What was studied on the day picked in the chart or the dots.
function renderDayDetail() {
  const box = elements.dayDetail;
  box.textContent = "";
  box.hidden = !state.selectedDay;
  if (box.hidden) {
    return;
  }
  const sessions = getSessionsForDate(state.selectedDay);
  const heading = document.createElement("h3");
  heading.textContent = Core.formatReadableDate(state.selectedDay);
  if (sessions.length > 0) {
    heading.textContent += ", " + Core.fmtHours(Core.calculateTotalSeconds(sessions));
  }
  box.appendChild(heading);
  if (sessions.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Nothing logged on this day.";
    box.appendChild(empty);
    return;
  }
  const list = document.createElement("ul");
  sessions
    .slice()
    .sort(function (a, b) {
      return a.createdAt - b.createdAt;
    })
    .forEach(function (session) {
      const topic = session.topicId ? getTopicById(session.topicId) : null;
      const item = document.createElement("li");
      const name = document.createElement("span");
      const detail = topic ? topic.name : Core.normalizeSessionNote(session.note);
      name.textContent = detail ? session.label + ", " + detail : session.label;
      const time = document.createElement("span");
      time.className = "tabular-nums";
      time.textContent = Core.fmtSessionDur(session.durationSeconds);
      item.append(createSubjectDot(session.label), name, time);
      list.appendChild(item);
    });
  box.appendChild(list);
}

function renderHeatmap() {
  const weeksToShow = getTrailingHeatmapWeeksCount();
  const gridData = Core.buildHeatmapGrid(state.sessions, new Date(), weeksToShow, state.goalMinutes);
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
  elements.heatmapReadout.textContent = state.heatmapDefaultReadout;

  // Unified CSS Grid aligns month labels to week columns and M / W / F to weekday rows.
  const layout = document.createElement("div");
  layout.className = "heatmap-layout";
  layout.style.setProperty("--heatmap-weeks", String(gridData.weeks.length));

  const daySpacer = document.createElement("div");
  daySpacer.className = "heatmap-day-spacer";
  daySpacer.setAttribute("aria-hidden", "true");

  const dayCol = document.createElement("div");
  dayCol.className = "heatmap-day-col";
  const labelNames = ["M", "", "W", "", "F", "", "S"];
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
  grid.setAttribute("role", "region");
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
      const top = cell.level > 0 ? getSubjectTotals(cell.date)[0] : null;
      if (top) {
        cellBtn.setAttribute("data-ink", Core.getSubjectInk(top.label, state.labels).id);
      }
      cellBtn.classList.toggle("is-selected", cell.date === state.selectedDay);
      if (!cell.isFuture) {
        cellBtn.setAttribute("title", cell.readout);
        cellBtn.setAttribute("aria-label", cell.readout);
        cellBtn.addEventListener("mouseenter", function () {
          elements.heatmapReadout.textContent = cell.readout;
        });
        cellBtn.addEventListener("mouseleave", function () {
          elements.heatmapReadout.textContent = state.heatmapDefaultReadout;
        });
        cellBtn.addEventListener("focus", function () {
          elements.heatmapReadout.textContent = cell.readout;
        });
        cellBtn.addEventListener("blur", function () {
          elements.heatmapReadout.textContent = state.heatmapDefaultReadout;
        });
        cellBtn.addEventListener("click", function () {
          selectDay(cell.date, elements.heatmapPanel);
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
    dateStrings,
    new Date()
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

  const map = getSyllabusMapNow();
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

    const topics = map.groups.find(function (group) {
      return group.subject.toLowerCase() === entry.label.toLowerCase();
    });
    if (topics) {
      const topicsEl = document.createElement("span");
      topicsEl.className = "subject-topics";
      topicsEl.textContent = Core.formatPercent(topics.doneMinutes, topics.neededMinutes) + " covered";
      nameWrap.appendChild(topicsEl);
    }

    const valueEl = document.createElement("span");
    valueEl.className = "subject-value tabular-nums";
    if (entry.hasTarget) {
      const loggedStr =
        Math.floor(Math.max(0, entry.loggedSeconds) / 60) <= 0
          ? "0"
          : Core.fmtHours(entry.loggedSeconds);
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
    const ink = Core.getSubjectInk(entry.label, state.labels);
    fill.setAttribute("data-ink", ink.id);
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

// One row per kind of study. Length is time, and the colours are the subjects in it.
function renderSessionModes() {
  const dateStrings = getLastSevenDateStrings();
  const split = Core.calculateModeSplit(state.sessions, dateStrings);
  elements.sessionModesPanel.hidden = !split;
  elements.sessionModesBar.textContent = "";
  if (!split) {
    return;
  }

  const longest = Math.max.apply(null, split.entries.map(function (entry) {
    return entry.seconds;
  }));
  elements.sessionModesSummary.textContent = describeModeSplit(split.entries);

  split.entries.forEach(function (entry) {
    const totals = Object.create(null);
    state.sessions.forEach(function (session) {
      const mode = Core.normalizeSessionMode(session.mode) || "untagged";
      if (mode === entry.mode && dateStrings.includes(session.date)) {
        totals[session.label] = (totals[session.label] || 0) + session.durationSeconds;
      }
    });

    const row = document.createElement("div");
    row.className = "mode-row";
    const name = document.createElement("span");
    name.className = "mode-row-name";
    name.textContent = entry.label;
    const track = document.createElement("span");
    track.className = "mode-row-track";
    Object.keys(totals)
      .sort(function (a, b) {
        return totals[b] - totals[a];
      })
      .forEach(function (label) {
        const part = document.createElement("span");
        part.className = "mode-row-part";
        part.setAttribute("data-ink", Core.getSubjectInk(label, state.labels).id);
        part.style.width = (totals[label] / longest) * 100 + "%";
        part.title = label + ", " + Core.fmtHours(totals[label]);
        track.appendChild(part);
      });
    const time = document.createElement("span");
    time.className = "mode-row-time tabular-nums";
    time.textContent = entry.seconds > 0 ? Core.fmtHours(entry.seconds) : "None";
    row.append(name, track, time);
    elements.sessionModesBar.appendChild(row);
  });
}

function describeModeSplit(entries) {
  const seconds = Object.create(null);
  entries.forEach(function (entry) {
    seconds[entry.mode] = entry.seconds;
  });
  if (!seconds.practice) {
    return "No practice questions this week. Try a set on a topic you know.";
  }
  if (!seconds.revise) {
    return "No revision this week. Your older topics are fading.";
  }
  const top = entries.reduce(function (best, entry) {
    return entry.seconds > best.seconds ? entry : best;
  });
  const lines = {
    learn: "Mostly new topics this week.",
    revise: "Mostly revision this week.",
    practice: "Mostly practice this week.",
  };
  return lines[top.mode] || "";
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
  const chartHeight = containerWidth >= 480 ? 300 : 220;
  const padTop = 24;
  const padBottom = 46;
  const padSide = 4;
  const plotWidth = containerWidth - padSide * 2;
  const plotHeight = chartHeight - padTop - padBottom;
  const slotWidth = plotWidth / 7;
  const barWidth = Math.min(64, Math.max(20, Math.round(slotWidth * 0.62)));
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
  const showInlineGoalLabel = goalY >= padTop - 4 && goalY < baselineY - 8;
  if (showInlineGoalLabel) {
    const goalLine = document.createElementNS(SVG_NS, "line");
    goalLine.setAttribute("class", "chart-goal-line");
    goalLine.setAttribute("x1", String(padSide));
    goalLine.setAttribute("y1", String(goalY.toFixed(1)));
    goalLine.setAttribute("x2", String(containerWidth - padSide));
    goalLine.setAttribute("y2", String(goalY.toFixed(1)));
    svg.appendChild(goalLine);

    const goalText = document.createElementNS(SVG_NS, "text");
    goalText.setAttribute("class", "chart-goal-text tabular-nums");
    goalText.setAttribute("x", String(containerWidth - padSide));
    goalText.setAttribute("y", String((goalY - padTop < 14 ? goalY + 13 : goalY - 5).toFixed(1)));
    goalText.setAttribute("text-anchor", "end");
    goalText.textContent = goalLabel;
    svg.appendChild(goalText);
    elements.chartGoalNote.hidden = true;
  } else {
    elements.chartGoalNote.hidden = false;
  }

  let selectedTooltipText = "";

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    const centerX = padSide + slotWidth * i + slotWidth / 2;
    const barX = centerX - barWidth / 2;
    const rawHeight = (entry.seconds / scaleMax) * plotHeight;
    const barHeight = entry.seconds > 0 ? Math.max(4, rawHeight) : 2;
    const barY = baselineY - barHeight;
    const readoutText = entry.labelInfo.fullDate + ", " + Core.fmtHours(entry.seconds);
    const isSelected = state.selectedDay === entry.dateString;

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

    if (entry.seconds === 0) {
      const zero = document.createElementNS(SVG_NS, "rect");
      zero.setAttribute("class", "chart-bar is-zero");
      zero.setAttribute("x", barX.toFixed(1));
      zero.setAttribute("y", String(baselineY - 2));
      zero.setAttribute("width", String(barWidth));
      zero.setAttribute("height", "2");
      group.appendChild(zero);
    }
    // One block per subject, longest at the bottom.
    let stackY = baselineY;
    getSubjectTotals(entry.dateString).forEach(function (part) {
      const partHeight = (part.seconds / entry.seconds) * barHeight;
      stackY -= partHeight;
      const block = document.createElementNS(SVG_NS, "rect");
      block.setAttribute("class", "chart-stack");
      block.setAttribute("data-ink", Core.getSubjectInk(part.label, state.labels).id);
      block.setAttribute("x", barX.toFixed(1));
      block.setAttribute("y", stackY.toFixed(1));
      block.setAttribute("width", String(barWidth));
      block.setAttribute("height", Math.max(1, partHeight - 2).toFixed(1));
      block.setAttribute("rx", "4");
      group.appendChild(block);
    });

    if (entry.seconds > 0) {
      const isCompactChart = containerWidth <= 420;
      const valueText = document.createElementNS(SVG_NS, "text");
      let valueClasses = "chart-value-label";
      if (entry.isToday) {
        valueClasses += " is-today";
      }
      if (isCompactChart) {
        valueClasses += " is-compact";
      }
      valueText.setAttribute("class", valueClasses);
      valueText.setAttribute("x", String(centerX.toFixed(1)));
      valueText.setAttribute("y", String(Math.max(12, barY - 8).toFixed(1)));
      valueText.setAttribute("text-anchor", "middle");
      valueText.textContent = isCompactChart
        ? Core.fmtCompactHours(entry.seconds)
        : Core.fmtHours(entry.seconds);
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
      selectDay(entry.dateString, elements.chartPanel);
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

  if (elements.logSubjectFilter) {
    elements.logSubjectFilter.textContent = "";
    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All subjects";
    elements.logSubjectFilter.appendChild(allOpt);
    for (let i = 0; i < subjects.length; i += 1) {
      const subjectName = subjects[i];
      const opt = document.createElement("option");
      opt.value = subjectName;
      opt.textContent = subjectName;
      if (state.logFilterSubject === subjectName) {
        opt.selected = true;
      }
      elements.logSubjectFilter.appendChild(opt);
    }
    elements.logSubjectFilter.value = state.logFilterSubject;
  }

  const hasDateFilter = Core.isValidDateString(state.logFilterDate);
  if (elements.logDateFilter.value !== (hasDateFilter ? state.logFilterDate : "")) {
    elements.logDateFilter.value = hasDateFilter ? state.logFilterDate : "";
  }
  if (elements.logDateDisplay) {
    if (hasDateFilter) {
      elements.logDateDisplay.textContent = Core.formatReadableDate(state.logFilterDate);
      elements.logDateDisplay.classList.remove("is-placeholder");
    } else {
      elements.logDateDisplay.textContent = "Filter by date";
      elements.logDateDisplay.classList.add("is-placeholder");
    }
  }
  elements.logDateClear.hidden = !hasDateFilter;

  const grouped = Core.groupSessionsForLog(state.sessions, {
    subject: state.logFilterSubject,
    date: hasDateFilter ? state.logFilterDate : "",
    limit: state.logVisibleLimit,
    referenceDate: new Date(),
  });

  elements.studyLogCount.textContent = formatSessionCount(grouped.totalMatchingCount);
  elements.studyLogGroups.textContent = "";

  if (grouped.groups.length === 0) {
    elements.studyLogEmptyWrap.hidden = false;
    elements.studyLogPagination.hidden = true;
    if (hasDateFilter) {
      const formattedDate = Core.formatReadableDate(state.logFilterDate);
      elements.studyLogEmpty.textContent =
        state.logFilterSubject === "all"
          ? "No sessions logged on " + formattedDate
          : "No " + state.logFilterSubject + " sessions logged on " + formattedDate;
      elements.studyLogClearDateEmpty.hidden = false;
    } else {
      elements.studyLogEmpty.textContent =
        state.logFilterSubject === "all"
          ? "No sessions logged yet"
          : "No sessions for " + state.logFilterSubject;
      elements.studyLogClearDateEmpty.hidden = true;
    }
    return;
  }

  elements.studyLogEmptyWrap.hidden = true;
  elements.studyLogClearDateEmpty.hidden = true;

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

  if (grouped.remainingCount > 0) {
    elements.studyLogPagination.hidden = false;
    elements.studyLogShowMore.textContent =
      "Show more (" + grouped.remainingCount + " remaining)";
  } else {
    elements.studyLogPagination.hidden = true;
  }
}

function formatShortDate(ms) {
  return Core.formatReadableDate(getLocalDateString(new Date(ms))).replace(/ \d{4}$/, "");
}

function getCoverageVerdict(forecast) {
  const needed = forecast.neededPerWeek;
  const hours = needed === 1 ? " hour a week" : " hours a week";
  if (forecast.status === "done") {
    return "You’ve covered the whole syllabus. From here it’s all about keeping it lit.";
  }
  if (forecast.status === "not-started") {
    return "Study " + needed + hours + " and you’ll finish by " + formatShortDate(forecast.revisionMs) + ".";
  }
  if (forecast.status === "on-track") {
    return "You’re on track. At this pace you finish by " + formatShortDate(forecast.finishMs) +
      ", before the last weeks for revision.";
  }
  if (forecast.status === "behind") {
    const finish =
      forecast.finishMs > forecast.examMs
        ? "At this pace you won’t finish before the exam."
        : "At this pace you finish on " + formatShortDate(forecast.finishMs) + ", which eats into revision.";
    return finish + " " + needed + hours + " on topics you haven’t covered fixes it.";
  }
  return "Set your exam date in Profile to see if you’re on track.";
}

function renderCoverage() {
  const now = Date.now();
  const forecast = Core.getCoverageForecast(
    state.topics,
    state.sessions,
    state.exam ? state.exam.date : "",
    now
  );
  elements.coveragePanel.hidden = forecast.total === 0;
  if (forecast.total === 0) {
    return;
  }
  elements.coverageHeading.textContent = Core.formatPercent(forecast.doneMinutes, forecast.totalMinutes);
  elements.coverageLine.textContent =
    "of the syllabus covered, about " + Math.round(forecast.doneMinutes / 60) + " of " +
    Math.round(forecast.totalMinutes / 60) + " hours";
  elements.coverageVerdict.textContent = getCoverageVerdict(forecast);
  elements.coverageVerdict.hidden = false;
  renderCoverageChart(forecast, now);
}

// Share of the syllabus covered so far (solid), where this pace leads (dashed), and the revision weeks.
function renderCoverageChart(forecast, now) {
  const container = elements.coverageChart;
  container.textContent = "";
  if (forecast.gains.length === 0 || forecast.examMs === null || forecast.examMs <= now) {
    return;
  }
  const add = function (parent, tag, attributes, text) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attributes).forEach(function (key) {
      node.setAttribute(key, String(attributes[key]));
    });
    if (text) {
      node.textContent = text;
    }
    parent.appendChild(node);
    return node;
  };
  const width = Math.max(280, Math.round(container.clientWidth || 320));
  const height = width >= 640 ? 260 : 210;
  const top = 26;
  const bottom = height - 28;
  const day = 86400000;
  const first = forecast.gains[0].ms;
  const startMs = Math.min(first, now - 14 * day);
  const x = function (ms) {
    return ((ms - startMs) / (forecast.examMs - startMs)) * width;
  };
  const y = function (minutes) {
    return bottom - (minutes / forecast.totalMinutes) * (bottom - top);
  };
  const doneAt = function (ms) {
    return forecast.gains.reduce(function (sum, gain) {
      return gain.ms <= ms ? sum + gain.minutes : sum;
    }, 0);
  };
  const projectedAt = function (ms) {
    const minutes = forecast.doneMinutes + ((ms - now) / (7 * day)) * forecast.perWeek;
    return Math.min(forecast.totalMinutes, minutes);
  };

  const svg = add(container, "svg", {
    viewBox: "0 0 " + width + " " + height,
    role: "img",
    "aria-label":
      Core.formatPercent(forecast.doneMinutes, forecast.totalMinutes) + " of the syllabus covered. " + getCoverageVerdict(forecast),
  });
  const revisionMs = forecast.revisionMs || forecast.examMs - 30 * day;
  if (revisionMs > now) {
    add(svg, "rect", {
      class: "coverage-revision",
      x: x(revisionMs),
      y: top,
      width: width - x(revisionMs),
      height: bottom - top,
    });
    add(svg, "text", { class: "coverage-text", x: width - 6, y: bottom - 8, "text-anchor": "end" }, "Revision");
  }
  add(svg, "line", { class: "coverage-rule", x1: 0, x2: width, y1: top, y2: top });
  add(svg, "line", { class: "coverage-rule", x1: 0, x2: width, y1: bottom, y2: bottom });
  add(svg, "text", { class: "coverage-text", x: 0, y: top - 9 }, "Whole syllabus");

  let path = "M" + x(startMs) + " " + y(0);
  let reached = 0;
  forecast.gains.forEach(function (gain) {
    reached += gain.minutes;
    path += " H" + x(gain.ms).toFixed(1) + " V" + y(reached).toFixed(1);
  });
  path += " H" + x(now).toFixed(1);
  add(svg, "path", { class: "coverage-area", d: path + " V" + bottom + " H0 Z" });
  if (forecast.finishMs !== null) {
    const endMs = Math.min(forecast.finishMs, forecast.examMs);
        add(svg, "line", {
      class: "coverage-projection",
      x1: x(now),
      y1: y(forecast.doneMinutes),
      x2: x(endMs),
      y2: y(projectedAt(endMs)),
    });
  }
  add(svg, "path", { class: "coverage-actual", d: path });
  add(svg, "circle", { class: "coverage-dot", cx: x(now), cy: y(forecast.doneMinutes), r: 5 });

  const todayX = x(now);
  add(svg, "text", { class: "coverage-text is-strong", x: Math.max(20, todayX), y: height - 8, "text-anchor": "middle" }, "Today");
  add(svg, "text", { class: "coverage-text", x: width, y: height - 8, "text-anchor": "end" }, "Exam, " + formatShortDate(forecast.examMs));

  const cursor = add(svg, "line", { class: "coverage-cursor", y1: top, y2: bottom, visibility: "hidden" });
  const tip = add(svg, "text", { class: "coverage-text is-strong", y: top - 9, visibility: "hidden" });
  const showAt = function (event) {
    const box = svg.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const ms = startMs + ratio * (forecast.examMs - startMs);
    const cx = ratio * width;
    cursor.setAttribute("x1", cx);
    cursor.setAttribute("x2", cx);
    const isPast = ms <= now;
    tip.textContent =
      formatShortDate(ms) + ": " + (isPast ? "" : "about ") +
      Core.formatPercent(isPast ? doneAt(ms) : projectedAt(ms), forecast.totalMinutes) + " covered";
    tip.setAttribute("x", Math.max(170, Math.min(width - 80, cx)));
    tip.setAttribute("text-anchor", "middle");
    cursor.setAttribute("visibility", "visible");
    tip.setAttribute("visibility", "visible");
  };
  svg.addEventListener("pointermove", showAt);
  svg.addEventListener("pointerdown", showAt);
  svg.addEventListener("pointerleave", function () {
    cursor.setAttribute("visibility", "hidden");
    tip.setAttribute("visibility", "hidden");
  });
}

function renderMockTests() {
  const stats = Core.getMockTestStats(state.mockTests);
  const hasMocks = stats.count > 0;

  elements.mockTestsEmpty.hidden = hasMocks;
  elements.mockTestsContent.hidden = !hasMocks;

  if (!hasMocks) {
    elements.mockChartContainer.textContent = "";
    elements.mockTestsList.textContent = "";
    return;
  }

  elements.mockStatLatest.textContent = stats.latest.percent + "%";
  elements.mockStatBest.textContent = "Best " + stats.bestPercent + "%";
  elements.mockStatAvg.textContent = "Average " + stats.avgPercent + "%";
  elements.mockStatTrend.hidden = stats.trendDelta === null;
  elements.mockStatTrend.textContent =
    stats.trendDelta === 0
      ? "Same as the one before"
      : (stats.trendDelta > 0 ? "Up " : "Down ") + Math.abs(stats.trendDelta) + " points from the one before";

  // SVG line chart only when >= 2 mocks exist
  if (stats.count >= 2) {
    elements.mockChartWrap.hidden = false;
    renderMockTrendChart(stats);
  } else {
    elements.mockChartWrap.hidden = true;
    elements.mockChartContainer.textContent = "";
  }

  // Compact list (newest first)
  elements.mockTestsList.textContent = "";
  const desc = Core.sortMockTests(state.mockTests, "desc");
  for (let i = 0; i < desc.length; i += 1) {
    const mock = desc[i];
    const percent = Math.round((mock.score / mock.maxScore) * 1000) / 10;

    const li = document.createElement("li");
    li.className = "mock-test-row";

    const main = document.createElement("div");
    main.className = "mock-test-main";

    const titleEl = document.createElement("span");
    titleEl.className = "mock-test-title";
    titleEl.textContent = mock.title;

    const metaParts = [Core.formatReadableDate(mock.date)];
    if (mock.accuracy !== null && mock.accuracy !== undefined) {
      metaParts.push("Acc " + mock.accuracy + "%");
    }
    if (mock.cutoff !== null && mock.cutoff !== undefined) {
      metaParts.push("Cutoff " + mock.cutoff);
    }
    const metaEl = document.createElement("span");
    metaEl.className = "mock-test-meta tabular-nums";
    metaEl.textContent = metaParts.join(" · ");

    main.appendChild(titleEl);
    main.appendChild(metaEl);

    const wrongNames = mock.weakTopicIds.map(getTopicById).filter(Boolean).map(function (topic) {
      return topic.name;
    });
    if (wrongNames.length > 0) {
      const wrongEl = document.createElement("p");
      wrongEl.className = "mock-test-note";
      wrongEl.textContent = "Wrong: " + wrongNames.join(", ");
      main.appendChild(wrongEl);
    }

    if (mock.note && mock.note.trim().length > 0) {
      const noteEl = document.createElement("p");
      noteEl.className = "mock-test-note";
      noteEl.textContent = mock.note.trim();
      main.appendChild(noteEl);
    }

    const right = document.createElement("div");
    right.className = "mock-test-right";

    const scoreEl = document.createElement("span");
    scoreEl.className = "mock-test-score tabular-nums";
    scoreEl.textContent = mock.score + "/" + mock.maxScore + " (" + percent + "%)";

    const queueBtn = document.createElement("button");
    queueBtn.type = "button";
    queueBtn.className = "mock-queue-btn";
    queueBtn.textContent = "Plan revision";
    queueBtn.setAttribute("aria-label", "Queue revision topic from " + mock.title);
    queueBtn.setAttribute("title", "Plan a revision from this mock");
    queueBtn.addEventListener("click", function () {
      const prefillTopic =
        mock.note && mock.note.trim().length > 0 ? mock.note.trim() : mock.title;
      openRevisionDialog({
        topic: prefillTopic,
        dueDate: Core.addLocalDays(getLocalDateString(new Date()), 1),
      });
    });

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "icon-btn icon-btn-sm";
    editBtn.setAttribute("aria-label", "Edit mock test " + mock.title);
    editBtn.setAttribute("title", "Edit mock test");
    editBtn.appendChild(createPencilIcon());
    editBtn.addEventListener("click", function () {
      openMockDialog(mock);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-btn icon-btn-sm icon-btn-delete";
    delBtn.setAttribute("aria-label", "Delete mock test " + mock.title);
    delBtn.setAttribute("title", "Delete mock test");
    delBtn.appendChild(createTrashIcon());
    delBtn.addEventListener("click", function () {
      deleteMockTest(mock.id);
    });

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "mock-test-actions";
    actionsWrap.appendChild(queueBtn);
    actionsWrap.appendChild(editBtn);
    actionsWrap.appendChild(delBtn);

    right.appendChild(scoreEl);
    right.appendChild(actionsWrap);

    li.appendChild(main);
    li.appendChild(right);
    elements.mockTestsList.appendChild(li);
  }
}

function renderMockTrendChart(stats) {
  const points = stats.points;
  const width = Math.max(280, Math.round(elements.mockChartContainer.clientWidth || 480));
  const height = 180;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  let minY = 100;
  let maxY = 0;
  for (let i = 0; i < points.length; i += 1) {
    if (points[i].percent < minY) minY = points[i].percent;
    if (points[i].percent > maxY) maxY = points[i].percent;
  }
  if (stats.latestCutoffPercent !== null) {
    if (stats.latestCutoffPercent < minY) minY = stats.latestCutoffPercent;
    if (stats.latestCutoffPercent > maxY) maxY = stats.latestCutoffPercent;
  }
  minY = Math.max(0, Math.floor((minY - 8) / 10) * 10);
  maxY = Math.min(100, Math.ceil((maxY + 8) / 10) * 10);
  if (maxY - minY < 20) {
    minY = Math.max(0, maxY - 20);
  }
  const spanY = Math.max(1, maxY - minY);

  const toX = function (idx) {
    return padLeft + (plotW * idx) / (points.length - 1);
  };
  const toY = function (pct) {
    return padTop + plotH - ((pct - minY) / spanY) * plotH;
  };

  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "mock-chart-svg");
  svg.setAttribute("viewBox", "0 0 " + width + " " + height);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Mock test score percentage trend");

  // Baseline + Y ticks
  const yTicks = [minY, Math.round((minY + maxY) / 2), maxY];
  for (let i = 0; i < yTicks.length; i += 1) {
    const ty = toY(yTicks[i]);
    const grid = document.createElementNS(SVG_NS, "line");
    grid.setAttribute("class", "chart-grid-line");
    grid.setAttribute("x1", String(padLeft));
    grid.setAttribute("y1", ty.toFixed(1));
    grid.setAttribute("x2", String(width - padRight));
    grid.setAttribute("y2", ty.toFixed(1));
    svg.appendChild(grid);

    const lbl = document.createElementNS(SVG_NS, "text");
    lbl.setAttribute("class", "chart-day-text");
    lbl.setAttribute("x", String(padLeft - 6));
    lbl.setAttribute("y", (ty + 3.5).toFixed(1));
    lbl.setAttribute("text-anchor", "end");
    lbl.textContent = yTicks[i] + "%";
    svg.appendChild(lbl);
  }

  // Cutoff horizontal dashed line with label anchored directly beside it inside the SVG
  if (stats.latestCutoffPercent !== null) {
    const cy = toY(stats.latestCutoffPercent);
    const cutLine = document.createElementNS(SVG_NS, "line");
    cutLine.setAttribute("class", "mock-cutoff-line");
    cutLine.setAttribute("x1", String(padLeft));
    cutLine.setAttribute("y1", cy.toFixed(1));
    cutLine.setAttribute("x2", String(width - padRight));
    cutLine.setAttribute("y2", cy.toFixed(1));
    svg.appendChild(cutLine);

    const cutLabelY = cy - padTop < 14 ? cy + 13 : cy - 5;
    const cutLabel = document.createElementNS(SVG_NS, "text");
    cutLabel.setAttribute("class", "mock-cutoff-label tabular-nums");
    cutLabel.setAttribute("x", String(padLeft));
    cutLabel.setAttribute("y", cutLabelY.toFixed(1));
    cutLabel.setAttribute("text-anchor", "start");
    cutLabel.textContent = "Cutoff " + stats.latestCutoffPercent + "%";
    svg.appendChild(cutLabel);

    elements.mockChartCutoffNote.textContent = "";
    elements.mockChartCutoffNote.hidden = true;
  } else {
    elements.mockChartCutoffNote.textContent = "";
    elements.mockChartCutoffNote.hidden = true;
  }

  // Subtle vertical gradient area under the trend line
  const defs = document.createElementNS(SVG_NS, "defs");
  const grad = document.createElementNS(SVG_NS, "linearGradient");
  grad.setAttribute("id", "mock-trend-area-grad");
  grad.setAttribute("x1", "0");
  grad.setAttribute("y1", "0");
  grad.setAttribute("x2", "0");
  grad.setAttribute("y2", "1");
  const stopTop = document.createElementNS(SVG_NS, "stop");
  stopTop.setAttribute("offset", "0%");
  stopTop.setAttribute("class", "mock-area-stop-top");
  const stopBottom = document.createElementNS(SVG_NS, "stop");
  stopBottom.setAttribute("offset", "100%");
  stopBottom.setAttribute("class", "mock-area-stop-bottom");
  grad.appendChild(stopTop);
  grad.appendChild(stopBottom);
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Polyline trend + gradient fill area
  const coords = [];
  for (let i = 0; i < points.length; i += 1) {
    coords.push(toX(i).toFixed(1) + "," + toY(points[i].percent).toFixed(1));
  }
  const baseLineY = (padTop + plotH).toFixed(1);
  const areaCoords = [
    toX(0).toFixed(1) + "," + baseLineY,
  ]
    .concat(coords)
    .concat([toX(points.length - 1).toFixed(1) + "," + baseLineY]);
  const areaPoly = document.createElementNS(SVG_NS, "polygon");
  areaPoly.setAttribute("class", "mock-trend-area");
  areaPoly.setAttribute("points", areaCoords.join(" "));
  svg.appendChild(areaPoly);

  const pathLine = document.createElementNS(SVG_NS, "polyline");
  pathLine.setAttribute("class", "mock-trend-line");
  pathLine.setAttribute("points", coords.join(" "));
  svg.appendChild(pathLine);

  let selectedTooltip = "";
  for (let i = 0; i < points.length; i += 1) {
    const pt = points[i];
    const px = toX(i);
    const py = toY(pt.percent);
    const readout = pt.title + " · " + pt.percent + "% (" + pt.score + "/" + pt.maxScore + ")";
    const isSelected = state.selectedMockId === pt.id;
    if (isSelected) {
      selectedTooltip = readout;
    }

    const g = document.createElementNS(SVG_NS, "g");
    g.setAttribute("class", isSelected ? "mock-point-group is-selected" : "mock-point-group");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", readout);

    const titleEl = document.createElementNS(SVG_NS, "title");
    titleEl.textContent = readout;
    g.appendChild(titleEl);

    const hit = document.createElementNS(SVG_NS, "circle");
    hit.setAttribute("cx", px.toFixed(1));
    hit.setAttribute("cy", py.toFixed(1));
    hit.setAttribute("r", "14");
    hit.setAttribute("fill", "transparent");
    g.appendChild(hit);

    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("class", "mock-point-dot");
    dot.setAttribute("cx", px.toFixed(1));
    dot.setAttribute("cy", py.toFixed(1));
    dot.setAttribute("r", "3.5");
    g.appendChild(dot);

    const showTip = function () {
      elements.mockChartTooltip.textContent = readout;
      elements.mockChartTooltip.hidden = false;
    };
    const restoreTip = function () {
      if (selectedTooltip) {
        elements.mockChartTooltip.textContent = selectedTooltip;
        elements.mockChartTooltip.hidden = false;
      } else {
        elements.mockChartTooltip.textContent = "";
        elements.mockChartTooltip.hidden = true;
      }
    };
    const toggleSel = function () {
      state.selectedMockId = state.selectedMockId === pt.id ? "" : pt.id;
      renderMockTrendChart(stats);
    };

    g.addEventListener("mouseenter", showTip);
    g.addEventListener("mouseleave", restoreTip);
    g.addEventListener("focus", showTip);
    g.addEventListener("blur", restoreTip);
    g.addEventListener("click", toggleSel);
    g.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        toggleSel();
      }
    });

    svg.appendChild(g);

    // Date labels on first and last (plus middle if roomy)
    if (i === 0 || i === points.length - 1 || (points.length >= 5 && i === Math.floor(points.length / 2))) {
      const dl = document.createElementNS(SVG_NS, "text");
      dl.setAttribute("class", "chart-day-text");
      dl.setAttribute("x", px.toFixed(1));
      dl.setAttribute("y", String(height - 8));
      dl.setAttribute("text-anchor", i === 0 ? "start" : i === points.length - 1 ? "end" : "middle");
      dl.textContent = Core.formatReadableDate(pt.date).replace(/ \d{4}$/, "");
      svg.appendChild(dl);
    }
  }

  if (selectedTooltip) {
    elements.mockChartTooltip.textContent = selectedTooltip;
    elements.mockChartTooltip.hidden = false;
  } else {
    elements.mockChartTooltip.textContent = "";
    elements.mockChartTooltip.hidden = true;
  }

  elements.mockChartContainer.textContent = "";
  elements.mockChartContainer.appendChild(svg);
}

// Pick wrong topics from a list; tap a picked one to take it out again.
function renderMockWeakTopics() {
  const select = elements.mockWeakSelect;
  select.textContent = "";
  select.appendChild(new Option("Add a topic", ""));
  Core.buildSyllabusMap(state.topics, [], Date.now()).groups.forEach(function (group) {
    const options = document.createElement("optgroup");
    options.label = group.subject;
    group.tiles.forEach(function (tile) {
      if (!state.mockWeakIds.includes(tile.topic.id)) {
        options.appendChild(new Option(tile.topic.name, tile.topic.id));
      }
    });
    select.appendChild(options);
  });

  elements.mockWeakList.textContent = "";
  const picked = state.mockWeakIds.map(getTopicById).filter(Boolean);
  picked.forEach(function (topic) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mock-weak-topic";
    button.setAttribute("data-ink", Core.getSubjectInk(topic.subject, state.labels).id);
    button.setAttribute("aria-label", "Remove " + topic.name);
    button.textContent = topic.name;
    button.addEventListener("click", function () {
      state.mockWeakIds = state.mockWeakIds.filter(function (id) {
        return id !== topic.id;
      });
      renderMockWeakTopics();
      select.focus();
    });
    elements.mockWeakList.appendChild(button);
  });
  elements.mockWeakHint.textContent =
    picked.length > 0
      ? "These dim on your map until you study them again. Tap one to remove it."
      : "They dim on your map until you study them again.";
}

function getMockSavedMessage(mock) {
  const count = mock.weakTopicIds.length;
  return count === 0
    ? "Logged " + mock.title
    : "Mock saved. " + count + (count === 1 ? " topic needs" : " topics need") + " another look.";
}

function openMockDialog(mockToEdit) {
  state.dialogLastFocus = document.activeElement;
  const isEditing = Boolean(mockToEdit && mockToEdit.id);
  if (isEditing) {
    state.editingMockId = mockToEdit.id;
    if (elements.mockDialogTitle) elements.mockDialogTitle.textContent = "Edit mock test";
    if (elements.mockSaveButton) elements.mockSaveButton.textContent = "Save changes";
    elements.mockTitleInput.value = mockToEdit.title || "";
    elements.mockDateInput.value = mockToEdit.date || getLocalDateString(new Date());
    elements.mockScoreInput.value = String(mockToEdit.score);
    elements.mockMaxInput.value = String(mockToEdit.maxScore);
    elements.mockCutoffInput.value =
      mockToEdit.cutoff !== null && mockToEdit.cutoff !== undefined ? String(mockToEdit.cutoff) : "";
    elements.mockAccuracyInput.value =
      mockToEdit.accuracy !== null && mockToEdit.accuracy !== undefined ? String(mockToEdit.accuracy) : "";
    elements.mockNoteInput.value = mockToEdit.note || "";
  } else {
    state.editingMockId = null;
    if (elements.mockDialogTitle) elements.mockDialogTitle.textContent = "Log mock test";
    if (elements.mockSaveButton) elements.mockSaveButton.textContent = "Save mock";
    elements.mockTitleInput.value = "";
    elements.mockDateInput.value = getLocalDateString(new Date());
    elements.mockScoreInput.value = "";
    elements.mockMaxInput.value = "200";
    elements.mockCutoffInput.value = "";
    elements.mockAccuracyInput.value = "";
    elements.mockNoteInput.value = "";
  }
  if (elements.mockQueueSubjectSelect) {
    elements.mockQueueSubjectSelect.textContent = "";
    for (let i = 0; i < state.labels.length; i += 1) {
      const opt = document.createElement("option");
      opt.value = state.labels[i];
      opt.textContent = state.labels[i];
      if (state.labels[i] === state.selectedLabel) {
        opt.selected = true;
      }
      elements.mockQueueSubjectSelect.appendChild(opt);
    }
  }
  if (elements.mockQueueTopicInput) {
    elements.mockQueueTopicInput.value = "";
  }
  if (elements.mockQueueDetails) {
    elements.mockQueueDetails.open = false;
    elements.mockQueueDetails.hidden = state.topics.length > 0;
  }
  state.mockWeakIds = isEditing ? mockToEdit.weakTopicIds.slice() : [];
  elements.mockWeakField.hidden = state.topics.length === 0;
  renderMockWeakTopics();
  setFeedback(elements.mockFormFeedback, "", "");
  elements.mockDialogBackdrop.hidden = false;
  elements.mockTitleInput.focus();
}

function closeMockDialog() {
  if (elements.mockDialogBackdrop.hidden) {
    return;
  }
  elements.mockDialogBackdrop.hidden = true;
  state.editingMockId = null;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function submitMockForm(event) {
  event.preventDefault();
  const payload = {
    title: elements.mockTitleInput.value,
    date: elements.mockDateInput.value,
    score: elements.mockScoreInput.value,
    maxScore: elements.mockMaxInput.value,
    cutoff: elements.mockCutoffInput.value,
    accuracy: elements.mockAccuracyInput.value,
    note: elements.mockNoteInput.value,
    weakTopicIds: state.mockWeakIds,
  };

  const queueTopic = elements.mockQueueTopicInput
    ? elements.mockQueueTopicInput.value.trim()
    : "";
  const buildQueuedTopic = function () {
    if (queueTopic.length === 0) {
      return { valid: true, item: null };
    }
    const queueSubject =
      (elements.mockQueueSubjectSelect && elements.mockQueueSubjectSelect.value) ||
      state.selectedLabel ||
      state.labels[0];
    return Core.createRevisionItem(
      {
        subject: queueSubject,
        topic: queueTopic,
        dueDate: Core.addLocalDays(getLocalDateString(new Date()), 1),
      },
      { crypto: window.crypto, nowMs: Date.now(), referenceDate: new Date() }
    );
  };

  if (state.editingMockId) {
    let idx = -1;
    for (let i = 0; i < state.mockTests.length; i += 1) {
      if (state.mockTests[i].id === state.editingMockId) {
        idx = i;
        break;
      }
    }
    if (idx === -1) {
      setFeedback(elements.mockFormFeedback, "That mock test no longer exists.", "error");
      return;
    }
    const updated = Core.updateMockTestRecord(state.mockTests[idx], payload);
    if (!updated.valid) {
      setFeedback(elements.mockFormFeedback, updated.error, "error");
      return;
    }
    const queuedEdit = buildQueuedTopic();
    if (!queuedEdit.valid) {
      setFeedback(elements.mockFormFeedback, queuedEdit.error, "error");
      return;
    }
    state.mockTests[idx] = updated.mockTest;
    saveMockTests(state.mockTests);
    if (queuedEdit.item) {
      state.revisionQueue.push(queuedEdit.item);
      saveRevisionQueue(state.revisionQueue);
    }
    closeMockDialog();
    renderTodayAndStreak();
    if (state.currentView === "insights") {
      renderMockTests();
      if (queuedEdit.item) {
        renderRevisionQueue();
      }
    }
    showToast(
      queuedEdit.item
        ? "Mock updated · Added topic to Revision Queue"
        : "Updated " + updated.mockTest.title,
      { durationMs: TOAST_INFO_DURATION_MS }
    );
    return;
  }

  const created = Core.createMockTestRecord(payload, { crypto: window.crypto, nowMs: Date.now() });
  if (!created.valid) {
    setFeedback(elements.mockFormFeedback, created.error, "error");
    return;
  }
  const queuedCreate = buildQueuedTopic();
  if (!queuedCreate.valid) {
    setFeedback(elements.mockFormFeedback, queuedCreate.error, "error");
    return;
  }

  state.mockTests.push(created.mockTest);
  saveMockTests(state.mockTests);
  if (queuedCreate.item) {
    state.revisionQueue.push(queuedCreate.item);
    saveRevisionQueue(state.revisionQueue);
  }
  closeMockDialog();
  renderTodayAndStreak();
  if (state.currentView === "insights") {
    renderInsights();
    if (queuedCreate.item) {
      renderRevisionQueue();
    }
  }
  showToast(
    queuedCreate.item
      ? "Mock saved · Added topic to Revision Queue"
      : getMockSavedMessage(created.mockTest),
    { durationMs: TOAST_INFO_DURATION_MS }
  );
}

function deleteMockTest(mockId) {
  let removed = null;
  for (let i = 0; i < state.mockTests.length; i += 1) {
    if (state.mockTests[i].id === mockId) {
      removed = state.mockTests[i];
      break;
    }
  }
  if (!removed) {
    return;
  }
  state.mockTests = state.mockTests.filter(function (m) {
    return m.id !== mockId;
  });
  if (state.selectedMockId === mockId) {
    state.selectedMockId = "";
  }
  saveMockTests(state.mockTests);
  if (state.currentView === "insights") {
    renderMockTests();
  }

  showToast("Deleted " + removed.title, {
    durationMs: TOAST_UNDO_DURATION_MS,
    onUndo: function () {
      if (!state.mockTests.some(function (m) { return m.id === removed.id; })) {
        state.mockTests.push(removed);
        saveMockTests(state.mockTests);
        if (state.currentView === "insights") {
          renderMockTests();
        }
      }
    },
  });
}

function renderRevisionQueue() {
  const now = new Date();
  const due = Core.getDueRevisions(state.revisionQueue, now);
  const upcoming = Core.getUpcomingRevisions(state.revisionQueue, now);
  const combined = due.concat(upcoming);

  elements.revisionQueueCounts.textContent = due.length + " due · " + upcoming.length + " upcoming";
  elements.revisionQueueList.textContent = "";

  const hasItems = combined.length > 0;
  elements.revisionQueueEmpty.hidden = hasItems;
  elements.revisionQueueList.hidden = !hasItems;
  if (!hasItems) {
    return;
  }

  for (let i = 0; i < combined.length; i += 1) {
    const item = combined[i];
    const isDue = i < due.length;

    const li = document.createElement("li");
    li.className = "revision-queue-row";

    const main = document.createElement("div");
    main.className = "revision-queue-main";

    const topicLine = document.createElement("div");
    topicLine.className = "revision-queue-topic-line";
    topicLine.appendChild(createSubjectDot(item.subject));

    const topicEl = document.createElement("span");
    topicEl.className = "revision-queue-topic";
    topicEl.textContent = item.topic;
    topicLine.appendChild(topicEl);

    const statusTag = document.createElement("span");
    statusTag.className = item.isOverdue
      ? "revision-due-tag is-overdue"
      : isDue
        ? "revision-due-tag is-due-today"
        : "revision-due-tag";
    if (item.isOverdue) {
      statusTag.textContent = item.daysOverdue + "d overdue";
    } else if (isDue) {
      statusTag.textContent = "Due today";
    } else {
      statusTag.textContent = "Due " + Core.formatReadableDate(item.dueDate).replace(/ \d{4}$/, "");
    }
    const subLine = document.createElement("div");
    subLine.className = "revision-queue-sub-line";

    const subjEl = document.createElement("span");
    subjEl.className = "revision-queue-subject";
    subjEl.textContent = item.subject;

    const sepEl = document.createElement("span");
    sepEl.className = "revision-queue-sep";
    sepEl.setAttribute("aria-hidden", "true");
    sepEl.textContent = "·";

    subLine.appendChild(subjEl);
    subLine.appendChild(sepEl);
    subLine.appendChild(statusTag);

    main.appendChild(topicLine);
    main.appendChild(subLine);

    const actions = document.createElement("div");
    actions.className = "revision-queue-actions";

    const startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "revision-start-btn";
    startBtn.textContent = "Start";
    startBtn.setAttribute("aria-label", "Start revising " + item.topic);
    startBtn.addEventListener("click", function () {
      startRevisionSession(item);
    });

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "icon-btn icon-btn-sm revision-done-btn";
    doneBtn.setAttribute("aria-label", "Mark " + item.topic + " as revised");
    doneBtn.setAttribute("title", "Mark as revised");
    doneBtn.appendChild(createCheckIcon());
    doneBtn.addEventListener("click", function () {
      markRevisionDone(item.id);
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "icon-btn icon-btn-sm icon-btn-delete";
    delBtn.setAttribute("aria-label", "Delete revision " + item.topic);
    delBtn.setAttribute("title", "Delete revision");
    delBtn.appendChild(createTrashIcon());
    delBtn.addEventListener("click", function () {
      deleteRevisionItem(item.id);
    });

    actions.appendChild(startBtn);
    actions.appendChild(doneBtn);
    actions.appendChild(delBtn);

    li.appendChild(main);
    li.appendChild(actions);
    elements.revisionQueueList.appendChild(li);
  }
}

function openRevisionDialog(prefill) {
  const opts = prefill && typeof prefill === "object" ? prefill : {};
  state.dialogLastFocus = document.activeElement;
  const preferredSubject =
    typeof opts.subject === "string" && opts.subject.trim().length > 0
      ? opts.subject.trim()
      : state.selectedLabel;
  elements.revisionSubjectSelect.textContent = "";
  for (let i = 0; i < state.labels.length; i += 1) {
    const opt = document.createElement("option");
    opt.value = state.labels[i];
    opt.textContent = state.labels[i];
    if (state.labels[i].toLowerCase() === preferredSubject.toLowerCase()) {
      opt.selected = true;
    }
    elements.revisionSubjectSelect.appendChild(opt);
  }
  const hasTopicPrefill = typeof opts.topic === "string" && opts.topic.trim().length > 0;
  elements.revisionTopicInput.value = hasTopicPrefill
    ? opts.topic.trim().slice(0, Core.LIMITS.MAX_REVISION_TOPIC_LENGTH)
    : "";
  elements.revisionDueInput.value =
    typeof opts.dueDate === "string" && Core.isValidDateString(opts.dueDate)
      ? opts.dueDate
      : Core.addLocalDays(getLocalDateString(new Date()), 1);
  setFeedback(elements.revisionFormFeedback, "", "");
  elements.revisionDialogBackdrop.hidden = false;
  if (hasTopicPrefill) {
    elements.revisionSubjectSelect.focus();
  } else {
    elements.revisionTopicInput.focus();
  }
}

function closeRevisionDialog() {
  if (elements.revisionDialogBackdrop.hidden) {
    return;
  }
  elements.revisionDialogBackdrop.hidden = true;
  if (state.dialogLastFocus && typeof state.dialogLastFocus.focus === "function") {
    state.dialogLastFocus.focus();
  }
  state.dialogLastFocus = null;
}

function submitRevisionForm(event) {
  event.preventDefault();
  const created = Core.createRevisionItem(
    {
      subject: elements.revisionSubjectSelect.value,
      topic: elements.revisionTopicInput.value,
      dueDate: elements.revisionDueInput.value,
    },
    { crypto: window.crypto, nowMs: Date.now(), referenceDate: new Date() }
  );
  if (!created.valid) {
    setFeedback(elements.revisionFormFeedback, created.error, "error");
    return;
  }

  state.revisionQueue.push(created.item);
  saveRevisionQueue(state.revisionQueue);
  closeRevisionDialog();
  renderTodayAndStreak();
  if (state.currentView === "insights") {
    renderRevisionQueue();
  }
  showToast("Scheduled " + created.item.topic, { durationMs: TOAST_INFO_DURATION_MS });
}

function renderInsightsSubTabs() {
  const activeTab = elements.insightsTabPanels[state.insightsTab] ? state.insightsTab : "overview";
  state.insightsTab = activeTab;
  for (let i = 0; i < elements.insightsTabButtons.length; i += 1) {
    const btn = elements.insightsTabButtons[i];
    const tabKey = btn.getAttribute("data-insights-tab");
    const isActive = tabKey === activeTab;
    btn.setAttribute("aria-selected", isActive ? "true" : "false");
    btn.setAttribute("tabindex", isActive ? "0" : "-1");
  }
  const tabKeys = ["overview", "revisions", "log"];
  for (let i = 0; i < tabKeys.length; i += 1) {
    const key = tabKeys[i];
    if (elements.insightsTabPanels[key]) {
      elements.insightsTabPanels[key].hidden = key !== activeTab;
    }
  }
}

function setInsightsTab(tabName) {
  if (!elements.insightsTabPanels[tabName]) {
    return;
  }
  state.insightsTab = tabName;
  renderInsights();
}

function renderInsights() {
  renderInsightsSubTabs();
  const hasSessions = state.sessions.length > 0;

  elements.shareButton.hidden = !canShareStudy();
  elements.insightsEmptyCard.hidden = hasSessions;
  elements.insightsKpiGrid.hidden = !hasSessions;
  elements.heatmapPanel.hidden = !hasSessions;
  elements.chartPanel.hidden = !hasSessions;
  elements.studyLogPanel.hidden = false;

  if (state.insightsTab === "revisions") {
    renderRevisionQueue();
    renderMockTests();
    return;
  }

  if (state.insightsTab === "log") {
    renderStudyLog();
    return;
  }

  // Overview tab
  renderCoverage();
  renderAttention();
  if (!hasSessions) {
    elements.subjectBreakdownPanel.hidden = true;
    elements.sessionModesPanel.hidden = true;

    elements.insightsEmptyExam.hidden = true;
    return;
  }

  renderKpiCards();
  renderDayDetail();
  renderHeatmap();
  renderSubjectBreakdown();
  renderWeeklyChart();
  renderSessionModes();
}

function getTopicById(topicId) {
  return (
    state.topics.find(function (topic) {
      return topic.id === topicId;
    }) || null
  );
}

function getTopicMemoryNow(topic) {
  const sessions = state.sessions.filter(function (session) {
    return session.topicId === topic.id;
  });
  const now = Date.now();
  return Core.getTopicMemory(topic, sessions, now, Core.getMissedTimes(state.mockTests, now)[topic.id]);
}

function getSyllabusMapNow() {
  return Core.buildSyllabusMap(state.topics, state.sessions, Date.now(), state.mockTests, state.labels);
}

function getSubjectTopics(subject) {
  return state.topics.filter(function (topic) {
    return !topic.hidden && topic.subject.toLowerCase() === String(subject).toLowerCase();
  });
}

function fillTopicSelect(select, topics, selectedId, emptyText) {
  select.textContent = "";
  select.appendChild(new Option(emptyText, ""));
  topics.forEach(function (topic) {
    select.appendChild(new Option(topic.name, topic.id));
  });
  select.value = selectedId || "";
  if (select.selectedIndex === -1) {
    select.value = "";
  }
}

// Topic choice under the subject on the idle timer, plus the timer tile's colour.
// The topic half of the timer's picker, and its name on the button.
function renderTopicOptions(topics) {
  const chosen = topics.find(function (topic) {
    return topic.id === state.pendingTopicId;
  });
  elements.topicSelectorLabel.hidden = topics.length === 0;
  elements.topicSelectorLabel.classList.toggle("is-unset", !chosen);
  elements.topicSelectorLabel.textContent = chosen ? chosen.name : "Choose a topic";
  elements.subjectPopover.classList.toggle("has-no-topics", topics.length === 0);
  elements.topicOptions.hidden = topics.length === 0;
  elements.topicOptions.textContent = "";
  topics.forEach(function (topic) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "topic-option";
    button.setAttribute("role", "option");
    button.setAttribute("aria-selected", topic === chosen ? "true" : "false");
    button.textContent = topic.name;
    const memory = getTopicMemoryNow(topic);
    if (memory.missed || memory.state === "fading") {
      const hint = document.createElement("span");
      hint.textContent = memory.missed ? "Wrong in a mock" : "Fading";
      button.appendChild(hint);
    }
    button.addEventListener("click", function () {
      toggleSubjectPopover(false);
      pickTopic(topic.id);
      elements.subjectSelectorButton.focus();
    });
    elements.topicOptions.appendChild(button);
  });
}

function renderFocusTopic() {
  const active = state.activeSession || state.blockComplete;
  const subject = active ? active.label : state.selectedLabel;
  const editing = isPomodoroIdle() ? getSelectedStep() : null;
  if (subject && state.breakSession === null && !(editing && editing.type === "break")) {
    document.body.setAttribute("data-ink", Core.getSubjectInk(subject, state.labels).id);
  } else {
    document.body.removeAttribute("data-ink");
  }

  const topics = getSubjectTopics(subject);
  const isIdle = !active && state.breakSession === null;
  const selected = getSelectedStep();
  const nothingToPick =
    isPomodoroIdle() && (selected ? selected.type === "break" : hasMixedRounds());
  elements.subjectSelectorWrap.parentElement.classList.toggle("is-idle-pick", nothingToPick);
  if (!isIdle) {
    renderUpNext();
    return;
  }
  const isValid = topics.some(function (topic) {
    return topic.id === state.pendingTopicId;
  });
  if (!isValid) {
    state.pendingTopicId = null;
  }
  renderTopicOptions(topics);
  renderUpNext(nothingToPick);
}

function pickTopic(topicId) {
  state.pendingTopicId = topicId === state.pendingTopicId ? null : topicId;
  state.pendingRevisionId = null;
  applyPickToPomodoro();
  renderFocusTopic();
}

// Today's plan, then what needs revising. Hidden topics and removed subjects are left out.
function getUpNextEntries(limit) {
  const today = getLocalDateString(new Date());
  const planned = Core.getDayPlan(state.planner.items, today, state.sessions)
    .filter(function (item) {
      const topic = item.topicId ? getTopicById(item.topicId) : null;
      return !item.isDone && (!item.topicId || (topic && !topic.hidden));
    })
    .map(function (item) {
      const minutes = Math.max(1, Math.round(item.minutes - item.doneMinutes));
      const isCovered = item.topicId && getTopicMemoryNow(getTopicById(item.topicId)).coverage >= 1;
      return {
        subject: item.subject,
        topicId: item.topicId,
        revisionId: null,
        name: getPlanItemName(item),
        detail:
          (item.time ? window.DFTSyllabus.formatTime(item.time) + ", " : "") +
          (item.topicId ? item.subject + ", " : "") +
          Core.fmtSessionDur(minutes * 60),
        share: item.doneMinutes / item.minutes,
        mode: isCovered ? "revise" : "learn",
      };
    });
  const isPlanned = function (topicId) {
    return planned.some(function (entry) {
      return entry.topicId === topicId;
    });
  };
  const revise = function (subject, topicId, revisionId, name) {
    return {
      subject: subject,
      topicId: topicId,
      revisionId: revisionId,
      name: name,
      detail: "Revise, " + subject,
      share: 0,
      mode: "revise",
    };
  };
  const dated = Core.getDueRevisions(state.revisionQueue, new Date()).map(function (item) {
    const topic = getSubjectTopics(item.subject).find(function (candidate) {
      return candidate.name.toLowerCase() === item.topic.toLowerCase();
    });
    return revise(item.subject, topic ? topic.id : null, item.id, item.topic);
  });
  const fading = Core.getTopicsToRevise(getSyllabusMapNow())
    .filter(function (tile) {
      return !isPlanned(tile.topic.id) && !dated.some(function (entry) {
        return entry.topicId === tile.topic.id;
      });
    })
    .map(function (tile) {
      return revise(tile.topic.subject, tile.topic.id, null, tile.topic.name);
    });
  return Core.getUpNext(planned, dated.concat(fading), limit).filter(function (entry) {
    return state.labels.indexOf(entry.subject) !== -1;
  });
}

function isPickedNext(entry) {
  if (state.blockComplete !== null || entry.subject !== state.selectedLabel) {
    return false;
  }
  return entry.revisionId === state.pendingRevisionId && entry.topicId === state.pendingTopicId;
}

// Loads the topic. Starting stays a separate tap, so a wrong tap costs nothing.
function pickUpNext(entry) {
  if (state.blockComplete !== null) {
    dismissBlockComplete();
  }
  if (entry.revisionId || state.pendingRevisionId) {
    state.sessionNoteDraft = entry.revisionId ? entry.name : "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
  }
  state.selectedLabel = entry.subject;
  state.pendingTopicId = entry.topicId;
  state.pendingRevisionId = entry.revisionId;
  state.selectedMode = entry.mode;
  state.lastStudyMode = entry.mode;
  saveLastStudyMode(entry.mode);
  applyPickToPomodoro();
  renderAll();
}

// Under the clock before and after a session. While the timer runs there is only the time.
function renderUpNext(nothingToPick) {
  const isAway =
    state.topics.length === 0 ||
    state.activeSession !== null ||
    state.breakSession !== null ||
    Boolean(nothingToPick);
  elements.upNext.hidden = isAway;
  if (isAway) {
    return;
  }
  const isPhone = window.matchMedia("(max-width: 1023px)").matches;
  const entries = getUpNextEntries(isPhone ? 2 : 4);
  const key = JSON.stringify([entries, entries.map(isPickedNext)]);
  const list = elements.upNextList;
  if (list.dataset.key === key) {
    return;
  }
  const focusedAt = Array.from(list.children).indexOf(document.activeElement);
  list.dataset.key = key;
  list.textContent = "";
  entries.forEach(function (entry) {
    const tile = document.createElement("button");
    const name = document.createElement("strong");
    const detail = document.createElement("span");
    tile.type = "button";
    tile.className = "up-next-tile";
    tile.setAttribute("data-ink", Core.getSubjectInk(entry.subject, state.labels).id);
    tile.setAttribute("aria-pressed", isPickedNext(entry) ? "true" : "false");
    tile.style.setProperty("--filled", Math.round(entry.share * 100) + "%");
    name.textContent = entry.name;
    detail.textContent = entry.detail;
    tile.append(name, detail);
    tile.addEventListener("click", function () {
      pickUpNext(entry);
    });
    list.appendChild(tile);
  });
  if (entries.length === 0) {
    const plan = document.createElement("button");
    plan.type = "button";
    plan.className = "btn-link";
    plan.textContent = "Plan today";
    plan.addEventListener("click", function () {
      switchView("map");
      window.DFTSyllabus.openPlanner();
      renderMapView();
    });
    list.appendChild(plan);
  }
  if (focusedAt !== -1 && list.children[focusedAt]) {
    list.children[focusedAt].focus();
  }
}

function renderManualTopicOptions(selectedId) {
  const topics = getSubjectTopics(elements.manualSessionSubject.value);
  elements.manualTopicField.hidden = topics.length === 0;
  fillTopicSelect(elements.manualSessionTopic, topics, selectedId, "No topic");
}

function renderStampTopic(stamp) {
  const session = state.sessions.find(function (item) {
    return item.id === stamp.sessionId;
  });
  const topic = session && session.topicId ? getTopicById(session.topicId) : null;
  elements.stampTile.setAttribute("data-ink", Core.getSubjectInk(stamp.label, state.labels).id);
  elements.stampSubjectName.textContent = topic ? topic.name : stamp.label;
  elements.stampMemoryLine.hidden = !topic;
  if (topic) {
    const memory = getTopicMemoryNow(topic);
    const days = Math.max(1, Math.round(memory.freshDays));
    const lasts = days + (days === 1 ? " day." : " days.");
    const isCovered = memory.coverage >= 1;
    elements.stampEyebrow.textContent = stamp.label + (isCovered ? ", covered" : "");
    elements.stampMemoryLine.textContent = isCovered
      ? "Stays bright for about " + lasts
      : window.DFTSyllabus.describeHours(memory) + " done." +
        (memory.state === "new" ? "" : " Starts fading in about " + lasts);
  }
  if (elements.stampMore.dataset.sessionId !== stamp.sessionId) {
    elements.stampMore.dataset.sessionId = stamp.sessionId;
    elements.stampMore.open = false;
  }
}

function persistTopic(topic) {
  persistPromise(
    storageClient.saveTopic(topic).then(function (ok) {
      if (ok) broadcastSync("topics");
      return ok;
    })
  );
}

function markTopicCovered(topicId) {
  const topic = state.topics.find(function (item) {
    return item.id === topicId;
  });
  if (topic && topic.status === "not_covered") {
    setTopicKnown(topicId, true);
  }
}

function setTopicKnown(topicId, known) {
  const now = Date.now();
  const result = Core.setTopicStatus(state.topics, topicId, known ? "covered" : "not_covered", now);
  if (!result.ok) {
    return;
  }
  const topic = Object.assign({}, result.topic, { lastRevisedAt: known ? now : null });
  state.topics = result.topics.map(function (item) {
    return item.id === topicId ? topic : item;
  });
  persistTopic(topic);
}

function startTopicSession(topicId) {
  const topic = state.topics.find(function (item) {
    return item.id === topicId;
  });
  if (!topic) {
    return;
  }
  if (state.activeSession !== null) {
    showToast("Finish the session that’s running first.", { durationMs: TOAST_INFO_DURATION_MS });
    return;
  }
  startRevisionSession({
    id: null,
    subject: topic.subject,
    topic: topic.name,
    topicId: topic.id,
    mode: getTopicMemoryNow(topic).coverage < 1 ? "learn" : "revise",
  });
}

function startUpscMap() {
  const preset = Core.EXAM_PRESETS.find(function (item) {
    return item.id === "upsc";
  });
  applyExamPreset(Object.assign({ packId: preset.id }, preset));
}

function savePlanItems(items, undoText) {
  const before = state.planner.items;
  savePlanner({ items: items });
  renderMapView();
  if (undoText) {
    showToast(undoText, {
      durationMs: TOAST_UNDO_DURATION_MS,
      onUndo: function () {
        savePlanItems(before);
      },
    });
  }
}

function fillPlanWeek() {
  const items = Core.fillPlanWeek({
    items: state.planner.items,
    topics: state.topics,
    sessions: state.sessions,
    mockTests: state.mockTests,
    labels: state.labels,
    labelTargets: state.labelTargets,
    goalMinutes: state.goalMinutes,
    nowMs: Date.now(),
  });
  const added = items.length - state.planner.items.length;
  if (added === 0) {
    showToast("Your week is already full. Raise your daily goal or weekly hours in Profile to fit more.", {
      durationMs: TOAST_INFO_DURATION_MS,
    });
    return;
  }
  savePlanItems(items, "Planned " + added + " study blocks from your weekly hours");
}

function startPlannedItem(item) {
  if (item.topicId) {
    startTopicSession(item.topicId);
    return;
  }
  startRevisionSession({ id: null, subject: item.subject, topic: "", topicId: null, mode: "learn" });
}

// ==========================================================================
// Reminders. There is no server, so they need the app open somewhere, even in
// the background. The calendar link covers the times it is closed.
// ==========================================================================
function getPlanItemName(item) {
  const topic = item.topicId ? getTopicById(item.topicId) : null;
  return topic ? topic.name : item.subject;
}

function getRevisionNames() {
  return Core.getDueRevisions(state.revisionQueue, new Date())
    .map(function (item) {
      return item.topic;
    })
    .concat(
      Core.getTopicsToRevise(getSyllabusMapNow()).map(function (tile) {
        return tile.topic.name;
      })
    );
}

function checkReminder() {
  if (!state.planner.reminder.on || (state.activeSession && state.activeSession.status === "running")) {
    return; // Never interrupt someone who is studying.
  }
  const now = Date.now();
  const due = Core.getDueReminder({
    planner: state.planner,
    sessions: state.sessions,
    revisionNames: getRevisionNames(),
    getName: getPlanItemName,
    nowMs: now,
  });
  if (!due) {
    return;
  }
  savePlanner({ remindedAt: now });
  if (!document.hidden) {
    showToast(due.text, { durationMs: 12000 });
    return;
  }
  if (!("Notification" in window) || window.Notification.permission !== "granted") {
    return;
  }
  const options = { body: due.text, tag: "paperlamp-reminder", icon: "/icons/icon-192.png" };
  if (navigator.serviceWorker && navigator.serviceWorker.controller) {
    navigator.serviceWorker.ready.then(function (registration) {
      registration.showNotification("Paperlamp", options);
    });
  } else {
    new window.Notification("Paperlamp", options);
  }
}

async function setReminderOn(isOn) {
  savePlanner({
    reminder: Object.assign({}, state.planner.reminder, { on: isOn }),
    remindedAt: Date.now(),
  });
  renderReminder();
  if (isOn && "Notification" in window && window.Notification.permission === "default") {
    await window.Notification.requestPermission();
    renderReminder();
  }
  if (state.currentView === "map") {
    renderMapView();
    if (isOn) {
      showToast("Reminder set for " + formatReminderTime() + " every day. Change it in Profile.", {
        durationMs: TOAST_INFO_DURATION_MS,
      });
    }
  }
}

function formatReminderTime() {
  return new Date("2000-01-01T" + state.planner.reminder.time).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function getCalendarLink() {
  const today = getLocalDateString(new Date()).replace(/-/g, "");
  const time = state.planner.reminder.time.replace(":", "");
  const start = today + "T" + time + "00";
  return (
    "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
    encodeURIComponent("Revise with Paperlamp") +
    "&dates=" + start + "/" + start +
    "&recur=" + encodeURIComponent("RRULE:FREQ=DAILY")
  );
}

function renderReminder() {
  const reminder = state.planner.reminder;
  const canNotify = "Notification" in window && window.Notification.permission === "granted";
  elements.reminderToggle.setAttribute("aria-checked", reminder.on ? "true" : "false");
  if (document.activeElement !== elements.reminderTime) {
    elements.reminderTime.value = reminder.time;
  }
  elements.reminderHint.hidden = !reminder.on;
  elements.reminderHint.textContent = canNotify
    ? "Works while Paperlamp is open, even in the background. For a reminder when it is closed, use your calendar."
    : "Notifications are off for this site, so Paperlamp can only remind you on its own screen. Your calendar can do the rest.";
  elements.reminderCalendar.hidden = !reminder.on;
  elements.reminderCalendar.href = getCalendarLink();
}

function renderMapView() {
  const pack = getExamPack("upsc");
  const isPreview = state.topics.length === 0;
  const topics = isPreview ? Core.applyExamPackTopics([], pack, 0).topics : state.topics;
  const examDate = isPreview ? pack.officialExamDate : state.exam ? state.exam.date : "";
  window.DFTSyllabus.renderMap(elements.mapRoot, {
    topics: topics,
    labels: isPreview ? pack.subjects : state.labels,
    planner: state.planner,
    goalMinutes: state.goalMinutes,
    todaySeconds: getTodaySecondsWithLive(Date.now()).totalSeconds,
    sessions: state.sessions,
    mockTests: state.mockTests,
    isPreview: isPreview,
    exam: { name: isPreview ? pack.shortName : state.exam ? state.exam.name : "", date: examDate },
    litTopicId: state.litTopicId,
    getSubjectInk: function (subjectName) {
      return Core.getSubjectInk(subjectName, isPreview ? pack.subjects : state.labels);
    },
    onBegin: startUpscMap,
    onShare: canShareStudy() ? openShareDialog : null,
    onEditTopics: function () {
      switchView("syllabus");
    },
    onStudy: startTopicSession,
    onLogOffline: function (topic) {
      openSessionDialog(null, topic);
    },
    // Revisions with a date set by hand. Today also shows the ones that are overdue.
    getRevisionsOn: function (date) {
      return date === getLocalDateString(new Date())
        ? Core.getDueRevisions(state.revisionQueue, new Date())
        : state.revisionQueue.filter(function (item) {
            return item.completedAt === null && item.dueDate === date;
          });
    },
    onStartRevision: startRevisionSession,
    onOpenRevisions: function () {
      switchView("insights");
      setInsightsTab("revisions");
    },
    onStartPlanned: startPlannedItem,
    onSavePlan: savePlanItems,
    onFillWeek: fillPlanWeek,
    onSetReminder: function () {
      setReminderOn(true);
    },
    onSetKnown: function (topicId, known) {
      setTopicKnown(topicId, known);
      renderMapView();
    },
  });
  state.litTopicId = null;
}

// Enough hours on a topic count as covered, even if its status was never set by hand.
function getTopicsWithStudy() {
  return state.topics.map(function (topic) {
    const memory = getTopicMemoryNow(Object.assign({}, topic, { status: "not_covered" }));
    const isCoveredByStudy = memory.coverage >= 1;
    return Object.assign({}, topic, {
      status: isCoveredByStudy && topic.status === "not_covered" ? "covered" : topic.status,
      isCoveredByStudy: isCoveredByStudy,
      studiedMinutes: memory.studiedMinutes,
      neededMinutes: memory.neededMinutes,
    });
  });
}

function renderSyllabusView() {
  if (!elements.syllabusRoot || !window.DFTSyllabus || typeof window.DFTSyllabus.render !== "function") {
    return;
  }
  window.DFTSyllabus.render(elements.syllabusRoot, {
    labels: state.labels,
    topics: getTopicsWithStudy(),
    revisionQueue: state.revisionQueue,
    activePack: state.activePackId ? getExamPack(state.activePackId) : null,
    onBack: function () {
      switchView("map");
    },
    getSubjectInk: function (subjectName) {
      return Core.getSubjectInk(subjectName, state.labels);
    },
    onAddSubject: function (name) {
      const feedback = document.createElement("p");
      if (!addCustomLabel(name, feedback)) {
        return feedback.textContent;
      }
      renderSyllabusView();
      return "";
    },
    onRenameSubject: function (oldName, newName) {
      const feedback = document.createElement("p");
      if (!renameLabel(oldName, newName, feedback)) {
        return feedback.textContent;
      }
      renderSyllabusView();
      return "";
    },
    onRemoveSubject: deleteLabel,
    onAddTopic: function (input) {
      const result = Core.createTopicRecord(state.topics, input, Date.now());
      if (!result.ok) {
        return result;
      }
      state.topics = result.topics;
      persistPromise(
        storageClient.saveTopic(result.topic).then(function (ok) {
          if (ok) broadcastSync("topics");
          return ok;
        })
      );
      renderSyllabusView();
      return { ok: true };
    },
    onSetStatus: function (topicId, nextStatus) {
      const result = Core.setTopicStatus(state.topics, topicId, nextStatus, Date.now());
      if (!result.ok) {
        return;
      }
      state.topics = result.topics;
      persistPromise(
        storageClient.saveTopic(result.topic).then(function (ok) {
          if (ok) broadcastSync("topics");
          return ok;
        })
      );
      renderSyllabusView();
    },
    onSetHours: function (topicId, hours) {
      const result = Core.setTopicHours(state.topics, topicId, hours, Date.now());
      state.topics = result.topics;
      persistTopic(result.topic);
      renderSyllabusView();
    },
    onReorder: function (topicId, direction) {
      const result = Core.reorderTopicWithinSubject(state.topics, topicId, direction, Date.now());
      if (!result.ok || !result.changed) {
        return;
      }
      state.topics = result.topics;
      persistPromise(
        storageClient.saveTopics(result.topics).then(function (ok) {
          if (ok) broadcastSync("topics");
          return ok;
        })
      );
      renderSyllabusView();
    },
    onToggleHidden: function (topicId) {
      const result = Core.toggleTopicHidden(state.topics, topicId, Date.now());
      if (!result.ok) {
        return;
      }
      state.topics = result.topics;
      persistPromise(
        storageClient.saveTopic(result.topic).then(function (ok) {
          if (ok) broadcastSync("topics");
          return ok;
        })
      );
      renderSyllabusView();
    },
  });
}

function renderAll() {
  ensureValidSelectedLabel();
  renderExamSettings();
  renderLabels();
  renderTimerModeControls();
  renderModeSelector();
  renderTimerControls();
  renderTimerLive(Date.now());
  renderTodayAndStreak();
  if (state.currentView === "map") {
    renderMapView();
  }
  if (state.currentView === "syllabus") {
    renderSyllabusView();
  }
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
  elements.openAddLabelButton.hidden = true;
  elements.openAddLabelButton.setAttribute("aria-expanded", "true");
  setFeedback(elements.inlineLabelFeedback, "", "");
  elements.inlineLabelInput.focus();
}

function closeInlineAddLabel() {
  elements.inlineAddLabelForm.hidden = true;
  elements.openAddLabelButton.hidden = false;
  elements.openAddLabelButton.setAttribute("aria-expanded", "false");
  elements.inlineLabelInput.value = "";
  setFeedback(elements.inlineLabelFeedback, "", "");
}

function focusLabelSelector() {
  if (state.currentView !== "focus") {
    switchView("focus");
  }
  if (state.activeSession !== null || state.breakSession !== null || state.blockComplete !== null) {
    return;
  }
  toggleSubjectPopover(true);
  const selectedOpt = elements.subjectPopoverList.querySelector(".subject-option.is-selected");
  if (selectedOpt) {
    selectedOpt.focus();
  } else {
    elements.subjectSelectorButton.focus();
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
  // Full screen and clock size
  elements.zenToggleButton.addEventListener("click", toggleZenMode);
  document.addEventListener("pointermove", wakeZen);
  document.addEventListener("pointerdown", wakeZen);
  document.addEventListener("fullscreenchange", function () {
    if (!document.fullscreenElement && state.isZenMode) {
      setZenMode(false);
    }
  });
  elements.clockSizeSlider.addEventListener("input", function () {
    state.clockScale = Core.normalizeClockScale(this.value);
    renderClockScale();
  });
  elements.clockSizeSlider.addEventListener("change", function () {
    persistPromise(storageClient.saveSetting("clockScale", state.clockScale));
  });
  elements.zenExitPill.addEventListener("click", function () {
    setZenMode(false);
  });
  elements.clockSizeButton.addEventListener("click", function (event) {
    event.stopPropagation();
    toggleClockSizePopover();
  });
  document.addEventListener("click", function (event) {
    if (
      !elements.clockSizePopover.hidden &&
      !elements.clockSizePopover.contains(event.target) &&
      !elements.clockSizeButton.contains(event.target)
    ) {
      toggleClockSizePopover(false);
    }
    if (
      !elements.subjectPopover.hidden &&
      !event.composedPath().includes(elements.subjectPopover) &&
      !elements.subjectSelectorButton.contains(event.target)
    ) {
      toggleSubjectPopover(false);
    }
  });

  // Compact Subject Selector dropdown toggle
  elements.subjectSelectorButton.addEventListener("click", function (event) {
    event.stopPropagation();
    toggleSubjectPopover();
  });

  // Navigation
  for (let i = 0; i < elements.navButtons.length; i += 1) {
    elements.navButtons[i].addEventListener("click", function () {
      switchView(this.getAttribute("data-nav"));
    });
  }

  // Desktop Today rail links
  elements.panelGoalRatioButton.addEventListener("click", function () {
    switchView("settings");
    window.requestAnimationFrame(function () {
      elements.goalHoursInput.focus();
      elements.goalHoursInput.select();
    });
  });

  // Insights sub-tabs
  for (let i = 0; i < elements.insightsTabButtons.length; i += 1) {
    elements.insightsTabButtons[i].addEventListener("click", function () {
      setInsightsTab(this.getAttribute("data-insights-tab"));
    });
  }


  // Study Log subject dropdown filter
  if (elements.logSubjectFilter) {
    elements.logSubjectFilter.addEventListener("change", function () {
      state.logFilterSubject = elements.logSubjectFilter.value || "all";
      state.logVisibleLimit = LOG_INITIAL_LIMIT;
      renderStudyLog();
    });
  }

  // Memory-only storage banner actions
  if (elements.memoryExportButton) {
    elements.memoryExportButton.addEventListener("click", exportBackupJson);
  }
  if (elements.memoryBannerDismiss) {
    elements.memoryBannerDismiss.addEventListener("click", function () {
      state.memoryBannerDismissed = true;
      renderStorageWarning();
    });
  }

  // Study Log date filter & pagination
  const clearLogDateFilter = function () {
    state.logFilterDate = "";
    state.logVisibleLimit = LOG_INITIAL_LIMIT;
    elements.logDateFilter.value = "";
    renderStudyLog();
  };
  elements.logDateFilter.addEventListener("change", function () {
    const raw = elements.logDateFilter.value.trim();
    state.logFilterDate = Core.isValidDateString(raw) ? raw : "";
    state.logVisibleLimit = LOG_INITIAL_LIMIT;
    renderStudyLog();
  });
  elements.logDateClear.addEventListener("click", clearLogDateFilter);
  elements.studyLogClearDateEmpty.addEventListener("click", clearLogDateFilter);
  elements.studyLogShowMore.addEventListener("click", function () {
    state.logVisibleLimit += LOG_PAGE_STEP;
    renderStudyLog();
  });

  // Manual (offline) session entry triggers
  elements.logSessionButton.addEventListener("click", function () {
    openSessionDialog(null);
  });
  elements.insightsEmptyLogBtn.addEventListener("click", function () {
    openSessionDialog(null);
  });
  elements.insightsEmptyStartBtn.addEventListener("click", function () {
    switchView("focus");
  });


  // Timer mode segmented toggle (Stopwatch | Study Block)
  for (let i = 0; i < elements.timerModeButtons.length; i += 1) {
    elements.timerModeButtons[i].addEventListener("click", function () {
      setTimerMode(this.getAttribute("data-timer-mode"));
    });
  }

  // Tapping the time goes to the number that sets it.
  elements.timerDisplay.addEventListener("click", function () {
    (getSelectedStep() ? elements.blockMinutes : elements.pomodoroStudy).focus();
  });

  // Primary, Finish, and Discard timer controls
  elements.primaryTimerButton.addEventListener("click", toggleStartPauseResume);
  elements.finishTimerButton.addEventListener("click", function () {
    finishSession({ completedBlock: false });
  });
  for (let i = 0; i < elements.stampBreakButtons.length; i += 1) {
    elements.stampBreakButtons[i].addEventListener("click", function () {
      flushStampNoteSave();
      startBreak(this.getAttribute("data-break-minutes"));
    });
  }
  for (let i = 0; i < elements.stampModeButtons.length; i += 1) {
    elements.stampModeButtons[i].addEventListener("click", function () {
      applyBlockCompleteSessionPatch({
        mode: this.getAttribute("data-stamp-mode"),
      });
    });
  }
  for (let i = 0; i < elements.stampConfidenceButtons.length; i += 1) {
    elements.stampConfidenceButtons[i].addEventListener("click", function () {
      if (!state.blockComplete) {
        return;
      }
      const clicked = Core.normalizeConfidenceLevel(this.getAttribute("data-confidence"));
      const current = Core.normalizeConfidenceLevel(state.blockComplete.confidence);
      applyBlockCompleteSessionPatch({
        confidence: clicked === current ? null : clicked,
      });
    });
  }
  if (elements.stampNoteInput) {
    elements.stampNoteInput.addEventListener("input", function () {
      if (!state.blockComplete) {
        return;
      }
      if (state.stampNoteSaveTimeoutId !== null) {
        window.clearTimeout(state.stampNoteSaveTimeoutId);
      }
      state.stampNoteSaveTimeoutId = window.setTimeout(flushStampNoteSave, NOTE_SAVE_DEBOUNCE_MS);
    });
    elements.stampNoteInput.addEventListener("blur", flushStampNoteSave);
  }
  for (let i = 0; i < elements.stampReviseChips.length; i += 1) {
    elements.stampReviseChips[i].addEventListener("click", function () {
      flushStampNoteSave();
      toggleStampRevision(this.getAttribute("data-revise-days"));
    });
  }
  elements.manualSessionSubject.addEventListener("change", function () {
    renderManualTopicOptions(null);
  });
  elements.keepGoingButton.addEventListener("click", function () {
    flushStampNoteSave();
    keepGoingFromBlockComplete();
  });
  elements.blockCompleteUndoButton.addEventListener("click", undoBlockComplete);
  elements.blockCompleteDoneButton.addEventListener("click", function () {
    const stamp = state.blockComplete;
    const topicId = stamp && stamp.previousActiveSession ? stamp.previousActiveSession.topicId : null;
    dismissBlockComplete();
    if (topicId) {
      markTopicCovered(topicId);
      state.litTopicId = topicId;
      switchView("map");
    }
  });
  elements.skipBreakButton.addEventListener("click", function () {
    finishBreak(false);
  });
  if (elements.endSequenceButton) {
    elements.endSequenceButton.addEventListener("click", endSequence);
  }

  // Sequence builder presets & add step buttons
  for (let i = 0; i < elements.sequencePresetButtons.length; i += 1) {
    elements.sequencePresetButtons[i].addEventListener("click", function () {
      const presetId = this.getAttribute("data-seq-preset");
      const defaultLabel = state.selectedLabel || state.labels[0];
      state.selectedStepId = null;
      setPomodoroSteps(
        Core.buildSequencePreset(presetId, defaultLabel).map(function (step) {
          return step.type === "study"
            ? Object.assign({}, step, { topicId: state.pendingTopicId })
            : step;
        })
      );
    });
  }
  if (elements.sequenceAutoPlanBtn) {
    elements.sequenceAutoPlanBtn.addEventListener("click", applyAutoSequence);
  }
  bindPomodoroEvents();
  bindShareEvents();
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
  elements.reminderToggle.addEventListener("click", function () {
    setReminderOn(!state.planner.reminder.on);
  });
  elements.reminderTime.addEventListener("change", function () {
    savePlanner({
      reminder: { on: state.planner.reminder.on, time: elements.reminderTime.value },
      remindedAt: Date.now(),
    });
    elements.reminderCalendar.href = getCalendarLink();
  });
  window.setInterval(checkReminder, 30000);
  document.addEventListener("visibilitychange", checkReminder);
  elements.soundEnabledToggle.addEventListener("click", function () {
    state.soundEnabled = !state.soundEnabled;
    saveSoundEnabled(state.soundEnabled);
    renderSoundEnabledToggle();
    if (state.soundEnabled) {
      playBlockCompleteChime();
    }
  });

  // Settings: Target Exam
  elements.examDateInput.addEventListener("change", updateExamDate);
  elements.upscSetupButton.addEventListener("click", startUpscMap);
  elements.editSubjectsButton.addEventListener("click", function () {
    state.isEditingSubjects = !state.isEditingSubjects;
    renderLabels();
  });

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

  // Deferred post-session install banner controls
  if (elements.installBannerButton) {
    elements.installBannerButton.addEventListener("click", function () {
      if (state.deferredInstallPrompt) {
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
        return;
      }
      state.installBannerGuideOpen = !state.installBannerGuideOpen;
      renderInstallSection();
    });
  }

  if (elements.installBannerDismiss) {
    elements.installBannerDismiss.addEventListener("click", function () {
      state.installBannerDismissed = true;
      state.installBannerGuideOpen = false;
      saveInstallBannerDismissed(true);
      renderInstallSection();
    });
  }

  // Backup export/import
  elements.exportButton.addEventListener("click", exportBackupJson);
  elements.exportCsvButton.addEventListener("click", exportSessionsCsv);
  elements.importButton.addEventListener("click", function () {
    elements.importFileInput.click();
  });
  elements.importFileInput.addEventListener("change", handleImportFileChange);

  // Mock Tests dialog & triggers
  elements.logMockButton.addEventListener("click", function () {
    openMockDialog(null);
  });
  elements.mockDialogCloseButton.addEventListener("click", closeMockDialog);
  elements.mockCancelButton.addEventListener("click", closeMockDialog);
  elements.mockDialogBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.mockDialogBackdrop) {
      closeMockDialog();
    }
  });
  elements.mockWeakSelect.addEventListener("change", function () {
    if (elements.mockWeakSelect.value) {
      state.mockWeakIds.push(elements.mockWeakSelect.value);
      renderMockWeakTopics();
      elements.mockWeakSelect.focus();
    }
  });
  elements.mockTestForm.addEventListener("submit", submitMockForm);

  // Revision Queue dialog & triggers
  elements.addRevisionButton.addEventListener("click", function () {
    openRevisionDialog();
  });
  elements.revisionDialogCloseButton.addEventListener("click", closeRevisionDialog);
  elements.revisionCancelButton.addEventListener("click", closeRevisionDialog);
  elements.revisionDialogBackdrop.addEventListener("click", function (event) {
    if (event.target === elements.revisionDialogBackdrop) {
      closeRevisionDialog();
    }
  });
  elements.revisionForm.addEventListener("submit", submitRevisionForm);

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
      const choice = Core.normalizeSessionMode(this.getAttribute("data-manual-mode")) || Core.DEFAULT_STUDY_MODE;
      state.manualSessionMode = choice;
      renderManualSessionMode();
    });
  }
  for (let i = 0; i < elements.manualConfidenceButtons.length; i += 1) {
    elements.manualConfidenceButtons[i].addEventListener("click", function () {
      const clicked = Core.normalizeConfidenceLevel(this.getAttribute("data-manual-confidence"));
      const current = Core.normalizeConfidenceLevel(state.manualSessionConfidence);
      state.manualSessionConfidence = clicked === current ? null : clicked;
      renderManualSessionConfidence();
    });
  }

  // Unambiguous date trigger buttons fallback for keyboard activation
  const openNativePicker = function (inputEl) {
    if (!inputEl) return;
    if (typeof inputEl.showPicker === "function") {
      try {
        inputEl.showPicker();
        return;
      } catch (err) {
        // Fallback to focus
      }
    }
    inputEl.focus();
    inputEl.click();
  };
  if (elements.examDateTrigger) {
    elements.examDateTrigger.addEventListener("click", function () {
      openNativePicker(elements.examDateInput);
    });
  }
  if (elements.logDateTrigger) {
    elements.logDateTrigger.addEventListener("click", function () {
      openNativePicker(elements.logDateFilter);
    });
  }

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

  // Keyboard shortcuts & modal focus trap
  document.addEventListener("keydown", function (event) {
    resetImmersiveTimer();

    if (event.key === "Tab" && trapFocusInDialog(event)) {
      return;
    }

    if (event.key === "Escape") {
      if (!elements.confirmBackdrop.hidden) {
        event.preventDefault();
        closeConfirmDialog();
        return;
      }
      if (!elements.mockDialogBackdrop.hidden) {
        event.preventDefault();
        closeMockDialog();
        return;
      }
      if (!elements.revisionDialogBackdrop.hidden) {
        event.preventDefault();
        closeRevisionDialog();
        return;
      }
      if (!elements.shareBackdrop.hidden) {
        event.preventDefault();
        closeShareDialog();
        return;
      }
      if (!elements.sessionDialogBackdrop.hidden) {
        event.preventDefault();
        closeSessionDialog();
        return;
      }
      if (!elements.shortcutsBackdrop.hidden) {
        event.preventDefault();
        closeShortcutsDialog();
        return;
      }
      if (!elements.clockSizePopover.hidden) {
        event.preventDefault();
        toggleClockSizePopover(false);
        return;
      }
      if (!elements.subjectPopover.hidden) {
        event.preventDefault();
        if (!elements.inlineAddLabelForm.hidden) {
          closeInlineAddLabel();
        } else {
          toggleSubjectPopover(false);
          elements.subjectSelectorButton.focus();
        }
        return;
      }
      if (state.isZenMode) {
        event.preventDefault();
        setZenMode(false);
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
      event.preventDefault();
      toggleZenMode();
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

  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      reloadStateFromStorage(true);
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
      if (state.insightsTab === "overview" && state.sessions.length > 0) {
        const nextBucket =
          window.innerWidth <= 640
            ? "mobile"
            : window.innerWidth >= 1024
              ? "desktop-lg"
              : "desktop";
        if (nextBucket !== state.lastHeatmapBucket) {
          renderHeatmap();
        }
        renderWeeklyChart();
      } else if (state.insightsTab === "revisions" && state.mockTests.length >= 2) {
        renderMockTrendChart(Core.getMockTestStats(state.mockTests));
      }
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
  audioPrefs: { mode: "off", volume: 0.45, autoPause: true },
  isZenMode: false,
  mockTests: [],
  revisionQueue: [],
  planner: Core.normalizePlanner(null),
  topics: [],
  weeklyReviews: [],
  activePackId: null,
  activePackVersion: null,
  setupMode: null,
  setupCompletedAt: null,
  skippedToday: null,
  selectedMockId: "",
  pendingRevisionId: null,
  pendingTopicId: null,
  litTopicId: null,
        exam: null,
        labelTargets: {},
        timerMode: "stopwatch",
        countdownMinutes: DEFAULT_COUNTDOWN_MINUTES,
  sequenceSteps: Core.buildSequencePreset("50-10-2", "General"),
        breakSession: null,
        installBannerDismissed: false,
  memoryBannerDismissed: false,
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
  state.clockScale = Core.normalizeClockScale(hydrated.data.clockScale);
  state.planner = Core.normalizePlanner(hydrated.data.planner);
  renderClockScale();
  state.soundEnabled = Core.normalizeSoundEnabled(hydrated.data.soundEnabled);
  state.audioPrefs = Core.normalizeAudioPrefs(hydrated.data.audioPrefs);
  state.mockTests = Array.isArray(hydrated.data.mockTests) ? hydrated.data.mockTests : [];
  state.revisionQueue = Array.isArray(hydrated.data.revisionQueue) ? hydrated.data.revisionQueue : [];
  state.topics = Array.isArray(hydrated.data.topics) ? hydrated.data.topics : [];
  state.weeklyReviews = Array.isArray(hydrated.data.weeklyReviews)
    ? hydrated.data.weeklyReviews
    : [];
  state.activePackId = Core.normalizeActivePackId(hydrated.data.activePackId);
  state.activePackVersion = Core.normalizeActivePackVersion(hydrated.data.activePackVersion);
  state.setupMode = Core.normalizeSetupMode(hydrated.data.setupMode);
  state.setupCompletedAt = Core.normalizeSetupCompletedAt(hydrated.data.setupCompletedAt);
  state.skippedToday = Core.normalizeSkippedToday(hydrated.data.skippedToday);
  state.labels = hydrated.data.labels;
  state.goalMinutes = hydrated.data.goalMinutes;
  state.timerMode = Core.normalizeTimerMode(hydrated.data.timerMode);
  state.countdownMinutes = Core.normalizeCountdownMinutes(hydrated.data.countdownMinutes);
  state.sequenceSteps = Core.normalizeSequenceSteps(
    hydrated.data.sequenceSteps,
    state.labels,
    state.labels[0]
  );
  state.lastStudyMode =
    Core.normalizeSessionMode(hydrated.data.lastStudyMode) || Core.DEFAULT_STUDY_MODE;
  state.lastBackupAt = hydrated.data.lastBackupAt || null;
  state.exam = Core.normalizeExam(hydrated.data.exam);
  state.labelTargets = Core.normalizeLabelTargets(hydrated.data.labelTargets, state.labels);
  state.sessions = hydrated.data.sessions;
  invalidateTodayLoggedCache();
  state.lastKnownDateKey = getLocalDateString(new Date());
  state.activeSession = hydrated.data.activeSession;
  state.installBannerDismissed = Core.normalizeInstallBannerDismissed(
    hydrated.data.installBannerDismissed
  );

  const restoredBreak = Core.normalizeBreakSession(hydrated.data.breakSession);
  if (restoredBreak !== null && state.activeSession === null) {
    const breakState = Core.getBreakCountdownState(restoredBreak, Date.now());
    // A break inside a Pomodoro is left to finish by itself, so the next round follows it.
    if (breakState.isComplete && !Core.matchSequenceRun(hydrated.data.sequenceRun, null, restoredBreak)) {
      state.breakSession = null;
      saveBreakSession(null);
    } else {
      state.breakSession = restoredBreak;
    }
  } else {
    state.breakSession = null;
    if (restoredBreak !== null) {
      saveBreakSession(null);
    }
  }

  state.sequenceRun = Core.matchSequenceRun(
    hydrated.data.sequenceRun,
    state.activeSession,
    state.breakSession
  );
  if (hydrated.data.sequenceRun && state.sequenceRun === null) {
    saveTimerSetting("sequenceRun", null);
  }

  if (state.activeSession !== null) {
    state.selectedLabel = state.activeSession.label;
    state.selectedMode =
      Core.normalizeSessionMode(state.activeSession.mode) || state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.sessionNoteDraft = state.activeSession.note || "";
    elements.sessionNoteInput.value = state.sessionNoteDraft;
  } else {
    state.selectedLabel = state.labels[0];
    state.selectedMode = state.lastStudyMode || Core.DEFAULT_STUDY_MODE;
    state.sessionNoteDraft = "";
    elements.sessionNoteInput.value = "";
  }

  elements.examDateInput.value = state.exam ? state.exam.date : "";
  syncGoalPickerInputs();

  const todayStats = getTodaySecondsWithLive(Date.now());
  state.wasGoalReached = todayStats.totalSeconds >= state.goalMinutes * 60;

  setupEventListeners();
  initCrossTabSync();
  renderStorageWarning();

  // Force clean paint of hydrated Focus values (never stick on pre-hydration defaults).
  state.lastRenderedClockText = "";
  state.lastRenderedMetaText = "";
  state.lastRenderedStatusText = "";
  state.lastRenderedStatusInk = "";
  renderAll();
  // The map is home, unless a session is running or the link asks for a view.
  const requestedView = new URLSearchParams(window.location.search).get("view");
  const isTiming = state.activeSession !== null || state.breakSession !== null;
  switchView(elements.views[requestedView] ? requestedView : isTiming ? "focus" : "map");
  document.body.setAttribute("data-hydrated", "ready");

  registerServiceWorker();
  scheduleMidnightRefresh();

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
  document.body.setAttribute("data-hydrated", "ready");
});
