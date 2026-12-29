// ==========================================================================
// Daily Focus Tracker — Pure Core Data, Migration, Timer & Backup Logic
// Zero DOM / browser globals required; runs in both browsers (classic script)
// and Node/Vitest (CommonJS require).
// ==========================================================================
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DFTCore = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // ========================================================================
  // 1. Constants
  // ========================================================================
  const STORAGE_KEYS = {
    LABELS: "dft_labels",
    ACTIVE_SESSION: "dft_active_session",
    SESSIONS: "dft_sessions",
    GOAL_MINUTES: "dft_goal_minutes",
    THEME: "dft_theme",
    KEEP_AWAKE: "dft_keep_awake",
    SOUND_ENABLED: "dft_sound_enabled",
    APP_INSTALLED: "dft_app_installed",
    MOCK_TESTS: "dft_mock_tests",
    REVISION_QUEUE: "dft_revision_queue",
    AUDIO_PREFS: "dft_audio_prefs",
    CLOCK_SCALE: "dft_clock_scale",
    PLANNER: "dft_planner",
    SEQUENCE_STEPS: "dft_sequence_steps",
    LAST_STUDY_MODE: "dft_last_study_mode",
    LAST_BACKUP_AT: "dft_last_backup_at",
    EXAM: "dft_exam",
    LABEL_TARGETS: "dft_label_targets",
    TIMER_MODE: "dft_timer_mode",
    COUNTDOWN_MINUTES: "dft_countdown_minutes",
    ONBOARDING_COMPLETED: "dft_onboarding_completed",
    INSTALL_BANNER_DISMISSED: "dft_install_banner_dismissed",
    BREAK_SESSION: "dft_break_session",
    SEQUENCE_RUN: "dft_sequence_run",
    TOPICS: "dft_topics",
    WEEKLY_REVIEWS: "dft_weekly_reviews",
    ACTIVE_PACK_ID: "dft_active_pack_id",
    ACTIVE_PACK_VERSION: "dft_active_pack_version",
    SETUP_MODE: "dft_setup_mode",
    SETUP_COMPLETED_AT: "dft_setup_completed_at",
    SKIPPED_TODAY: "dft_skipped_today",
  };

  const DEFAULT_LABELS = ["General"];
  const DEFAULT_GOAL_MINUTES = 60;
  const MIN_SESSION_DURATION_SECONDS = 10;
  const STREAK_MIN_MINUTES = 15;

  // Schema & backup versions
  const SCHEMA_VERSION = 2;
  const BACKUP_VERSION = 5;

  const VALID_TOPIC_STATUSES = ["not_covered", "covered", "proficient"];
  const DEFAULT_TOPIC_STATUS = "not_covered";
  const TOPIC_STATUS_LABELS = {
    not_covered: "Not Covered",
    covered: "Covered",
    proficient: "Proficient",
  };
  const VALID_CONFIDENCE_LEVELS = ["low", "moderate", "high"];
  const CONFIDENCE_LABELS = {
    low: "Unclear",
    moderate: "Partial",
    high: "Clear",
  };
  const VALID_PLANNED_ITEM_STATUSES = ["planned", "done", "moved"];
  const DEFAULT_PLANNED_ITEM_STATUS = "planned";
  const VALID_SETUP_MODES = ["pack", "custom", "own_plan"];

  const VALID_AMBIENT_MODES = ["off", "brown", "rain", "library"];
  const DEFAULT_AUDIO_PREFS = {
    mode: "off",
    volume: 0.45,
    autoPause: true,
  };

  const VALID_SESSION_MODES = ["learn", "revise", "practice"];
  const DEFAULT_STUDY_MODE = "learn";
  const SESSION_MODE_LABELS = {
    learn: "Learn",
    revise: "Revise",
    practice: "Practice",
    untagged: "Untagged",
  };
  const VALID_TIMER_MODES = ["stopwatch", "countdown", "sequence"];
  const COUNTDOWN_PRESETS_MINUTES = [25, 50, 90, 180];
  const DEFAULT_COUNTDOWN_MINUTES = 50;
  const MAX_SEQUENCE_STEPS = 24;
  const LIMITS = {
    MAX_SUBJECT_LENGTH: 40,
    MAX_SUBJECTS: 20,
    MAX_EXAM_NAME_LENGTH: 50,
    MIN_EXAM_YEAR: 2020,
    MAX_EXAM_YEAR: 2040,
    MAX_SESSION_NOTE_LENGTH: 140,
    MAX_REVISION_TOPIC_LENGTH: 140,
    MAX_MOCK_TITLE_LENGTH: 80,
    MAX_MOCK_NOTE_LENGTH: 240,
    MIN_GOAL_MINUTES: 15,
    MAX_GOAL_MINUTES: 960,
    MIN_TARGET_HOURS: 1,
    MAX_TARGET_HOURS: 100,
    MIN_OFFLINE_MINUTES: 1,
    MAX_OFFLINE_MINUTES: 960,
    MIN_BLOCK_MINUTES: 1,
    MAX_BLOCK_MINUTES: 240,
    MAX_SEQUENCE_STEPS: 24,
    MAX_IMPORT_BYTES: 5 * 1024 * 1024,
    MAX_TOPIC_NAME_LENGTH: 120,
    MAX_REFLECTION_NOTE_LENGTH: 500,
    MAX_TOPICS: 500,
    MAX_WEEKLY_REVIEWS: 260,
    MIN_PLANNED_MINUTES: 5,
    MAX_PLANNED_MINUTES: 2400,
  };
  const SEQUENCE_PRESETS = [
    { id: "50-0-1", label: "50 × 1", studyMinutes: 50, breakMinutes: 0, rounds: 1 },
    { id: "25-5-4", label: "25/5 × 4", studyMinutes: 25, breakMinutes: 5, rounds: 4 },
    { id: "50-10-2", label: "50/10 × 2", studyMinutes: 50, breakMinutes: 10, rounds: 2 },
    { id: "90-15-2", label: "90/15 × 2", studyMinutes: 90, breakMinutes: 15, rounds: 2 },
  ];
  const HEATMAP_DEFAULT_WEEKS = 30;
  const HEATMAP_WEEKS = 38;
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  // 8 muted archival Subject Inks tuned for Night Desk (dark) and Archival Paper (light).
  const SUBJECT_INKS = [
    { id: "terracotta", name: "Terracotta", dark: "#D47254", light: "#B55033" },
    { id: "cobalt", name: "Cobalt", dark: "#6B8FC4", light: "#3C6196" },
    { id: "sage", name: "Sage", dark: "#6EA685", light: "#3D7556" },
    { id: "ochre", name: "Ochre", dark: "#CFA04B", light: "#9E7120" },
    { id: "plum", name: "Plum", dark: "#A97BA8", light: "#7A4F7A" },
    { id: "teal", name: "Slate Teal", dark: "#5E9EA3", light: "#316E73" },
    { id: "brick", name: "Brick", dark: "#C76767", light: "#993E3E" },
    { id: "olive", name: "Olive", dark: "#97A362", light: "#687336" },
  ];

  // Stable name-to-ink lookup for preset subjects so each subject keeps the exact
  // same color regardless of list order or added/removed subjects (e.g., "General").
  const PRESET_SUBJECT_INK_IDS = Object.freeze({
    // GATE CS (8 distinct inks)
    "algorithms & ds": "brick",
    "operating systems": "sage",
    dbms: "ochre",
    "computer networks": "olive",
    "toc & compilers": "cobalt",
    "coa & digital": "terracotta",
    math: "teal",
    aptitude: "plum",
    // UPSC Prelims (8 distinct inks)
    polity: "terracotta",
    economy: "olive",
    history: "sage",
    geography: "cobalt",
    "current affairs": "plum",
    csat: "brick",
    environment: "teal",
    "science & tech": "ochre",
    // JEE / NEET
    physics: "sage",
    chemistry: "teal",
    mathematics: "cobalt",
    biology: "plum",
    // CAT (3 distinct inks)
    varc: "olive",
    dilr: "plum",
    quant: "cobalt",
    // USMLE Step 1 (5 distinct inks)
    pathology: "brick",
    pharmacology: "olive",
    physiology: "plum",
    microbiology: "sage",
    biochemistry: "cobalt",
  });

  const SHORT_MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const EXAM_PRESETS = [
    {
      id: "upsc",
      shortName: "UPSC",
      name: "UPSC Prelims",
      goalMinutes: 240,
      subjects: [
        "Polity",
        "Economy",
        "History",
        "Geography",
        "Environment",
        "Science & Tech",
        "Current Affairs",
        "CSAT",
      ],
      labelTargets: {
        Polity: 270,
        Economy: 270,
        History: 270,
        Geography: 180,
        Environment: 210,
        "Science & Tech": 150,
        "Current Affairs": 180,
        CSAT: 150,
      },
    },
    {
      id: "jee",
      shortName: "JEE",
      name: "JEE Advanced",
      goalMinutes: 420,
      subjects: ["Physics", "Chemistry", "Mathematics"],
      labelTargets: {
        Physics: 1020,
        Chemistry: 900,
        Mathematics: 1020,
      },
    },
    {
      id: "neet",
      shortName: "NEET",
      name: "NEET UG",
      goalMinutes: 420,
      subjects: ["Biology", "Physics", "Chemistry"],
      labelTargets: {
        Biology: 1380,
        Physics: 780,
        Chemistry: 780,
      },
    },
    {
      id: "cat",
      shortName: "CAT",
      name: "CAT",
      goalMinutes: 240,
      subjects: ["VARC", "DILR", "Quant"],
      labelTargets: {
        VARC: 540,
        DILR: 540,
        Quant: 600,
      },
    },
    {
      id: "usmle",
      shortName: "USMLE",
      name: "USMLE Step 1",
      goalMinutes: 480,
      subjects: ["Pathology", "Pharmacology", "Physiology", "Microbiology", "Biochemistry"],
      labelTargets: {
        Pathology: 960,
        Pharmacology: 720,
        Physiology: 660,
        Microbiology: 540,
        Biochemistry: 480,
      },
    },
    {
      id: "gate",
      shortName: "GATE",
      name: "GATE CS",
      goalMinutes: 360,
      subjects: [
        "Algorithms & DS",
        "Operating Systems",
        "DBMS",
        "Computer Networks",
        "TOC & Compilers",
        "COA & Digital",
        "Math",
        "Aptitude",
      ],
      labelTargets: {
        "Algorithms & DS": 420,
        "Operating Systems": 300,
        DBMS: 300,
        "Computer Networks": 300,
        "TOC & Compilers": 300,
        "COA & Digital": 300,
        Math: 360,
        Aptitude: 240,
      },
    },
  ];

  // ========================================================================
  // 2. Date & UUID Helpers
  // ========================================================================
  function padTwoDigits(value) {
    return String(value).padStart(2, "0");
  }

  // Always format calendar dates in the user's local timezone (YYYY-MM-DD), never UTC.
  function getLocalDateString(date) {
    const targetDate = date || new Date();
    const year = targetDate.getFullYear();
    const month = padTwoDigits(targetDate.getMonth() + 1);
    const day = padTwoDigits(targetDate.getDate());
    return year + "-" + month + "-" + day;
  }

  function isValidDateString(dateString) {
    if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return false;
    }

    const parts = dateString.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    // Local noon check rejects impossible dates like "2026-02-30".
    const testDate = new Date(year, month - 1, day, 12, 0, 0, 0);
    return (
      testDate.getFullYear() === year &&
      testDate.getMonth() === month - 1 &&
      testDate.getDate() === day
    );
  }

  function getLocalNoonTimestamp(dateString) {
    const parts = dateString.split("-");
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    return new Date(year, month - 1, day, 12, 0, 0, 0).getTime();
  }

  // DST-safe duration until the start of the next local calendar day (00:00:00.000).
  function getMsUntilNextLocalMidnight(referenceDate) {
    const now = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      0
    );
    return Math.max(0, nextMidnight.getTime() - now.getTime());
  }

  function formatUuidFromBytes(bytes) {
    // RFC 4122 version 4 and variant bits.
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = [];
    for (let i = 0; i < bytes.length; i += 1) {
      hex.push(bytes[i].toString(16).padStart(2, "0"));
    }

    return (
      hex[0] + hex[1] + hex[2] + hex[3] + "-" +
      hex[4] + hex[5] + "-" +
      hex[6] + hex[7] + "-" +
      hex[8] + hex[9] + "-" +
      hex[10] + hex[11] + hex[12] + hex[13] + hex[14] + hex[15]
    );
  }

  function createUuid(cryptoObj) {
    const cryptoSource =
      cryptoObj !== undefined
        ? cryptoObj
        : typeof globalThis !== "undefined"
          ? globalThis.crypto
          : null;

    if (cryptoSource && typeof cryptoSource.randomUUID === "function") {
      try {
        const value = cryptoSource.randomUUID();
        if (typeof value === "string" && value.length > 0) {
          return value;
        }
      } catch (error) {
        // Fall through to getRandomValues / Math.random fallback.
      }
    }

    if (cryptoSource && typeof cryptoSource.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      cryptoSource.getRandomValues(bytes);
      return formatUuidFromBytes(bytes);
    }

    const fallbackBytes = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) {
      fallbackBytes[i] = Math.floor(Math.random() * 256);
    }
    return formatUuidFromBytes(fallbackBytes);
  }

  // ========================================================================
  // 3. Normalization & Validation Helpers
  // ========================================================================
  function hasLabelCaseInsensitive(labels, candidateLabel) {
    const normalized = candidateLabel.toLowerCase();
    for (let i = 0; i < labels.length; i += 1) {
      if (labels[i].toLowerCase() === normalized) {
        return true;
      }
    }
    return false;
  }

  function normalizeSessionMode(rawMode) {
    if (typeof rawMode !== "string") {
      return null;
    }
    const trimmed = rawMode.trim().toLowerCase();
    if (VALID_SESSION_MODES.indexOf(trimmed) !== -1) {
      return trimmed;
    }
    return null;
  }

  function formatSessionModeLabel(mode) {
    const normalized = normalizeSessionMode(mode);
    if (!normalized) {
      return "";
    }
    return SESSION_MODE_LABELS[normalized] || "";
  }

  function normalizeSessionNote(rawNote) {
    if (typeof rawNote === "string") {
      return rawNote.slice(0, LIMITS.MAX_SESSION_NOTE_LENGTH);
    }
    return "";
  }

  function isOfflineSession(session) {
    if (!session || typeof session !== "object") {
      return false;
    }
    return (
      session.source === "offline" ||
      session.source === "manual" ||
      session.manual === true
    );
  }

  function validateLabelRename(labels, oldLabel, rawNewName) {
    const list = Array.isArray(labels) ? labels : [];
    const trimmed = typeof rawNewName === "string" ? rawNewName.trim() : "";
    if (trimmed.length === 0) {
      return { valid: false, unchanged: false, error: "Enter a subject name." };
    }
    if (trimmed.length > 40) {
      return { valid: false, unchanged: false, error: "Subject name must be 40 characters or fewer." };
    }
    if (trimmed === oldLabel) {
      return { valid: true, unchanged: true, name: trimmed };
    }
    const lowerNew = trimmed.toLowerCase();
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] === oldLabel) {
        continue;
      }
      if (typeof list[i] === "string" && list[i].toLowerCase() === lowerNew) {
        return { valid: false, unchanged: false, error: "That subject already exists." };
      }
    }
    return { valid: true, unchanged: false, name: trimmed };
  }

  function normalizeTimerMode(rawTimerMode) {
    if (typeof rawTimerMode === "string") {
      const trimmed = rawTimerMode.trim().toLowerCase();
      if (VALID_TIMER_MODES.indexOf(trimmed) !== -1) {
        return trimmed;
      }
    }
    return "stopwatch";
  }

  function normalizeStudyBlockMinutes(rawValue) {
    const trimmed = String(rawValue === null || rawValue === undefined ? "" : rawValue).trim();
    if (!/^\d+$/.test(trimmed)) {
      return { valid: false, error: "Enter 1 to 240 minutes." };
    }
    const mins = Number(trimmed);
    if (!Number.isInteger(mins) || mins < 1 || mins > 240) {
      return { valid: false, error: "Enter 1 to 240 minutes." };
    }
    return { valid: true, minutes: mins };
  }

  function hasLegacyUserData(rawSnapshot) {
    const snap = rawSnapshot || {};
    const hasSessionsKey = snap.sessions !== null && snap.sessions !== undefined;
    const hasLabelsKey = snap.labels !== null && snap.labels !== undefined;
    return hasSessionsKey || hasLabelsKey;
  }

  function normalizeOnboardingCompleted(rawValue) {
    return rawValue === true;
  }

  function shouldShowOnboarding() {
    return false;
  }

  function detectInstallPlatform(userAgent, maxTouchPoints) {
    const ua = typeof userAgent === "string" ? userAgent : "";
    const touchPoints = typeof maxTouchPoints === "number" ? maxTouchPoints : 0;
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touchPoints > 1)) {
      return "ios";
    }
    if (/Android/i.test(ua)) {
      return "android";
    }
    return "desktop";
  }

  function normalizeInstallBannerDismissed(rawValue) {
    return rawValue === true;
  }

  function shouldShowInstallBanner(options) {
    const opts = options || {};
    if (opts.isInstalled === true) {
      return false;
    }
    if (opts.bannerDismissed === true || opts.installDismissed === true) {
      return false;
    }
    const sessionCount =
      typeof opts.sessionCount === "number"
        ? opts.sessionCount
        : Array.isArray(opts.sessions)
          ? opts.sessions.length
          : 0;
    return sessionCount >= 1;
  }

  function getOnboardingStepCount() {
    return 0;
  }

  function getInstallUiState(options) {
    const opts = options || {};
    if (opts.isInstalled === true) {
      return {
        showOnboardingInstallStep: false,
        onboardingStepCount: 0,
        showInstallBanner: false,
        installBannerMode: "hidden",
        showSettingsSection: false,
        showSettingsPromptRow: false,
        showSettingsIosRow: false,
        showSettingsManualRow: false,
      };
    }

    const showInstallBanner = shouldShowInstallBanner(opts);
    const installBannerMode = !showInstallBanner
      ? "hidden"
      : opts.hasDeferredPrompt
        ? "prompt"
        : opts.isIosSafari
          ? "ios"
          : "manual";

    return {
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: showInstallBanner,
      installBannerMode: installBannerMode,
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    };
  }

  function normalizeCountdownMinutes(rawMinutes) {
    if (
      typeof rawMinutes === "number" &&
      Number.isInteger(rawMinutes) &&
      rawMinutes >= LIMITS.MIN_BLOCK_MINUTES &&
      rawMinutes <= LIMITS.MAX_BLOCK_MINUTES
    ) {
      return rawMinutes;
    }
    return DEFAULT_COUNTDOWN_MINUTES;
  }

  function minutesToHoursMinutes(totalMinutes) {
    const safe = Math.max(0, Math.floor(Number(totalMinutes) || 0));
    return {
      hours: Math.floor(safe / 60),
      minutes: safe % 60,
    };
  }

  function hoursMinutesToMinutes(rawHours, rawMinutes) {
    const hoursStr = String(rawHours === null || rawHours === undefined ? "" : rawHours).trim();
    const minutesStr = String(rawMinutes === null || rawMinutes === undefined ? "" : rawMinutes).trim();
    if (!/^\d+$/.test(hoursStr) || !/^\d+$/.test(minutesStr)) {
      return { valid: false, error: "Enter valid hours (0–16) and minutes (0–59)." };
    }
    const hours = Number(hoursStr);
    const minutes = Number(minutesStr);
    if (!Number.isInteger(hours) || hours < 0 || hours > 16) {
      return { valid: false, error: "Hours must be between 0 and 16." };
    }
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
      return { valid: false, error: "Minutes must be between 0 and 59." };
    }
    const totalMinutes = hours * 60 + minutes;
    if (totalMinutes < LIMITS.MIN_GOAL_MINUTES) {
      return { valid: false, error: "Daily goal must be at least " + LIMITS.MIN_GOAL_MINUTES + " minutes." };
    }
    if (totalMinutes > LIMITS.MAX_GOAL_MINUTES) {
      return { valid: false, error: "Daily goal cannot exceed 16 hours." };
    }
    return { valid: true, totalMinutes: totalMinutes };
  }

  // Compact decimal-hour helper (kept for Daily Average / Exam Pace rates).
  function fmtHourValue(totalSeconds) {
    const safe = Math.max(0, Number(totalSeconds) || 0);
    const rounded = Math.round((safe / 3600) * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  }

  // Exact additive duration formatting (Xh Ym / Xm / Xh) so sub-parts always sum cleanly.
  function fmtHours(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const totalMinutes = Math.floor(safe / 60);
    if (totalMinutes <= 0) {
      return "0h";
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) {
      return minutes + "m";
    }
    if (minutes === 0) {
      return hours + "h";
    }
    return hours + "h " + padTwoDigits(minutes) + "m";
  }

  // Compact duration for narrow mobile bar labels (e.g. "6h45", "10h30", "45m").
  function fmtCompactHours(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const totalMinutes = Math.floor(safe / 60);
    if (totalMinutes <= 0) {
      return "0h";
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) {
      return minutes + "m";
    }
    if (minutes === 0) {
      return hours + "h";
    }
    return hours + "h" + padTwoDigits(minutes);
  }

  function fmtRatio(loggedSeconds, targetSeconds) {
    const safeLogged = Math.max(0, Math.floor(Number(loggedSeconds) || 0));
    const loggedStr = Math.floor(safeLogged / 60) <= 0 ? "0" : fmtHours(safeLogged);
    return loggedStr + " / " + fmtHours(targetSeconds);
  }

  // Single-session duration: seconds under 1m, whole minutes under 60m, exact Xh Ym at 60m+.
  function fmtSessionDur(totalSeconds) {
    const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    if (safe < 60) {
      return safe + "s";
    }
    return fmtHours(safe);
  }

  function formatClockDisplay(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor((Number(milliseconds) || 0) / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return {
        text: padTwoDigits(hours) + ":" + padTwoDigits(minutes) + ":" + padTwoDigits(seconds),
        isLong: true,
      };
    }

    return {
      text: padTwoDigits(minutes) + ":" + padTwoDigits(seconds),
      isLong: false,
    };
  }

  function getPresetExamDate(daysAhead, referenceDate) {
    const base = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    base.setHours(12, 0, 0, 0);
    base.setDate(base.getDate() + (Number(daysAhead) || 120));
    return getLocalDateString(base);
  }

  // Deterministic FNV-1a index into SUBJECT_INKS for any subject name.
  function hashSubjectInkIndex(subjectName) {
    const normalized =
      typeof subjectName === "string" ? subjectName.trim().toLowerCase() : "";
    let hash = 2166136261;
    for (let i = 0; i < normalized.length; i += 1) {
      hash ^= normalized.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return hash % SUBJECT_INKS.length;
  }

  // Build a name-keyed archival ink map using deterministic name lookup/hash
  // so every subject keeps the exact same color independent of list index.
  function getActiveSubjectInkMap(activeLabels) {
    const map = Object.create(null);
    if (!Array.isArray(activeLabels) || activeLabels.length === 0) {
      return map;
    }

    for (let i = 0; i < activeLabels.length; i += 1) {
      const raw = activeLabels[i];
      if (typeof raw !== "string") {
        continue;
      }
      const key = raw.trim().toLowerCase();
      if (key.length === 0 || map[key] !== undefined) {
        continue;
      }
      map[key] = getSubjectInk(key);
    }

    return map;
  }

  // Resolve a subject's archival ink deterministically from its normalized name
  // (preset lookup table first, then FNV-1a hash — never affected by array index).
  function getSubjectInk(subjectName) {
    const normalized =
      typeof subjectName === "string" ? subjectName.trim().toLowerCase() : "";
    if (
      normalized.length > 0 &&
      Object.prototype.hasOwnProperty.call(PRESET_SUBJECT_INK_IDS, normalized)
    ) {
      const targetId = PRESET_SUBJECT_INK_IDS[normalized];
      for (let i = 0; i < SUBJECT_INKS.length; i += 1) {
        if (SUBJECT_INKS[i].id === targetId) {
          return SUBJECT_INKS[i];
        }
      }
    }
    return SUBJECT_INKS[hashSubjectInkIndex(normalized)];
  }

  // Locale-independent human-readable date (e.g. "14 May 2027").
  function formatReadableDate(dateString) {
    if (!isValidDateString(dateString)) {
      return "";
    }
    const parts = dateString.split("-");
    const year = Number(parts[0]);
    const monthIndex = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    return day + " " + SHORT_MONTH_NAMES[monthIndex] + " " + year;
  }

  function formatCountdownPillText(countdown) {
    if (!countdown) {
      return "";
    }
    if (countdown.status === "upcoming") {
      return countdown.name + " · " + countdown.daysRemaining + "d left";
    }
    if (countdown.status === "today") {
      return countdown.name + " · Today";
    }
    return countdown.name + " · Done";
  }

  function isValidExamDate(dateStr) {
    if (!isValidDateString(dateStr)) {
      return false;
    }
    const year = Number(dateStr.slice(0, 4));
    return year >= LIMITS.MIN_EXAM_YEAR && year <= LIMITS.MAX_EXAM_YEAR;
  }

  // Optional exam countdown: { name, date } where date is optional local YYYY-MM-DD ("" when unset).
  function normalizeExam(rawExam) {
    if (rawExam === null || rawExam === undefined || typeof rawExam !== "object" || Array.isArray(rawExam)) {
      return null;
    }

    const name = typeof rawExam.name === "string" ? rawExam.name.trim().slice(0, LIMITS.MAX_EXAM_NAME_LENGTH) : "";
    const date = typeof rawExam.date === "string" ? rawExam.date.trim() : "";

    if (name.length === 0) {
      return null;
    }
    if (date.length > 0 && !isValidExamDate(date)) {
      return null;
    }

    return { name: name, date: date };
  }

  // Timezone-safe calendar day difference anchored at local noon so DST shifts never skew day counts.
  function getExamCountdown(rawExam, referenceDate) {
    const exam = normalizeExam(rawExam);
    if (!exam || !isValidDateString(exam.date)) {
      return null;
    }

    const today = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const todayNoonMs = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0, 0).getTime();
    const targetNoonMs = getLocalNoonTimestamp(exam.date);
    const daysRemaining = Math.round((targetNoonMs - todayNoonMs) / MS_PER_DAY);

    if (daysRemaining > 0) {
      return {
        name: exam.name,
        date: exam.date,
        daysRemaining: daysRemaining,
        status: "upcoming",
        text: exam.name + " · " + daysRemaining + "d",
      };
    }

    if (daysRemaining === 0) {
      return {
        name: exam.name,
        date: exam.date,
        daysRemaining: 0,
        status: "today",
        text: exam.name + " · Today",
      };
    }

    return {
      name: exam.name,
      date: exam.date,
      daysRemaining: daysRemaining,
      status: "passed",
      text: exam.name + " · Passed",
    };
  }

  // Return unique subject names present in logged sessions that are absent from nextLabels.
  function getUnmatchedSessionSubjects(sessions, nextLabels) {
    const unmatched = [];
    const sessionList = Array.isArray(sessions) ? sessions : [];
    const targetLabels = Array.isArray(nextLabels) ? nextLabels : [];

    for (let i = 0; i < sessionList.length; i += 1) {
      const session = sessionList[i];
      if (!session || typeof session.label !== "string") {
        continue;
      }
      const trimmed = session.label.trim();
      if (trimmed.length === 0) {
        continue;
      }
      if (
        !hasLabelCaseInsensitive(targetLabels, trimmed) &&
        !hasLabelCaseInsensitive(unmatched, trimmed)
      ) {
        unmatched.push(trimmed);
      }
    }

    return unmatched;
  }

  // Compute the next state for an Exam Preset switch (replacing labels and labelTargets, never stacking).
  // Leaves targetDate empty unless explicitly provided, while preserving a user's existing valid date.
  function planExamPresetSwitch(currentState, presetConfig) {
    const current = currentState || {};
    const config = presetConfig || {};
    const existingDate =
      current.exam && typeof current.exam.date === "string" && isValidDateString(current.exam.date)
        ? current.exam.date
        : "";
    const rawConfigDate = typeof config.date === "string" ? config.date.trim() : "";
    const resolvedDate = rawConfigDate.length > 0 ? rawConfigDate : existingDate;
    const nextExam = normalizeExam({
      name: config.name,
      date: resolvedDate,
    });
    if (!nextExam) {
      return null;
    }

    const currentLabels = Array.isArray(current.labels) && current.labels.length > 0
      ? normalizeLabels(current.labels).labels
      : DEFAULT_LABELS.slice();
    const nextLabels =
      Array.isArray(config.subjects) && config.subjects.length > 0
        ? normalizeLabels(config.subjects).labels
        : currentLabels.slice();

    const hasExplicitTargets =
      config.labelTargets !== null &&
      config.labelTargets !== undefined &&
      typeof config.labelTargets === "object" &&
      !Array.isArray(config.labelTargets);

    const nextLabelTargets = hasExplicitTargets
      ? normalizeLabelTargets(config.labelTargets, nextLabels)
      : normalizeLabelTargets(current.labelTargets, nextLabels);

    const nextGoalMinutes =
      typeof config.goalMinutes === "number" &&
      Number.isFinite(config.goalMinutes) &&
      config.goalMinutes >= 1
        ? Math.round(config.goalMinutes)
        : normalizeGoalMinutes(current.goalMinutes).goalMinutes;

    const unmatchedSessionSubjects = getUnmatchedSessionSubjects(current.sessions, nextLabels);

    return {
      exam: nextExam,
      goalMinutes: nextGoalMinutes,
      labels: nextLabels,
      labelTargets: nextLabelTargets,
      unmatchedSessionSubjects: unmatchedSessionSubjects,
    };
  }

  // Weekly targets per label stored in minutes: Record<string, number>.
  function normalizeLabelTargets(rawTargets, validLabels) {
    const clean = Object.create(null);
    if (rawTargets === null || rawTargets === undefined || typeof rawTargets !== "object" || Array.isArray(rawTargets)) {
      return {};
    }

    const keys = Object.keys(rawTargets);
    for (let i = 0; i < keys.length; i += 1) {
      const rawKey = keys[i];
      const trimmedKey = rawKey.trim();
      if (trimmedKey.length === 0) {
        continue;
      }

      let canonicalKey = trimmedKey;
      if (Array.isArray(validLabels)) {
        let found = null;
        for (let j = 0; j < validLabels.length; j += 1) {
          if (validLabels[j] === trimmedKey || validLabels[j].toLowerCase() === trimmedKey.toLowerCase()) {
            found = validLabels[j];
            break;
          }
        }
        if (found === null) {
          continue;
        }
        canonicalKey = found;
      }

      const rawValue = rawTargets[rawKey];
      if (typeof rawValue !== "number" || !Number.isFinite(rawValue) || rawValue <= 0) {
        continue;
      }

      const roundedMinutes = Math.round(rawValue);
      if (roundedMinutes >= 1) {
        clean[canonicalKey] = roundedMinutes;
      }
    }

    return Object.assign({}, clean);
  }

  function syncLabelTargetsOnDelete(labelTargets, deletedLabel) {
    const next = Object.assign({}, normalizeLabelTargets(labelTargets));
    delete next[deletedLabel];
    return next;
  }

  function syncLabelTargetsOnRename(labelTargets, oldLabel, newLabel) {
    const next = Object.assign({}, normalizeLabelTargets(labelTargets));
    const trimmedNew = typeof newLabel === "string" ? newLabel.trim() : "";
    if (
      oldLabel !== trimmedNew &&
      trimmedNew.length > 0 &&
      Object.prototype.hasOwnProperty.call(next, oldLabel)
    ) {
      next[trimmedNew] = next[oldLabel];
      delete next[oldLabel];
    }
    return next;
  }

  // Rename a subject safely across labels, targets, sessions, revisions, sequence steps,
  // and any active/completed-stamp reference without orphaning history or resetting targets.
  function renameSubjectAcrossState(currentState, oldLabel, rawNewName) {
    const current = currentState || {};
    const labels = Array.isArray(current.labels) ? current.labels.slice() : [];
    const validation = validateLabelRename(labels, oldLabel, rawNewName);
    if (!validation.valid) {
      return { valid: false, unchanged: false, error: validation.error };
    }
    if (validation.unchanged) {
      return { valid: true, unchanged: true, name: validation.name };
    }

    const nextName = validation.name;
    const idx = labels.indexOf(oldLabel);
    if (idx === -1) {
      return { valid: false, unchanged: false, error: "Subject not found." };
    }

    labels[idx] = nextName;
    const nextTargets = syncLabelTargetsOnRename(current.labelTargets, oldLabel, nextName);

    const sessions = Array.isArray(current.sessions) ? current.sessions : [];
    let changedSessions = 0;
    const nextSessions = sessions.map(function (session) {
      if (session && session.label === oldLabel) {
        changedSessions += 1;
        return Object.assign({}, session, { label: nextName });
      }
      return session;
    });

    const revisionQueue = Array.isArray(current.revisionQueue) ? current.revisionQueue : [];
    let changedRevisions = 0;
    const nextRevisions = revisionQueue.map(function (item) {
      if (item && item.subject === oldLabel) {
        changedRevisions += 1;
        return Object.assign({}, item, { subject: nextName });
      }
      return item;
    });

    const sequenceSteps = Array.isArray(current.sequenceSteps) ? current.sequenceSteps : [];
    let changedSequenceSteps = 0;
    const nextSequenceSteps = sequenceSteps.map(function (step) {
      if (step && step.type === "study" && step.label === oldLabel) {
        changedSequenceSteps += 1;
        return Object.assign({}, step, { label: nextName });
      }
      return step;
    });

    let nextActiveSession = current.activeSession || null;
    let activeSessionChanged = false;
    if (nextActiveSession && nextActiveSession.label === oldLabel) {
      nextActiveSession = Object.assign({}, nextActiveSession, { label: nextName });
      activeSessionChanged = true;
    }

    let nextBlockComplete = current.blockComplete || null;
    if (nextBlockComplete && nextBlockComplete.label === oldLabel) {
      nextBlockComplete = Object.assign({}, nextBlockComplete, { label: nextName });
    }

    const topics = Array.isArray(current.topics) ? current.topics : [];
    let changedTopics = 0;
    const nextTopics = topics.map(function (topic) {
      if (topic && topic.subject === oldLabel) {
        changedTopics += 1;
        return Object.assign({}, topic, { subject: nextName });
      }
      return topic;
    });

    const weeklyReviews = Array.isArray(current.weeklyReviews) ? current.weeklyReviews : [];
    let changedWeeklyReviews = 0;
    const nextWeeklyReviews = weeklyReviews.map(function (review) {
      if (!review || !Array.isArray(review.plannedItems)) {
        return review;
      }
      let reviewChanged = false;
      const nextItems = review.plannedItems.map(function (item) {
        if (item && item.subject === oldLabel) {
          reviewChanged = true;
          return Object.assign({}, item, { subject: nextName });
        }
        return item;
      });
      if (reviewChanged) {
        changedWeeklyReviews += 1;
        return Object.assign({}, review, { plannedItems: nextItems });
      }
      return review;
    });

    return {
      valid: true,
      unchanged: false,
      name: nextName,
      labels: labels,
      labelTargets: nextTargets,
      sessions: nextSessions,
      revisionQueue: nextRevisions,
      sequenceSteps: nextSequenceSteps,
      topics: nextTopics,
      weeklyReviews: nextWeeklyReviews,
      activeSession: nextActiveSession,
      blockComplete: nextBlockComplete,
      changedSessions: changedSessions,
      changedRevisions: changedRevisions,
      changedSequenceSteps: changedSequenceSteps,
      changedTopics: changedTopics,
      changedWeeklyReviews: changedWeeklyReviews,
      activeSessionChanged: activeSessionChanged,
    };
  }

  function parseTargetHoursToMinutes(rawValue) {
    const trimmed = String(rawValue === null || rawValue === undefined ? "" : rawValue).trim();
    if (trimmed.length === 0) {
      return { valid: true, minutes: null };
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < LIMITS.MIN_TARGET_HOURS || parsed > LIMITS.MAX_TARGET_HOURS) {
      return {
        valid: false,
        error: "Enter " + LIMITS.MIN_TARGET_HOURS + " to " + LIMITS.MAX_TARGET_HOURS + " hours or leave blank.",
      };
    }
    const minutes = Math.round(parsed * 60);
    return { valid: true, minutes: minutes };
  }

  function formatTargetHours(minutes) {
    if (typeof minutes !== "number" || !Number.isFinite(minutes) || minutes <= 0) {
      return "";
    }
    const hours = Math.round((minutes / 60) * 100) / 100;
    return String(hours);
  }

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

  function normalizeActiveSession(rawSession) {
    if (!isValidActiveSession(rawSession)) {
      return null;
    }

    const normalized = {
      label: rawSession.label.trim(),
      status: rawSession.status,
      startedAt: rawSession.status === "running" ? rawSession.startedAt : null,
      elapsedBeforePauseMs: rawSession.elapsedBeforePauseMs,
      mode: normalizeSessionMode(rawSession.mode),
    };

    // Preserve optional Study Block and note fields without altering legacy stopwatch shape.
    if (
      normalizeTimerMode(rawSession.timerMode) === "countdown" &&
      typeof rawSession.targetDurationMs === "number" &&
      Number.isFinite(rawSession.targetDurationMs) &&
      rawSession.targetDurationMs > 0
    ) {
      normalized.timerMode = "countdown";
      normalized.targetDurationMs = Math.round(rawSession.targetDurationMs);
    }

    if (
      typeof rawSession.startedAtOriginal === "number" &&
      Number.isFinite(rawSession.startedAtOriginal) &&
      rawSession.startedAtOriginal >= 0
    ) {
      normalized.startedAtOriginal = rawSession.startedAtOriginal;
    }

    const cleanNote = normalizeSessionNote(rawSession.note);
    if (cleanNote.length > 0) {
      normalized.note = cleanNote;
    }

    if (typeof rawSession.revisionId === "string" && rawSession.revisionId.trim().length > 0) {
      normalized.revisionId = rawSession.revisionId.trim();
    }
    if (typeof rawSession.topicId === "string" && rawSession.topicId.trim().length > 0) {
      normalized.topicId = rawSession.topicId.trim();
    }

    return normalized;
  }

  function normalizeLabels(rawLabels) {
    if (!Array.isArray(rawLabels)) {
      return {
        labels: DEFAULT_LABELS.slice(),
        skippedInvalid: false,
        resetToDefaults: true,
      };
    }

    const cleanLabels = [];
    let skippedInvalid = false;

    for (let i = 0; i < rawLabels.length; i += 1) {
      const item = rawLabels[i];
      if (typeof item !== "string") {
        skippedInvalid = true;
        continue;
      }

      const trimmed = item.trim();
      if (trimmed.length === 0 || trimmed.length > LIMITS.MAX_SUBJECT_LENGTH) {
        skippedInvalid = true;
        continue;
      }

      if (cleanLabels.length >= LIMITS.MAX_SUBJECTS) {
        skippedInvalid = true;
        continue;
      }

      if (!hasLabelCaseInsensitive(cleanLabels, trimmed)) {
        cleanLabels.push(trimmed);
      }
    }

    if (cleanLabels.length === 0) {
      return {
        labels: DEFAULT_LABELS.slice(),
        skippedInvalid: skippedInvalid,
        resetToDefaults: true,
      };
    }

    return {
      labels: cleanLabels,
      skippedInvalid: skippedInvalid,
      resetToDefaults: false,
    };
  }

  function normalizeGoalMinutes(rawGoal) {
    if (
      typeof rawGoal === "number" &&
      Number.isInteger(rawGoal) &&
      rawGoal >= LIMITS.MIN_GOAL_MINUTES &&
      rawGoal <= LIMITS.MAX_GOAL_MINUTES
    ) {
      return { goalMinutes: rawGoal, resetToDefault: false };
    }
    return { goalMinutes: DEFAULT_GOAL_MINUTES, resetToDefault: true };
  }

  function normalizeThemePreference(rawTheme) {
    if (rawTheme === "light" || rawTheme === "dark" || rawTheme === "system") {
      return rawTheme;
    }
    return "system";
  }

  function normalizeKeepAwake(rawValue) {
    if (typeof rawValue === "boolean") {
      return rawValue;
    }
    return true;
  }

  function normalizeSoundEnabled(rawValue) {
    if (typeof rawValue === "boolean") {
      return rawValue;
    }
    return true;
  }

  // Clock size on the timer, as a percentage of the normal size.
  function normalizeClockScale(value) {
    const size = Number(value);
    return Number.isFinite(size) && size >= 70 && size <= 140 ? Math.round(size) : 100;
  }

  function normalizeAudioPrefs(rawPrefs) {
    if (!rawPrefs || typeof rawPrefs !== "object" || Array.isArray(rawPrefs)) {
      return Object.assign({}, DEFAULT_AUDIO_PREFS);
    }
    const rawMode = typeof rawPrefs.mode === "string" ? rawPrefs.mode.trim().toLowerCase() : "off";
    const mode = VALID_AMBIENT_MODES.indexOf(rawMode) !== -1 ? rawMode : "off";
    const rawVol = Number(rawPrefs.volume);
    const volume =
      Number.isFinite(rawVol) && rawVol >= 0 && rawVol <= 1
        ? Math.round(rawVol * 100) / 100
        : DEFAULT_AUDIO_PREFS.volume;
    const autoPause =
      typeof rawPrefs.autoPause === "boolean"
        ? rawPrefs.autoPause
        : DEFAULT_AUDIO_PREFS.autoPause;
    return { mode: mode, volume: volume, autoPause: autoPause };
  }

  // DST-safe calendar date shift anchored at local noon.
  function addLocalDays(dateString, days) {
    if (!isValidDateString(dateString)) {
      return getLocalDateString(new Date());
    }
    const parts = dateString.split("-");
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0, 0);
    d.setDate(d.getDate() + Math.round(Number(days) || 0));
    return getLocalDateString(d);
  }

  function getRecommendedBreakMinutes(blockMinutes) {
    const mins = Math.max(1, Number(blockMinutes) || DEFAULT_COUNTDOWN_MINUTES);
    if (mins <= 30) {
      return 5;
    }
    if (mins <= 60) {
      return 10;
    }
    return 15;
  }

  function getBreakCountdownState(breakSession, nowMs) {
    if (
      !breakSession ||
      typeof breakSession.breakEndsAt !== "number" ||
      typeof breakSession.targetDurationMs !== "number" ||
      breakSession.targetDurationMs <= 0
    ) {
      return {
        targetMs: 0,
        elapsedMs: 0,
        remainingMs: 0,
        progressFraction: 0,
        isComplete: true,
      };
    }

    const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
    const targetMs = Math.round(breakSession.targetDurationMs);
    const remainingMs = Math.max(0, breakSession.breakEndsAt - referenceNow);
    const elapsedMs = Math.max(0, Math.min(targetMs, targetMs - remainingMs));
    const progressFraction = Math.min(1, elapsedMs / targetMs);

    return {
      targetMs: targetMs,
      elapsedMs: elapsedMs,
      remainingMs: remainingMs,
      progressFraction: progressFraction,
      isComplete: remainingMs <= 0,
    };
  }

  function normalizeBreakSession(rawBreak) {
    if (
      rawBreak === null ||
      rawBreak === undefined ||
      typeof rawBreak !== "object" ||
      Array.isArray(rawBreak)
    ) {
      return null;
    }

    if (
      typeof rawBreak.targetDurationMs !== "number" ||
      !Number.isFinite(rawBreak.targetDurationMs) ||
      rawBreak.targetDurationMs <= 0 ||
      typeof rawBreak.breakEndsAt !== "number" ||
      !Number.isFinite(rawBreak.breakEndsAt) ||
      rawBreak.breakEndsAt < 0
    ) {
      return null;
    }

    const targetDurationMs = Math.round(rawBreak.targetDurationMs);
    const derivedMinutes = Math.max(1, Math.round(targetDurationMs / 60000));
    const durationMinutes =
      typeof rawBreak.durationMinutes === "number" &&
      Number.isFinite(rawBreak.durationMinutes) &&
      rawBreak.durationMinutes >= 1
        ? Math.max(1, Math.round(rawBreak.durationMinutes))
        : derivedMinutes;

    return {
      durationMinutes: durationMinutes,
      targetDurationMs: targetDurationMs,
      breakEndsAt: rawBreak.breakEndsAt,
    };
  }

  // Deterministic composite key used to deduplicate legacy sessions without an id.
  function getSessionFingerprint(session) {
    const labelPart = typeof session.label === "string" ? session.label.trim().toLowerCase() : "";
    const durationMs = Math.round(Number(session.durationSeconds) * 1000);
    const createdAtPart = Math.floor(Number(session.createdAt));
    return session.date + "|" + createdAtPart + "|" + durationMs + "|" + labelPart;
  }

  // Validate and migrate a single session record. Assigns a UUID if id is missing.
  function normalizeSessionRecord(rawSession, options) {
    const opts = options || {};
    const index = typeof opts.index === "number" ? opts.index : 0;

    if (rawSession === null || typeof rawSession !== "object" || Array.isArray(rawSession)) {
      return { valid: false, error: "is not an object." };
    }

    if (!isValidDateString(rawSession.date)) {
      return { valid: false, error: "needs a valid YYYY-MM-DD date." };
    }

    if (typeof rawSession.label !== "string" || rawSession.label.trim().length === 0) {
      return { valid: false, error: "needs a non-empty label." };
    }

    if (
      typeof rawSession.durationSeconds !== "number" ||
      !Number.isFinite(rawSession.durationSeconds) ||
      rawSession.durationSeconds <= 0
    ) {
      return { valid: false, error: "needs a positive durationSeconds." };
    }

    const hasOriginalId = typeof rawSession.id === "string" && rawSession.id.trim().length > 0;
    const cleanId = hasOriginalId ? rawSession.id.trim() : createUuid(opts.crypto);

    const hasExplicitCreatedAt =
      typeof rawSession.createdAt === "number" &&
      Number.isFinite(rawSession.createdAt) &&
      rawSession.createdAt >= 0;

    // Deterministic fallback for missing createdAt keeps re-imports duplicate-free.
    const cleanCreatedAt = hasExplicitCreatedAt
      ? rawSession.createdAt
      : getLocalNoonTimestamp(rawSession.date) + index;

    const cleanSession = {
      id: cleanId,
      date: rawSession.date,
      label: rawSession.label.trim(),
      durationSeconds: rawSession.durationSeconds,
      createdAt: cleanCreatedAt,
      mode: normalizeSessionMode(rawSession.mode),
      note: normalizeSessionNote(rawSession.note),
    };

    if (
      typeof rawSession.startedAtOriginal === "number" &&
      Number.isFinite(rawSession.startedAtOriginal) &&
      rawSession.startedAtOriginal >= 0
    ) {
      cleanSession.startedAtOriginal = rawSession.startedAtOriginal;
    }

    if (isOfflineSession(rawSession)) {
      cleanSession.source = "offline";
    }

    const cleanConfidence = normalizeConfidenceLevel(rawSession.confidence);
    if (cleanConfidence !== null) {
      cleanSession.confidence = cleanConfidence;
    }

    if (typeof rawSession.topicId === "string" && rawSession.topicId.trim().length > 0) {
      cleanSession.topicId = rawSession.topicId.trim();
    }

    return {
      valid: true,
      session: cleanSession,
      hadOriginalId: hasOriginalId,
      hasExplicitCreatedAt: hasExplicitCreatedAt,
      fingerprint: getSessionFingerprint(cleanSession),
    };
  }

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

  // ========================================================================
  // 4. One-Time Legacy localStorage Snapshot Migration
  // ========================================================================
  function parseJsonSnapshotField(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return { status: "missing", value: null };
    }
    if (typeof rawValue !== "string") {
      return { status: "ok", value: rawValue };
    }
    try {
      return { status: "ok", value: JSON.parse(rawValue) };
    } catch (error) {
      return { status: "corrupted", value: null };
    }
  }

  function migrateLegacyLocalStorageSnapshot(rawSnapshot, options) {
    const snap = rawSnapshot || {};
    const opts = options || {};
    const warnings = [];
    let assignedIdCount = 0;

    // Labels
    const labelsParsed = parseJsonSnapshotField(snap.labels);
    let labels = DEFAULT_LABELS.slice();
    if (labelsParsed.status === "corrupted") {
      warnings.push("Saved labels were corrupted and reset to defaults.");
    } else if (labelsParsed.status === "ok") {
      const normalizedLabels = normalizeLabels(labelsParsed.value);
      labels = normalizedLabels.labels;
      if (normalizedLabels.resetToDefaults) {
        warnings.push(
          Array.isArray(labelsParsed.value)
            ? "Saved labels were empty and reset to defaults."
            : "Saved labels were corrupted and reset to defaults."
        );
      } else if (normalizedLabels.skippedInvalid) {
        warnings.push("Some invalid entries in your saved labels were skipped.");
      }
    }

    // Daily goal
    const goalParsed = parseJsonSnapshotField(snap.goalMinutes);
    let goalMinutes = DEFAULT_GOAL_MINUTES;
    if (goalParsed.status === "corrupted") {
      warnings.push("Saved daily goal was invalid and reset to 60 minutes.");
    } else if (goalParsed.status === "ok") {
      const normalizedGoal = normalizeGoalMinutes(goalParsed.value);
      goalMinutes = normalizedGoal.goalMinutes;
      if (normalizedGoal.resetToDefault) {
        warnings.push("Saved daily goal was invalid and reset to 60 minutes.");
      }
    }

    // Sessions (assign UUIDs to legacy records missing an id, deduplicate)
    const sessionsParsed = parseJsonSnapshotField(snap.sessions);
    const sessions = [];
    const seenIds = Object.create(null);
    const seenFingerprints = Object.create(null);
    if (sessionsParsed.status === "corrupted") {
      warnings.push("Saved session history was corrupted and could not be loaded.");
    } else if (sessionsParsed.status === "ok") {
      if (!Array.isArray(sessionsParsed.value)) {
        warnings.push("Saved session history was corrupted and could not be loaded.");
      } else {
        let skippedInvalid = false;
        for (let i = 0; i < sessionsParsed.value.length; i += 1) {
          const result = normalizeSessionRecord(sessionsParsed.value[i], {
            crypto: opts.crypto,
            index: i,
          });
          if (!result.valid) {
            skippedInvalid = true;
            continue;
          }
          if (!result.hadOriginalId) {
            assignedIdCount += 1;
          }
          if (seenIds[result.session.id]) {
            continue;
          }
          if (!result.hadOriginalId && seenFingerprints[result.fingerprint]) {
            continue;
          }
          seenIds[result.session.id] = true;
          seenFingerprints[result.fingerprint] = true;
          sessions.push(result.session);
        }
        if (skippedInvalid) {
          warnings.push("Some corrupted entries in your saved sessions were skipped.");
        }
      }
    }

    // Active session
    const activeParsed = parseJsonSnapshotField(snap.activeSession);
    let activeSession = null;
    if (activeParsed.status === "corrupted") {
      warnings.push("An interrupted timer session was corrupted and cleared.");
    } else if (activeParsed.status === "ok" && activeParsed.value !== null) {
      activeSession = normalizeActiveSession(activeParsed.value);
      if (activeSession === null) {
        warnings.push("An interrupted timer session was invalid and cleared.");
      }
    }

    // Theme (stored as raw string "light" or "dark" in localStorage)
    const theme = normalizeThemePreference(snap.theme);

    // Keep awake
    const keepAwakeParsed = parseJsonSnapshotField(snap.keepAwake);
    const keepAwake =
      keepAwakeParsed.status === "ok" ? normalizeKeepAwake(keepAwakeParsed.value) : true;

    return {
      labels: labels,
      goalMinutes: goalMinutes,
      sessions: sessions,
      activeSession: activeSession,
      theme: theme,
      keepAwake: keepAwake,
      exam: null,
      labelTargets: {},
      hasLegacyData: hasLegacyUserData(snap),
      warnings: warnings,
      assignedIdCount: assignedIdCount,
    };
  }

  // ========================================================================
  // 5. Timer & Stats Math
  // ========================================================================
  // Always derive elapsed time from real wall-clock timestamps.
  function getElapsedMilliseconds(session, nowMs) {
    if (session === null || session === undefined) {
      return 0;
    }

    if (session.status === "running" && typeof session.startedAt === "number") {
      const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
      const currentRunMs = Math.max(0, referenceNow - session.startedAt);
      return session.elapsedBeforePauseMs + currentRunMs;
    }

    return session.elapsedBeforePauseMs;
  }

  function createRunningSession(label, nowMs, mode, options) {
    const startTime = typeof nowMs === "number" ? nowMs : Date.now();
    const opts = options || {};
    const session = {
      label: label,
      status: "running",
      startedAt: startTime,
      startedAtOriginal: startTime,
      elapsedBeforePauseMs: 0,
      mode: normalizeSessionMode(mode),
    };

    if (
      normalizeTimerMode(opts.timerMode) === "countdown" &&
      typeof opts.targetDurationMs === "number" &&
      Number.isFinite(opts.targetDurationMs) &&
      opts.targetDurationMs > 0
    ) {
      session.timerMode = "countdown";
      session.targetDurationMs = Math.round(opts.targetDurationMs);
    }

    const note = normalizeSessionNote(opts.note);
    if (note.length > 0) {
      session.note = note;
    }

    if (typeof opts.revisionId === "string" && opts.revisionId.trim().length > 0) {
      session.revisionId = opts.revisionId.trim();
    }
    if (typeof opts.topicId === "string" && opts.topicId.trim().length > 0) {
      session.topicId = opts.topicId.trim();
    }

    return session;
  }

  function copyOptionalSessionFields(source, target) {
    if (
      source &&
      typeof source.startedAtOriginal === "number" &&
      Number.isFinite(source.startedAtOriginal) &&
      source.startedAtOriginal >= 0
    ) {
      target.startedAtOriginal = source.startedAtOriginal;
    }
    if (
      source &&
      normalizeTimerMode(source.timerMode) === "countdown" &&
      typeof source.targetDurationMs === "number" &&
      Number.isFinite(source.targetDurationMs) &&
      source.targetDurationMs > 0
    ) {
      target.timerMode = "countdown";
      target.targetDurationMs = Math.round(source.targetDurationMs);
    }
    const note = source ? normalizeSessionNote(source.note) : "";
    if (note.length > 0) {
      target.note = note;
    }
    if (source && typeof source.revisionId === "string" && source.revisionId.trim().length > 0) {
      target.revisionId = source.revisionId.trim();
    }
    if (source && typeof source.topicId === "string" && source.topicId.trim().length > 0) {
      target.topicId = source.topicId.trim();
    }
    return target;
  }

  function pauseRunningSession(session, nowMs) {
    if (session === null || session.status !== "running") {
      return session;
    }

    const paused = copyOptionalSessionFields(session, {
      label: session.label,
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: getElapsedMilliseconds(session, nowMs),
      mode: normalizeSessionMode(session.mode),
    });

    if (
      paused.startedAtOriginal === undefined &&
      typeof session.startedAt === "number" &&
      Number.isFinite(session.startedAt) &&
      session.startedAt >= 0
    ) {
      paused.startedAtOriginal = Math.max(0, session.startedAt - (session.elapsedBeforePauseMs || 0));
    }

    return paused;
  }

  function resumePausedSession(session, nowMs) {
    if (session === null || session.status !== "paused") {
      return session;
    }

    const startTime = typeof nowMs === "number" ? nowMs : Date.now();
    return copyOptionalSessionFields(session, {
      label: session.label,
      status: "running",
      startedAt: startTime,
      elapsedBeforePauseMs: session.elapsedBeforePauseMs,
      mode: normalizeSessionMode(session.mode),
    });
  }

  function resolveSessionStartTimestamp(session, referenceNow, elapsedMs) {
    if (
      session &&
      typeof session.startedAtOriginal === "number" &&
      Number.isFinite(session.startedAtOriginal) &&
      session.startedAtOriginal >= 0
    ) {
      return session.startedAtOriginal;
    }
    if (
      session &&
      session.status === "running" &&
      typeof session.startedAt === "number" &&
      Number.isFinite(session.startedAt) &&
      session.startedAt >= 0
    ) {
      return Math.max(0, session.startedAt - (session.elapsedBeforePauseMs || 0));
    }
    return Math.max(0, referenceNow - elapsedMs);
  }

  function computeFinishOutcome(activeSession, nowMs, options) {
    if (activeSession === null || activeSession === undefined) {
      return null;
    }

    const opts = options || {};
    const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
    const previousActiveSession = copyOptionalSessionFields(activeSession, {
      label: activeSession.label,
      status: activeSession.status,
      startedAt: activeSession.startedAt,
      elapsedBeforePauseMs: activeSession.elapsedBeforePauseMs,
      mode: normalizeSessionMode(activeSession.mode),
    });

    let elapsedMs = getElapsedMilliseconds(previousActiveSession, referenceNow);
    // Cap completed countdown blocks to their chosen duration so waking from sleep never over-logs.
    if (
      previousActiveSession.timerMode === "countdown" &&
      typeof previousActiveSession.targetDurationMs === "number" &&
      previousActiveSession.targetDurationMs > 0
    ) {
      elapsedMs = Math.min(elapsedMs, previousActiveSession.targetDurationMs);
    }

    const durationSeconds = Math.floor(elapsedMs / 1000);

    if (durationSeconds < MIN_SESSION_DURATION_SECONDS) {
      return {
        shouldSave: false,
        durationSeconds: durationSeconds,
        savedSession: null,
        previousActiveSession: previousActiveSession,
      };
    }

    const rawNote = opts.note !== undefined ? opts.note : previousActiveSession.note;
    const cleanNote = normalizeSessionNote(rawNote).trim();
    const sessionStartMs = resolveSessionStartTimestamp(
      previousActiveSession,
      referenceNow,
      elapsedMs
    );

    // Attribute finished sessions to their local start date so overnight runs land on the day started.
    // The id comes from the start time, so two open tabs save one session, not two.
    const savedSession = {
      id:
        typeof previousActiveSession.startedAtOriginal === "number"
          ? "timed-" + previousActiveSession.startedAtOriginal
          : createUuid(opts.crypto),
      date: getLocalDateString(new Date(sessionStartMs)),
      label: previousActiveSession.label,
      durationSeconds: durationSeconds,
      createdAt: referenceNow,
      startedAtOriginal: sessionStartMs,
      mode: previousActiveSession.mode,
      note: cleanNote,
    };
    if (previousActiveSession.topicId) {
      savedSession.topicId = previousActiveSession.topicId;
    }

    return {
      shouldSave: true,
      durationSeconds: durationSeconds,
      savedSession: savedSession,
      previousActiveSession: previousActiveSession,
    };
  }

  // Daily goal progress ring math: base fills 0..1 and stays 100% filled during overtime;
  // overtime arc wraps on top smoothly in a darker shade with the traveling dot leading it.
  function calculateDailyGoalRingProgress(todayLoggedMs, activeElapsedMs, dailyGoalMs) {
    const safeLogged = Math.max(0, Number(todayLoggedMs) || 0);
    const safeActive = Math.max(0, Number(activeElapsedMs) || 0);
    const safeGoal = Math.max(1, Number(dailyGoalMs) || 1);
    const totalMs = safeLogged + safeActive;
    const rawRatio = totalMs / safeGoal;
    const baseFraction = Math.min(1, rawRatio);
    const isOvertime = rawRatio > 1;
    const overtimeMs = isOvertime ? totalMs - safeGoal : 0;
    const overtimeRawFraction = isOvertime ? rawRatio - 1 : 0;
    let overtimeFraction = 0;

    if (isOvertime) {
      const mod = overtimeRawFraction % 1;
      overtimeFraction = mod === 0 ? 1 : mod;
    }

    return {
      totalMs: totalMs,
      rawRatio: rawRatio,
      baseFraction: baseFraction,
      overtimeFraction: overtimeFraction,
      overtimeMs: overtimeMs,
      isOvertime: isOvertime,
      dotFraction: isOvertime ? overtimeFraction : baseFraction,
      percent: Math.round(rawRatio * 100),
    };
  }

  // Study Block (countdown) elapsed, remaining, and completion math.
  function getCountdownState(activeSession, nowMs, fallbackDurationMs) {
    const fallbackMs = Math.max(0, Number(fallbackDurationMs) || DEFAULT_COUNTDOWN_MINUTES * 60 * 1000);
    if (
      !activeSession ||
      normalizeTimerMode(activeSession.timerMode) !== "countdown" ||
      typeof activeSession.targetDurationMs !== "number" ||
      !Number.isFinite(activeSession.targetDurationMs) ||
      activeSession.targetDurationMs <= 0
    ) {
      return {
        targetMs: fallbackMs,
        elapsedMs: 0,
        rawElapsedMs: 0,
        remainingMs: fallbackMs,
        progressFraction: 0,
        isComplete: false,
      };
    }

    const targetMs = Math.round(activeSession.targetDurationMs);
    const rawElapsedMs = Math.max(0, getElapsedMilliseconds(activeSession, nowMs));
    const elapsedMs = Math.min(rawElapsedMs, targetMs);
    const remainingMs = Math.max(0, targetMs - rawElapsedMs);
    const progressFraction = Math.min(1, rawElapsedMs / targetMs);

    return {
      targetMs: targetMs,
      elapsedMs: elapsedMs,
      rawElapsedMs: rawElapsedMs,
      remainingMs: remainingMs,
      progressFraction: progressFraction,
      isComplete: rawElapsedMs >= targetMs,
    };
  }

  function calculateTotalSeconds(sessions) {
    let total = 0;
    for (let i = 0; i < sessions.length; i += 1) {
      total += sessions[i].durationSeconds;
    }
    return total;
  }

  function calculateTimedOfflineSplit(sessions, dateStrings) {
    const allowedDates = Object.create(null);
    const hasDateFilter = Array.isArray(dateStrings);
    if (hasDateFilter) {
      for (let i = 0; i < dateStrings.length; i += 1) {
        allowedDates[dateStrings[i]] = true;
      }
    }

    let timedSeconds = 0;
    let offlineSeconds = 0;
    const list = Array.isArray(sessions) ? sessions : [];

    for (let i = 0; i < list.length; i += 1) {
      const session = list[i];
      if (!session || typeof session.durationSeconds !== "number" || session.durationSeconds <= 0) {
        continue;
      }
      if (hasDateFilter && !allowedDates[session.date]) {
        continue;
      }
      if (isOfflineSession(session)) {
        offlineSeconds += session.durationSeconds;
      } else {
        timedSeconds += session.durationSeconds;
      }
    }

    return {
      totalSeconds: timedSeconds + offlineSeconds,
      timedSeconds: timedSeconds,
      offlineSeconds: offlineSeconds,
      hasOffline: offlineSeconds > 0,
    };
  }

  function formatTimedOfflineSplit(timedSeconds, offlineSeconds) {
    const safeOffline = Math.max(0, Number(offlineSeconds) || 0);
    if (safeOffline <= 0) {
      return "";
    }
    const safeTimed = Math.max(0, Number(timedSeconds) || 0);
    return fmtHours(safeTimed) + " timed · " + fmtHours(safeOffline) + " offline";
  }

  function groupSecondsByDate(sessions) {
    const totalsByDate = Object.create(null);
    for (let i = 0; i < sessions.length; i += 1) {
      const session = sessions[i];
      if (totalsByDate[session.date] === undefined) {
        totalsByDate[session.date] = 0;
      }
      totalsByDate[session.date] += session.durationSeconds;
    }
    return totalsByDate;
  }

  function resolveStreakThresholdMinutes(minMinutes) {
    if (typeof minMinutes === "number" && Number.isFinite(minMinutes) && minMinutes > 0) {
      return minMinutes;
    }
    return STREAK_MIN_MINUTES;
  }

  function calculateStreak(sessions, minMinutes, referenceDate) {
    const thresholdMinutes = resolveStreakThresholdMinutes(minMinutes);
    const thresholdSeconds = thresholdMinutes * 60;
    const totalsByDate = groupSecondsByDate(Array.isArray(sessions) ? sessions : []);

    // Anchor at local noon so subtracting days is DST-safe.
    const cursorDate = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    cursorDate.setHours(12, 0, 0, 0);

    const todayKey = getLocalDateString(cursorDate);
    if ((totalsByDate[todayKey] || 0) < thresholdSeconds) {
      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    let streak = 0;
    while (true) {
      const key = getLocalDateString(cursorDate);
      if ((totalsByDate[key] || 0) < thresholdSeconds) {
        break;
      }
      streak += 1;
      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    return streak;
  }

  function calculateBestStreak(sessions, minMinutes) {
    const thresholdMinutes = resolveStreakThresholdMinutes(minMinutes);
    const thresholdSeconds = thresholdMinutes * 60;
    const totalsByDate = groupSecondsByDate(Array.isArray(sessions) ? sessions : []);
    const metDates = Object.keys(totalsByDate)
      .filter(function (dateString) {
        return isValidDateString(dateString) && totalsByDate[dateString] >= thresholdSeconds;
      })
      .sort();

    if (metDates.length === 0) {
      return 0;
    }

    let best = 1;
    let current = 1;
    for (let i = 1; i < metDates.length; i += 1) {
      const prevNoon = getLocalNoonTimestamp(metDates[i - 1]);
      const currNoon = getLocalNoonTimestamp(metDates[i]);
      const diffDays = Math.round((currNoon - prevNoon) / MS_PER_DAY);
      if (diffDays === 1) {
        current += 1;
        if (current > best) {
          best = current;
        }
      } else if (diffDays > 1) {
        current = 1;
      }
    }

    return best;
  }

  // Full streak summary using the explicit >= 15m/day rule by default.
  // Keeps yesterday's streak live until midnight with atRiskToday: true when today < threshold.
  function getStreakInfo(sessions, options) {
    const opts = options || {};
    const thresholdMinutes = resolveStreakThresholdMinutes(opts.minMinutes);
    const thresholdSeconds = thresholdMinutes * 60;
    const refDate = opts.referenceDate ? new Date(opts.referenceDate.getTime()) : new Date();
    refDate.setHours(12, 0, 0, 0);

    const list = Array.isArray(sessions) ? sessions : [];
    const totalsByDate = groupSecondsByDate(list);
    const todayKey = getLocalDateString(refDate);
    const todaySeconds = totalsByDate[todayKey] || 0;
    const qualifiedToday = todaySeconds >= thresholdSeconds;
    const streak = calculateStreak(list, thresholdMinutes, refDate);
    const bestStreak = calculateBestStreak(list, thresholdMinutes);

    return {
      streak: streak,
      bestStreak: bestStreak,
      atRiskToday: streak > 0 && !qualifiedToday,
      qualifiedToday: qualifiedToday,
      todaySeconds: todaySeconds,
      minMinutes: thresholdMinutes,
    };
  }

  function countSessionsInDates(sessions, dateStrings) {
    if (!Array.isArray(sessions) || !Array.isArray(dateStrings)) {
      return 0;
    }
    const allowed = Object.create(null);
    for (let i = 0; i < dateStrings.length; i += 1) {
      allowed[dateStrings[i]] = true;
    }
    let count = 0;
    for (let i = 0; i < sessions.length; i += 1) {
      if (sessions[i] && allowed[sessions[i].date]) {
        count += 1;
      }
    }
    return count;
  }

  // 5-level goal-ring dot bucketing against the user's daily goal (default 360m):
  // 0 = rest (0m), 1 = >0 to <50%, 2 = 50% to <100%, 3 = 100% to <130% (Goal Hit), 4 = >=130% (Deep Day).
  function getHeatmapLevel(totalSeconds, goalMinutes) {
    const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
    if (safeSeconds <= 0) {
      return 0;
    }
    const safeGoalMinutes =
      typeof goalMinutes === "number" && Number.isFinite(goalMinutes) && goalMinutes > 0
        ? goalMinutes
        : 360;
    const goalSeconds = safeGoalMinutes * 60;
    if (safeSeconds * 2 < goalSeconds) {
      return 1;
    }
    if (safeSeconds < goalSeconds) {
      return 2;
    }
    if (safeSeconds * 10 < goalSeconds * 13) {
      return 3;
    }
    return 4;
  }

  // Adaptive heatmap span: 30 weeks by default, expanding automatically up to
  // 38 weeks only when logged sessions exist older than the 30-week window.
  function getHeatmapWeeksCount(sessions, referenceDate) {
    const list = Array.isArray(sessions) ? sessions : [];
    const today = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    today.setHours(12, 0, 0, 0);

    const mondayOffset = (today.getDay() + 6) % 7;
    const currentWeekMonday = new Date(today.getTime());
    currentWeekMonday.setDate(today.getDate() - mondayOffset);
    const currentWeekMondayMs = currentWeekMonday.getTime();

    let earliestDate = "";
    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      if (!s || typeof s.durationSeconds !== "number" || s.durationSeconds <= 0) {
        continue;
      }
      if (!isValidDateString(s.date)) {
        continue;
      }
      if (earliestDate === "" || s.date < earliestDate) {
        earliestDate = s.date;
      }
    }

    if (earliestDate === "") {
      return HEATMAP_DEFAULT_WEEKS;
    }

    const earliestMs = getLocalNoonTimestamp(earliestDate);
    if (earliestMs >= currentWeekMondayMs) {
      return HEATMAP_DEFAULT_WEEKS;
    }

    const daysBeforeCurrentMonday = Math.round((currentWeekMondayMs - earliestMs) / MS_PER_DAY);
    const neededWeeks = Math.ceil(daysBeforeCurrentMonday / 7) + 1;
    return Math.max(HEATMAP_DEFAULT_WEEKS, Math.min(HEATMAP_WEEKS, neededWeeks));
  }

  // Builds a Monday-aligned goal-ring dot matrix (default 30w, expanding up to 38w for older history).
  function buildHeatmapGrid(sessions, referenceDate, numWeeks, goalMinutes) {
    const weeksCount =
      typeof numWeeks === "number" && numWeeks >= 1
        ? Math.floor(numWeeks)
        : getHeatmapWeeksCount(sessions, referenceDate);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const totalsByDate = groupSecondsByDate(Array.isArray(sessions) ? sessions : []);

    const today = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    today.setHours(12, 0, 0, 0);
    const todayString = getLocalDateString(today);
    const todayNoon = today.getTime();

    // Shift Monday=0 .. Sunday=6 so left labels align cleanly on M (0), W (2), F (4).
    const mondayOffset = (today.getDay() + 6) % 7;
    const currentWeekMonday = new Date(today.getTime());
    currentWeekMonday.setDate(today.getDate() - mondayOffset);

    const gridStart = new Date(currentWeekMonday.getTime());
    gridStart.setDate(currentWeekMonday.getDate() - (weeksCount - 1) * 7);

    const weeks = [];
    const monthLabels = [];
    let lastLabeledMonth = -1;

    for (let w = 0; w < weeksCount; w += 1) {
      const column = [];
      let monthStartInWeek = null;

      for (let d = 0; d < 7; d += 1) {
        const cellDate = new Date(gridStart.getTime());
        cellDate.setDate(gridStart.getDate() + w * 7 + d);
        const dateString = getLocalDateString(cellDate);
        const isFuture = cellDate.getTime() > todayNoon;
        const seconds = isFuture ? 0 : totalsByDate[dateString] || 0;
        const level = isFuture ? 0 : getHeatmapLevel(seconds, goalMinutes);
        const monthIndex = cellDate.getMonth();
        const dayNum = cellDate.getDate();

        if (dayNum === 1) {
          monthStartInWeek = monthIndex;
        }

        column.push({
          date: dateString,
          seconds: seconds,
          level: level,
          isToday: dateString === todayString,
          isFuture: isFuture,
          monthIndex: monthIndex,
          dayOfMonth: dayNum,
          readout: dayNum + " " + monthNames[monthIndex] + ", " + fmtHours(seconds),
        });
      }

      if (w === 0) {
        const startMonth = column[0].monthIndex;
        // Skip column 0 label if the next month starts in week 1 to prevent collision.
        const nextWeekFirstMonth = new Date(gridStart.getTime());
        nextWeekFirstMonth.setDate(gridStart.getDate() + 13);
        if (nextWeekFirstMonth.getMonth() === startMonth) {
          monthLabels.push({ col: 0, text: monthNames[startMonth] });
          lastLabeledMonth = startMonth;
        }
      } else if (monthStartInWeek !== null && monthStartInWeek !== lastLabeledMonth) {
        monthLabels.push({ col: w, text: monthNames[monthStartInWeek] });
        lastLabeledMonth = monthStartInWeek;
      }

      weeks.push(column);
    }

    return {
      weeks: weeks,
      monthLabels: monthLabels,
      weeksCount: weeksCount,
      totalDays: weeksCount * 7,
    };
  }

  function formatStudyLogDateHeader(dateString, referenceDate) {
    if (!isValidDateString(dateString)) {
      return dateString;
    }
    const today = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    today.setHours(12, 0, 0, 0);
    const todayStr = getLocalDateString(today);
    if (dateString === todayStr) {
      return "Today";
    }

    const yesterday = new Date(today.getTime());
    yesterday.setDate(today.getDate() - 1);
    if (dateString === getLocalDateString(yesterday)) {
      return "Yesterday";
    }

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const parts = dateString.split("-");
    const localDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0, 0);
    const sameYear = localDate.getFullYear() === today.getFullYear();
    const base = weekdays[localDate.getDay()] + ", " + localDate.getDate() + " " + months[localDate.getMonth()];
    return sameYear ? base : base + " " + localDate.getFullYear();
  }

  // Group stored sessions by date (newest first) with optional subject/date filtering and pagination.
  function groupSessionsForLog(sessions, options) {
    const opts = options || {};
    const subjectFilter = typeof opts.subject === "string" ? opts.subject : "all";
    const dateFilter =
      typeof opts.date === "string" && isValidDateString(opts.date.trim())
        ? opts.date.trim()
        : "";
    const limit =
      typeof opts.limit === "number" && Number.isFinite(opts.limit) && opts.limit >= 1
        ? Math.floor(opts.limit)
        : null;
    const referenceDate = opts.referenceDate || new Date();
    const sourceList = Array.isArray(sessions) ? sessions : [];

    const matching = [];
    for (let i = 0; i < sourceList.length; i += 1) {
      const session = sourceList[i];
      if (!session || !isValidDateString(session.date)) {
        continue;
      }
      if (subjectFilter !== "all" && session.label !== subjectFilter) {
        continue;
      }
      if (dateFilter !== "" && session.date !== dateFilter) {
        continue;
      }
      matching.push(session);
    }

    // Sort newest date first, then newest createdAt first.
    matching.sort(function (a, b) {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
    });

    const totalMatchingCount = matching.length;
    const visibleSessions = limit !== null ? matching.slice(0, limit) : matching;
    const visibleCount = visibleSessions.length;
    const remainingCount = Math.max(0, totalMatchingCount - visibleCount);

    const buckets = Object.create(null);
    for (let i = 0; i < visibleSessions.length; i += 1) {
      const session = visibleSessions[i];
      if (!buckets[session.date]) {
        buckets[session.date] = [];
      }
      buckets[session.date].push(session);
    }

    const dates = Object.keys(buckets).sort(function (a, b) {
      return b.localeCompare(a);
    });

    const groups = [];
    for (let i = 0; i < dates.length; i += 1) {
      const dateStr = dates[i];
      const daySessions = buckets[dateStr];
      groups.push({
        date: dateStr,
        headerLabel: formatStudyLogDateHeader(dateStr, referenceDate),
        sessions: daySessions,
        totalSeconds: calculateTotalSeconds(daySessions),
        sessionCount: daySessions.length,
      });
    }

    return {
      groups: groups,
      totalMatchingCount: totalMatchingCount,
      visibleCount: visibleCount,
      remainingCount: remainingCount,
    };
  }

  // 7-day subject breakdown: shows every label with logged time in the window
  // OR a weekly target set (even when 0m logged).
  // Sort: targeted labels first (lowest completion % first), then untargeted by logged time desc.
  // The week as a map: one row per subject in the order of the syllabus, one number per day.
  function getWeekGrid(sessions, labels, labelTargets, dates) {
    const targets = labelTargets || {};
    const rows = [];
    const rowOf = Object.create(null);
    const getRow = function (label) {
      if (!rowOf[label]) {
        rowOf[label] = {
          label: label,
          seconds: dates.map(function () {
            return 0;
          }),
          total: 0,
          targetSeconds: (targets[label] || 0) * 60,
        };
        rows.push(rowOf[label]);
      }
      return rowOf[label];
    };
    labels.forEach(getRow);
    const dayTotals = dates.map(function () {
      return 0;
    });
    sessions.forEach(function (session) {
      const day = dates.indexOf(session.date);
      if (day === -1 || !(session.durationSeconds > 0)) {
        return;
      }
      const row = getRow(session.label);
      row.seconds[day] += session.durationSeconds;
      row.total += session.durationSeconds;
      dayTotals[day] += session.durationSeconds;
    });
    return {
      rows: rows.filter(function (row) {
        return row.total > 0 || row.targetSeconds > 0;
      }),
      dayTotals: dayTotals,
      // The longest stretch fills its tile. Two hours at least, so a short week stays honest.
      fullSeconds: rows.reduce(function (most, row) {
        return Math.max(most, Math.max.apply(null, row.seconds));
      }, 2 * 3600),
    };
  }

  function calculateSubjectBreakdown(sessions, labels, labelTargets, dateStrings, referenceDate) {
    const allowedDates = Object.create(null);
    let maxWindowDate = "";
    if (Array.isArray(dateStrings)) {
      for (let i = 0; i < dateStrings.length; i += 1) {
        const d = dateStrings[i];
        allowedDates[d] = true;
        if (isValidDateString(d) && (maxWindowDate === "" || d > maxWindowDate)) {
          maxWindowDate = d;
        }
      }
    }

    const cleanTargets = normalizeLabelTargets(labelTargets, labels);
    const loggedByLabel = Object.create(null);
    const activeDatesSet = Object.create(null);
    let earliestSessionDate = "";
    const sessionList = Array.isArray(sessions) ? sessions : [];
    let totalWindowSeconds = 0;

    for (let i = 0; i < sessionList.length; i += 1) {
      const session = sessionList[i];
      if (!session || typeof session.label !== "string" || typeof session.durationSeconds !== "number") {
        continue;
      }
      if (session.durationSeconds > 0 && isValidDateString(session.date)) {
        activeDatesSet[session.date] = true;
        if (earliestSessionDate === "" || session.date < earliestSessionDate) {
          earliestSessionDate = session.date;
        }
      }
      if (Array.isArray(dateStrings) && !allowedDates[session.date]) {
        continue;
      }
      if (loggedByLabel[session.label] === undefined) {
        loggedByLabel[session.label] = 0;
      }
      loggedByLabel[session.label] += session.durationSeconds;
      if (session.durationSeconds > 0) {
        totalWindowSeconds += session.durationSeconds;
      }
    }

    const distinctActiveDays = Object.keys(activeDatesSet).length;
    const refDateStr = referenceDate
      ? getLocalDateString(referenceDate)
      : maxWindowDate || getLocalDateString(new Date());
    const daysSinceFirstSession =
      earliestSessionDate !== ""
        ? Math.max(
            0,
            Math.round((getLocalNoonTimestamp(refDateStr) - getLocalNoonTimestamp(earliestSessionDate)) / MS_PER_DAY)
          )
        : 0;
    const canShowBehind =
      totalWindowSeconds > 0 &&
      (daysSinceFirstSession >= 7 || distinctActiveDays >= 3);

    const seenLabels = Object.create(null);
    const orderedKeys = [];

    const targetKeys = Object.keys(cleanTargets);
    for (let i = 0; i < targetKeys.length; i += 1) {
      const key = targetKeys[i];
      if (!seenLabels[key]) {
        seenLabels[key] = true;
        orderedKeys.push(key);
      }
    }

    const loggedKeys = Object.keys(loggedByLabel);
    for (let i = 0; i < loggedKeys.length; i += 1) {
      const key = loggedKeys[i];
      if (!seenLabels[key] && loggedByLabel[key] > 0) {
        seenLabels[key] = true;
        orderedKeys.push(key);
      }
    }

    const rows = [];
    for (let i = 0; i < orderedKeys.length; i += 1) {
      const label = orderedKeys[i];
      const loggedSeconds = loggedByLabel[label] || 0;
      const targetMinutes = Object.prototype.hasOwnProperty.call(cleanTargets, label)
        ? cleanTargets[label]
        : null;
      const hasTarget = targetMinutes !== null;
      const targetSeconds = hasTarget ? targetMinutes * 60 : null;
      const completionRatio = hasTarget ? loggedSeconds / targetSeconds : null;
      const progressPercent = hasTarget
        ? Math.min(100, Math.round(completionRatio * 100))
        : null;

      rows.push({
        label: label,
        loggedSeconds: loggedSeconds,
        targetMinutes: targetMinutes,
        targetSeconds: targetSeconds,
        hasTarget: hasTarget,
        completionRatio: completionRatio,
        progressPercent: progressPercent,
        isComplete: hasTarget ? loggedSeconds >= targetSeconds : false,
        isBehind: hasTarget && canShowBehind ? completionRatio < 0.4 : false,
      });
    }

    rows.sort(function (a, b) {
      if (a.hasTarget && !b.hasTarget) {
        return -1;
      }
      if (!a.hasTarget && b.hasTarget) {
        return 1;
      }
      if (a.hasTarget && b.hasTarget) {
        if (a.completionRatio !== b.completionRatio) {
          return a.completionRatio - b.completionRatio;
        }
        if (a.loggedSeconds !== b.loggedSeconds) {
          return a.loggedSeconds - b.loggedSeconds;
        }
        return a.label.localeCompare(b.label);
      }
      if (a.loggedSeconds !== b.loggedSeconds) {
        return b.loggedSeconds - a.loggedSeconds;
      }
      return a.label.localeCompare(b.label);
    });

    return rows;
  }

  // 7-day session mode split (learn / revise / practice, plus untagged only when > 0)
  // using largest-remainder rounding so percentages sum to 100% and totalSeconds matches
  // the exact Last 7 Days total duration. Returns null only when no positive duration exists.
  function calculateModeSplit(sessions, dateStrings) {
    const allowedDates = Object.create(null);
    if (Array.isArray(dateStrings)) {
      for (let i = 0; i < dateStrings.length; i += 1) {
        allowedDates[dateStrings[i]] = true;
      }
    }

    const secondsByMode = {
      learn: 0,
      revise: 0,
      practice: 0,
      untagged: 0,
    };
    let totalSeconds = 0;

    const sessionList = Array.isArray(sessions) ? sessions : [];
    for (let i = 0; i < sessionList.length; i += 1) {
      const session = sessionList[i];
      if (!session || typeof session.durationSeconds !== "number" || session.durationSeconds <= 0) {
        continue;
      }
      if (Array.isArray(dateStrings) && !allowedDates[session.date]) {
        continue;
      }
      const mode = normalizeSessionMode(session.mode) || "untagged";
      secondsByMode[mode] += session.durationSeconds;
      totalSeconds += session.durationSeconds;
    }

    if (totalSeconds <= 0) {
      return null;
    }

    const activeModes = VALID_SESSION_MODES.slice();
    if (secondsByMode.untagged > 0) {
      activeModes.push("untagged");
    }

    const rawEntries = [];
    let flooredSum = 0;

    for (let i = 0; i < activeModes.length; i += 1) {
      const mode = activeModes[i];
      const seconds = secondsByMode[mode];
      const exactPercent = (seconds / totalSeconds) * 100;
      const floored = Math.floor(exactPercent);
      flooredSum += floored;
      rawEntries.push({
        mode: mode,
        label: SESSION_MODE_LABELS[mode],
        seconds: seconds,
        percent: floored,
        remainder: exactPercent - floored,
      });
    }

    let remaining = 100 - flooredSum;
    const byRemainder = rawEntries
      .slice()
      .filter(function (entry) {
        return entry.seconds > 0;
      })
      .sort(function (a, b) {
        return b.remainder - a.remainder;
      });

    for (let i = 0; i < remaining && byRemainder.length > 0; i += 1) {
      byRemainder[i % byRemainder.length].percent += 1;
    }

    const entries = rawEntries.map(function (entry) {
      return {
        mode: entry.mode,
        label: entry.label,
        seconds: entry.seconds,
        percent: entry.percent,
      };
    });

    return {
      totalSeconds: totalSeconds,
      entries: entries,
    };
  }

  // DST-safe list of the last N local calendar date strings ending at referenceDate.
  function getLastNDaysDateStrings(numDays, referenceDate) {
    const count = Math.max(1, Math.floor(Number(numDays) || 7));
    const cursor = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    cursor.setHours(12, 0, 0, 0);
    const dates = [];
    for (let i = count - 1; i >= 0; i -= 1) {
      const d = new Date(cursor.getTime());
      d.setDate(cursor.getDate() - i);
      dates.push(getLocalDateString(d));
    }
    return dates;
  }

  // Elapsed calendar days since the user's first logged session, clamped to [1, maxDays].
  function getElapsedWindowDays(sessions, referenceDate, maxDays) {
    const windowSize = Math.max(1, Math.floor(Number(maxDays) || 7));
    const sessionList = Array.isArray(sessions) ? sessions : [];
    const windowDates = getLastNDaysDateStrings(windowSize, referenceDate);
    let earliestDate = "";
    for (let i = 0; i < sessionList.length; i += 1) {
      const s = sessionList[i];
      if (s && s.durationSeconds > 0 && isValidDateString(s.date)) {
        if (earliestDate === "" || s.date < earliestDate) {
          earliestDate = s.date;
        }
      }
    }
    if (earliestDate === "") {
      return windowSize;
    }
    const refDateStr = windowDates[windowDates.length - 1];
    const daysSinceFirst =
      Math.floor((getLocalNoonTimestamp(refDateStr) - getLocalNoonTimestamp(earliestDate)) / MS_PER_DAY) + 1;
    return Math.max(1, Math.min(windowSize, daysSinceFirst));
  }

  // Format non-zero durations using exact Xh Ym / Xm format, with "<1m" for tiny non-zero values.
  function formatNonZeroHours(totalSeconds) {
    const safe = Math.max(0, Number(totalSeconds) || 0);
    if (safe <= 0) {
      return "0h";
    }
    if (safe < 60) {
      return "<1m";
    }
    return fmtHours(safe);
  }

  // Rolling daily average using elapsed days since the first logged session (clamped 1..numDays).
  function calculateDailyAverage(sessions, referenceDate, numDays) {
    const windowSize = Math.max(1, Math.floor(Number(numDays) || 7));
    const sessionList = Array.isArray(sessions) ? sessions : [];
    const windowDates = getLastNDaysDateStrings(windowSize, referenceDate);
    const totalsByDate = groupSecondsByDate(sessionList);
    let windowTotalSeconds = 0;
    let activeDays = 0;
    for (let i = 0; i < windowDates.length; i += 1) {
      const daySeconds = totalsByDate[windowDates[i]] || 0;
      if (daySeconds > 0) {
        activeDays += 1;
        windowTotalSeconds += daySeconds;
      }
    }

    const elapsedWindowDays = getElapsedWindowDays(sessionList, referenceDate, windowSize);
    const dailyAverageSeconds = windowTotalSeconds > 0 ? windowTotalSeconds / elapsedWindowDays : 0;
    const label = windowTotalSeconds > 0 ? formatNonZeroHours(dailyAverageSeconds) : "0h";

    return {
      windowTotalSeconds: windowTotalSeconds,
      activeDays: activeDays,
      elapsedWindowDays: elapsedWindowDays,
      dailyAverageSeconds: dailyAverageSeconds,
      label: label,
    };
  }

  // Exam Pace insight projection gated on >= 3 distinct active days AND >= 1.0 total hour.
  function calculateExamPaceProjection(sessions, exam, referenceDate) {
    const countdown = getExamCountdown(exam, referenceDate);
    if (!countdown || countdown.status !== "upcoming") {
      return null;
    }

    const sessionList = Array.isArray(sessions) ? sessions : [];
    const avg = calculateDailyAverage(sessionList, referenceDate, 7);

    if (avg.windowTotalSeconds <= 0) {
      return null;
    }

    if (avg.activeDays < 3 || avg.windowTotalSeconds < 3600) {
      const gatedText =
        avg.activeDays < 3
          ? "Log 3 active days to project total study hours before " + countdown.name
          : "Log at least 1h across 3 active days to project total study hours before " + countdown.name;
      return {
        gated: true,
        examName: countdown.name,
        daysRemaining: countdown.daysRemaining,
        activeDays: avg.activeDays,
        weekTotalSeconds: avg.windowTotalSeconds,
        dailyAverageSeconds: 0,
        dailyAverageHours: 0,
        projectedHours: null,
        paceLabel: null,
        text: gatedText,
      };
    }

    const dailyAverageHours = avg.dailyAverageSeconds / 3600;
    const projectedHours = Math.round(dailyAverageHours * countdown.daysRemaining);
    const paceLabel = avg.label + "/day";

    return {
      gated: false,
      examName: countdown.name,
      daysRemaining: countdown.daysRemaining,
      activeDays: avg.activeDays,
      elapsedWindowDays: avg.elapsedWindowDays,
      weekTotalSeconds: avg.windowTotalSeconds,
      dailyAverageSeconds: avg.dailyAverageSeconds,
      dailyAverageHours: dailyAverageHours,
      projectedHours: projectedHours,
      paceLabel: paceLabel,
      text: "At " + paceLabel + " avg: ~" + projectedHours + " study hours before " + countdown.name,
    };
  }

  // ========================================================================
  // 5b. Manual Session Entry, and Editing
  // ========================================================================
  function validateManualSessionInput(rawInput) {
    const input = rawInput && typeof rawInput === "object" ? rawInput : {};
    const label = typeof input.label === "string" ? input.label.trim() : "";
    if (label.length === 0) {
      return { valid: false, error: "Choose a subject." };
    }
    if (label.length > 40) {
      return { valid: false, error: "Subject name must be 40 characters or fewer." };
    }

    const date = typeof input.date === "string" ? input.date.trim() : "";
    if (!isValidDateString(date)) {
      return { valid: false, error: "Choose a valid date." };
    }

    const rawDuration =
      input.durationMinutes === null || input.durationMinutes === undefined
        ? ""
        : String(input.durationMinutes).trim();
    if (!/^\d+$/.test(rawDuration)) {
      return { valid: false, error: "Enter 1 to " + LIMITS.MAX_OFFLINE_MINUTES + " minutes (16h)." };
    }
    const durationMinutes = Number(rawDuration);
    if (
      !Number.isInteger(durationMinutes) ||
      durationMinutes < LIMITS.MIN_OFFLINE_MINUTES ||
      durationMinutes > LIMITS.MAX_OFFLINE_MINUTES
    ) {
      return { valid: false, error: "Enter 1 to " + LIMITS.MAX_OFFLINE_MINUTES + " minutes (16h)." };
    }

    const mode = normalizeSessionMode(input.mode);
    const note = normalizeSessionNote(input.note).trim().slice(0, LIMITS.MAX_SESSION_NOTE_LENGTH);
    const confidence = normalizeConfidenceLevel(input.confidence);
    const topicId =
      typeof input.topicId === "string" && input.topicId.trim().length > 0
        ? input.topicId.trim()
        : null;

    return {
      valid: true,
      value: {
        label: label,
        date: date,
        durationMinutes: durationMinutes,
        durationSeconds: durationMinutes * 60,
        mode: mode,
        note: note,
        confidence: confidence,
        topicId: topicId,
      },
    };
  }

  function createManualSessionRecord(rawInput, options) {
    const validation = validateManualSessionInput(rawInput);
    if (!validation.valid) {
      return validation;
    }

    const opts = options || {};
    const nowMs = typeof opts.nowMs === "number" ? opts.nowMs : Date.now();
    const val = validation.value;
    const session = {
      id: createUuid(opts.crypto),
      date: val.date,
      label: val.label,
      durationSeconds: val.durationSeconds,
      createdAt: nowMs,
      mode: val.mode,
      note: val.note,
      source: "offline",
    };

    if (val.confidence !== null) {
      session.confidence = val.confidence;
    }
    if (val.topicId !== null) {
      session.topicId = val.topicId;
    }

    return {
      valid: true,
      session: session,
    };
  }

  function parseLocalDateTimeMs(dateString, timeString) {
    if (!isValidDateString(dateString) || typeof timeString !== "string") {
      return null;
    }
    const match = /^(\d{2}):(\d{2})$/.exec(timeString.trim());
    if (!match) {
      return null;
    }
    const hour = Number(match[1]);
    const minute = Number(match[2]);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
      return null;
    }
    const parts = dateString.split("-");
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), hour, minute, 0, 0).getTime();
  }

  function updateSessionRecord(existingSession, rawPatch) {
    if (!isValidSession(existingSession)) {
      return { valid: false, error: "Session record is invalid." };
    }

    const patch = rawPatch && typeof rawPatch === "object" ? rawPatch : {};
    const offline = isOfflineSession(existingSession);

    if (!offline) {
      // Timed sessions are verified focus proof and cannot be edited (delete only).
      return {
        valid: false,
        error: "Timed sessions cannot be edited.",
      };
    }

    // Offline sessions allow editing subject, date, startTime, duration, mode, and note,
    // and can never be converted into a timed session (source stays "offline").
    const existingRoundedMinutes = Math.max(1, Math.round(existingSession.durationSeconds / 60));
    const mergedInput = {
      label: patch.label !== undefined ? patch.label : existingSession.label,
      date: patch.date !== undefined ? patch.date : existingSession.date,
      durationMinutes:
        patch.durationMinutes !== undefined
          ? patch.durationMinutes
          : existingRoundedMinutes,
      mode: patch.mode !== undefined ? patch.mode : existingSession.mode,
      note: patch.note !== undefined ? patch.note : existingSession.note,
      confidence:
        patch.confidence !== undefined ? patch.confidence : existingSession.confidence,
      topicId: patch.topicId !== undefined ? patch.topicId : existingSession.topicId,
    };

    const validation = validateManualSessionInput(mergedInput);
    if (!validation.valid) {
      return validation;
    }

    const val = validation.value;
    const updated = {
      id: existingSession.id,
      date: val.date,
      label: val.label,
      durationSeconds: val.durationSeconds,
      createdAt: existingSession.createdAt,
      mode: val.mode,
      note: val.note,
      source: "offline",
    };

    if (val.confidence !== null) {
      updated.confidence = val.confidence;
    }
    if (val.topicId !== null) {
      updated.topicId = val.topicId;
    }

    if (typeof patch.startTime === "string" && patch.startTime.trim().length > 0) {
      const parsedStartMs = parseLocalDateTimeMs(val.date, patch.startTime);
      if (parsedStartMs === null) {
        return { valid: false, error: "Choose a valid start time." };
      }
      updated.startedAtOriginal = parsedStartMs;
    } else if (
      typeof existingSession.startedAtOriginal === "number" &&
      Number.isFinite(existingSession.startedAtOriginal) &&
      existingSession.startedAtOriginal >= 0
    ) {
      if (val.date !== existingSession.date) {
        const prevDate = new Date(existingSession.startedAtOriginal);
        const parts = val.date.split("-");
        updated.startedAtOriginal = new Date(
          Number(parts[0]),
          Number(parts[1]) - 1,
          Number(parts[2]),
          prevDate.getHours(),
          prevDate.getMinutes(),
          prevDate.getSeconds(),
          0
        ).getTime();
      } else {
        updated.startedAtOriginal = existingSession.startedAtOriginal;
      }
    }

    return {
      valid: true,
      session: updated,
    };
  }

  // Everything the share image says: how long, which subjects, which topics.
  function buildShareCard(options) {
    const refDate = options.referenceDate || new Date();
    const dates = getLastNDaysDateStrings(7, refDate);
    const today = getLocalDateString(refDate);
    const isToday = options.scope === "today";
    const sessions = options.sessions.filter(function (session) {
      return session.durationSeconds > 0 && (isToday ? session.date === today : dates.includes(session.date));
    });
    const topicNames = Object.create(null);
    options.topics.forEach(function (topic) {
      topicNames[topic.id] = topic.name;
    });

    const bySubject = Object.create(null);
    sessions.forEach(function (session) {
      const row = bySubject[session.label] || { label: session.label, seconds: 0, topics: [] };
      const topicName = topicNames[session.topicId];
      row.seconds += session.durationSeconds;
      if (topicName && !row.topics.includes(topicName)) {
        row.topics.push(topicName);
      }
      bySubject[session.label] = row;
    });
    const rows = Object.values(bySubject).sort(function (a, b) {
      return b.seconds - a.seconds || a.label.localeCompare(b.label);
    });
    const days = dates.map(function (date) {
      const ofDay = sessions.filter(function (session) {
        return session.date === date;
      });
      return {
        date: date,
        seconds: calculateTotalSeconds(ofDay),
        parts: rows
          .map(function (row) {
            return {
              label: row.label,
              seconds: calculateTotalSeconds(ofDay.filter(function (session) {
                return session.label === row.label;
              })),
            };
          })
          .filter(function (part) {
            return part.seconds > 0;
          }),
      };
    });

    const exam = getExamCountdown(options.exam, refDate);
    const isUpcoming = exam !== null && exam.daysRemaining >= 0;
    const footer = [];
    if (exam && exam.daysRemaining > 0) {
      footer.push(exam.daysRemaining + (exam.daysRemaining === 1 ? " day to go" : " days to go"));
    }
    if (options.doneMinutes > 0) {
      footer.push(formatPercent(options.doneMinutes, options.neededMinutes) + " of the syllabus covered");
    }
    return {
      dateText: isToday
        ? formatReadableDate(today)
        : formatReadableDate(dates[0]).replace(/ \d+$/, "") + " to " + formatReadableDate(today),
      totalSeconds: calculateTotalSeconds(sessions),
      totalText: fmtSessionDur(calculateTotalSeconds(sessions)),
      caption:
        (isToday ? "studied today" : "studied in 7 days") + (isUpcoming ? " for " + exam.name : ""),
      rows: rows,
      days: isToday ? [] : days,
      footer: footer.join(", "),
    };
  }

  // ========================================================================
  // 5c. Mock Test Score Tracker & Trend Helpers
  // ========================================================================
  // Topics answered wrong in a mock. Older mocks have none.
  function normalizeTopicIdList(rawIds) {
    const ids = (Array.isArray(rawIds) ? rawIds : [])
      .filter(function (id) {
        return typeof id === "string" && id.trim().length > 0;
      })
      .map(function (id) {
        return id.trim();
      });
    return Array.from(new Set(ids)).slice(0, 200);
  }

  // CSAT only has to be passed, GS decides the rank, so they are never mixed. Mocks from
  // before this was asked are told apart by their name.
  const CSAT_PASS_SHARE = 0.33;

  function getMockPaper(input, title) {
    if (input.paper === "gs" || input.paper === "csat") {
      return input.paper;
    }
    return /csat/i.test(title) ? "csat" : "gs";
  }

  function validateMockTestInput(rawInput) {
    const input = rawInput && typeof rawInput === "object" ? rawInput : {};
    const title = typeof input.title === "string" ? input.title.trim() : "";
    const paper = getMockPaper(input, title);
    if (title.length === 0) {
      return { valid: false, error: "Enter a mock test title." };
    }
    if (title.length > 80) {
      return { valid: false, error: "Title must be 80 characters or fewer." };
    }

    const date = typeof input.date === "string" ? input.date.trim() : "";
    if (!isValidDateString(date)) {
      return { valid: false, error: "Choose a valid date." };
    }

    const rawScore =
      input.score === null || input.score === undefined ? "" : String(input.score).trim();
    if (rawScore.length === 0) {
      return { valid: false, error: "Enter a score." };
    }
    const score = Number(rawScore);
    if (!Number.isFinite(score) || score < 0) {
      return { valid: false, error: "Score must be 0 or greater." };
    }

    const rawMax =
      input.maxScore === null || input.maxScore === undefined ? "" : String(input.maxScore).trim();
    if (rawMax.length === 0) {
      return { valid: false, error: "Enter a max score." };
    }
    const maxScore = Number(rawMax);
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      return { valid: false, error: "Max score must be greater than 0." };
    }
    if (score > maxScore) {
      return { valid: false, error: "Score cannot exceed max score." };
    }

    let accuracy = null;
    const rawAccuracy =
      input.accuracy === null || input.accuracy === undefined ? "" : String(input.accuracy).trim();
    if (rawAccuracy.length > 0) {
      const parsedAcc = Number(rawAccuracy);
      if (!Number.isFinite(parsedAcc) || parsedAcc < 0 || parsedAcc > 100) {
        return { valid: false, error: "Accuracy must be between 0 and 100." };
      }
      accuracy = Math.round(parsedAcc * 10) / 10;
    }

    let cutoff = null;
    const rawCutoff =
      input.cutoff === null || input.cutoff === undefined ? "" : String(input.cutoff).trim();
    if (rawCutoff.length > 0) {
      const parsedCut = Number(rawCutoff);
      if (!Number.isFinite(parsedCut) || parsedCut < 0 || parsedCut > maxScore) {
        return { valid: false, error: "Cutoff must be between 0 and max score." };
      }
      cutoff = Math.round(parsedCut * 100) / 100;
    }
    if (paper === "csat") {
      cutoff = Math.round(maxScore * CSAT_PASS_SHARE * 100) / 100;
    }

    const note = typeof input.note === "string" ? input.note.trim().slice(0, LIMITS.MAX_MOCK_NOTE_LENGTH) : "";

    return {
      valid: true,
      value: {
        title: title,
        paper: paper,
        date: date,
        score: Math.round(score * 100) / 100,
        maxScore: Math.round(maxScore * 100) / 100,
        accuracy: accuracy,
        cutoff: cutoff,
        note: note,
        weakTopicIds: normalizeTopicIdList(input.weakTopicIds),
      },
    };
  }

  function normalizeMockTestRecord(raw, options) {
    const opts = options || {};
    const index = typeof opts.index === "number" ? opts.index : 0;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { valid: false, error: "is not an object." };
    }
    const validation = validateMockTestInput(raw);
    if (!validation.valid) {
      return { valid: false, error: validation.error };
    }
    const hasOriginalId = typeof raw.id === "string" && raw.id.trim().length > 0;
    const cleanId = hasOriginalId ? raw.id.trim() : createUuid(opts.crypto);
    const hasCreatedAt =
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) && raw.createdAt >= 0;
    const cleanCreatedAt = hasCreatedAt
      ? raw.createdAt
      : getLocalNoonTimestamp(validation.value.date) + index;

    return {
      valid: true,
      hadOriginalId: hasOriginalId,
      mockTest: {
        id: cleanId,
        date: validation.value.date,
        title: validation.value.title,
        paper: validation.value.paper,
        score: validation.value.score,
        maxScore: validation.value.maxScore,
        accuracy: validation.value.accuracy,
        cutoff: validation.value.cutoff,
        note: validation.value.note,
        weakTopicIds: validation.value.weakTopicIds,
        createdAt: cleanCreatedAt,
      },
    };
  }

  function createMockTestRecord(rawInput, options) {
    const opts = options || {};
    const validation = validateMockTestInput(rawInput);
    if (!validation.valid) {
      return validation;
    }
    const nowMs = typeof opts.nowMs === "number" ? opts.nowMs : Date.now();
    const v = validation.value;
    return {
      valid: true,
      mockTest: {
        id: createUuid(opts.crypto),
        date: v.date,
        title: v.title,
        paper: v.paper,
        score: v.score,
        maxScore: v.maxScore,
        accuracy: v.accuracy,
        cutoff: v.cutoff,
        note: v.note,
        weakTopicIds: v.weakTopicIds,
        createdAt: nowMs,
      },
    };
  }

  function updateMockTestRecord(existingMock, rawInput) {
    if (!existingMock || typeof existingMock !== "object" || !existingMock.id) {
      return { valid: false, error: "Mock test record is invalid." };
    }
    const validation = validateMockTestInput(rawInput);
    if (!validation.valid) {
      return validation;
    }
    const v = validation.value;
    return {
      valid: true,
      mockTest: {
        id: existingMock.id,
        date: v.date,
        title: v.title,
        paper: v.paper,
        score: v.score,
        maxScore: v.maxScore,
        accuracy: v.accuracy,
        cutoff: v.cutoff,
        note: v.note,
        weakTopicIds: v.weakTopicIds,
        createdAt: existingMock.createdAt,
      },
    };
  }

  function sortMockTests(mockTests, direction) {
    const dir = direction === "desc" ? -1 : 1;
    const list = Array.isArray(mockTests) ? mockTests.slice() : [];
    list.sort(function (a, b) {
      const dateCmp = String(a.date || "").localeCompare(String(b.date || ""));
      if (dateCmp !== 0) {
        return dateCmp * dir;
      }
      return ((Number(a.createdAt) || 0) - (Number(b.createdAt) || 0)) * dir;
    });
    return list;
  }

  function getMockTestStats(mockTests) {
    const ordered = sortMockTests(mockTests, "asc").filter(function (m) {
      return (
        m &&
        typeof m.score === "number" &&
        typeof m.maxScore === "number" &&
        m.maxScore > 0
      );
    });

    if (ordered.length === 0) {
      return {
        count: 0,
        latest: null,
        bestPercent: 0,
        avgPercent: 0,
        trendDelta: null,
        latestCutoffPercent: null,
        points: [],
      };
    }

    const points = [];
    let bestPercent = -Infinity;
    let sumPercent = 0;

    for (let i = 0; i < ordered.length; i += 1) {
      const m = ordered[i];
      const percent = Math.round((m.score / m.maxScore) * 1000) / 10;
      const cutoffPercent =
        typeof m.cutoff === "number" && Number.isFinite(m.cutoff)
          ? Math.round((m.cutoff / m.maxScore) * 1000) / 10
          : null;
      if (percent > bestPercent) {
        bestPercent = percent;
      }
      sumPercent += percent;
      points.push({
        id: m.id,
        date: m.date,
        title: m.title,
        score: m.score,
        maxScore: m.maxScore,
        percent: percent,
        accuracy: m.accuracy !== undefined ? m.accuracy : null,
        cutoff: m.cutoff !== undefined ? m.cutoff : null,
        cutoffPercent: cutoffPercent,
        note: normalizeSessionNote(m.note),
        createdAt: m.createdAt,
      });
    }

    const latest = points[points.length - 1];
    const avgPercent = Math.round((sumPercent / points.length) * 10) / 10;
    const trendDelta =
      points.length >= 2
        ? Math.round((latest.percent - points[points.length - 2].percent) * 10) / 10
        : null;

    return {
      count: points.length,
      latest: latest,
      bestPercent: bestPercent,
      avgPercent: avgPercent,
      trendDelta: trendDelta,
      latestCutoffPercent: latest.cutoffPercent,
      points: points,
    };
  }

  // ========================================================================
  // 5d. Spaced-Repetition Revision Queue Helpers
  // ========================================================================
  function normalizeRevisionItem(raw, options) {
    const opts = options || {};
    const index = typeof opts.index === "number" ? opts.index : 0;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { valid: false, error: "is not an object." };
    }
    const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
    if (subject.length === 0 || subject.length > 40) {
      return { valid: false, error: "needs a valid subject." };
    }
    const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
    if (topic.length === 0 || topic.length > 240) {
      return { valid: false, error: "needs a non-empty topic." };
    }
    if (!isValidDateString(raw.dueDate)) {
      return { valid: false, error: "needs a valid dueDate (YYYY-MM-DD)." };
    }
    const rawInterval = Number(raw.intervalDays);
    const intervalDays =
      Number.isFinite(rawInterval) && rawInterval >= 1
        ? Math.min(365, Math.round(rawInterval))
        : 1;
    const hasOriginalId = typeof raw.id === "string" && raw.id.trim().length > 0;
    const cleanId = hasOriginalId ? raw.id.trim() : createUuid(opts.crypto);
    const createdFromSessionId =
      typeof raw.createdFromSessionId === "string" && raw.createdFromSessionId.trim().length > 0
        ? raw.createdFromSessionId.trim()
        : null;
    const completedAt =
      typeof raw.completedAt === "number" && Number.isFinite(raw.completedAt) && raw.completedAt >= 0
        ? raw.completedAt
        : null;
    const hasCreatedAt =
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) && raw.createdAt >= 0;
    const createdAt = hasCreatedAt ? raw.createdAt : getLocalNoonTimestamp(raw.dueDate) + index;

    return {
      valid: true,
      hadOriginalId: hasOriginalId,
      item: {
        id: cleanId,
        subject: subject,
        topic: topic,
        dueDate: raw.dueDate,
        intervalDays: intervalDays,
        createdFromSessionId: createdFromSessionId,
        completedAt: completedAt,
        createdAt: createdAt,
      },
    };
  }

  function createRevisionItem(rawInput, options) {
    const input = rawInput && typeof rawInput === "object" ? rawInput : {};
    const opts = options || {};
    const refDate = opts.referenceDate ? new Date(opts.referenceDate.getTime()) : new Date();
    const todayStr = getLocalDateString(refDate);
    const nowMs = typeof opts.nowMs === "number" ? opts.nowMs : Date.now();

    const subject = typeof input.subject === "string" ? input.subject.trim() : "";
    if (subject.length === 0) {
      return { valid: false, error: "Choose a subject." };
    }
    if (subject.length > 40) {
      return { valid: false, error: "Subject must be 40 characters or fewer." };
    }

    const rawTopic = typeof input.topic === "string" ? input.topic.trim() : "";
    const topic = rawTopic.length > 0 ? rawTopic.slice(0, LIMITS.MAX_REVISION_TOPIC_LENGTH) : subject;

    const rawInterval = Number(input.intervalDays);
    const intervalDays =
      Number.isFinite(rawInterval) && rawInterval >= 1
        ? Math.min(365, Math.round(rawInterval))
        : 1;

    let dueDate = typeof input.dueDate === "string" ? input.dueDate.trim() : "";
    if (dueDate.length === 0) {
      dueDate = addLocalDays(todayStr, intervalDays);
    } else if (!isValidDateString(dueDate)) {
      return { valid: false, error: "Choose a valid due date." };
    }

    const createdFromSessionId =
      typeof input.createdFromSessionId === "string" && input.createdFromSessionId.trim().length > 0
        ? input.createdFromSessionId.trim()
        : null;

    return {
      valid: true,
      item: {
        id: createUuid(opts.crypto),
        subject: subject,
        topic: topic,
        dueDate: dueDate,
        intervalDays: intervalDays,
        createdFromSessionId: createdFromSessionId,
        completedAt: null,
        createdAt: nowMs,
      },
    };
  }

  function getDueRevisions(revisionQueue, referenceDate) {
    const refDate = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const todayStr = getLocalDateString(refDate);
    const todayNoon = getLocalNoonTimestamp(todayStr);
    const list = Array.isArray(revisionQueue) ? revisionQueue : [];

    const due = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || item.completedAt !== null || !isValidDateString(item.dueDate)) {
        continue;
      }
      if (item.dueDate <= todayStr) {
        const diffDays = Math.max(
          0,
          Math.round((todayNoon - getLocalNoonTimestamp(item.dueDate)) / MS_PER_DAY)
        );
        due.push(
          Object.assign({}, item, {
            isOverdue: item.dueDate < todayStr,
            daysOverdue: diffDays,
          })
        );
      }
    }

    due.sort(function (a, b) {
      const dateCmp = a.dueDate.localeCompare(b.dueDate);
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    return due;
  }

  function getUpcomingRevisions(revisionQueue, referenceDate) {
    const refDate = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const todayStr = getLocalDateString(refDate);
    const list = Array.isArray(revisionQueue) ? revisionQueue : [];

    const upcoming = [];
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || item.completedAt !== null || !isValidDateString(item.dueDate)) {
        continue;
      }
      if (item.dueDate > todayStr) {
        upcoming.push(Object.assign({}, item, { isOverdue: false, daysOverdue: 0 }));
      }
    }

    upcoming.sort(function (a, b) {
      const dateCmp = a.dueDate.localeCompare(b.dueDate);
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    return upcoming;
  }

  function completeRevisionItem(item, nowMs) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const ts = typeof nowMs === "number" ? nowMs : Date.now();
    return Object.assign({}, item, { completedAt: ts });
  }

  function snoozeRevisionItem(item, extraDays, referenceDate) {
    if (!item || typeof item !== "object") {
      return null;
    }
    const days = Math.max(1, Math.min(365, Math.round(Number(extraDays) || 1)));
    const refDate = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const todayStr = getLocalDateString(refDate);
    const baseDate = isValidDateString(item.dueDate) && item.dueDate > todayStr
      ? item.dueDate
      : todayStr;
    return Object.assign({}, item, {
      dueDate: addLocalDays(baseDate, days),
      intervalDays: days,
      completedAt: null,
    });
  }

  // ========================================================================
  // 5e. RFC-4180 CSV Export with Formula-Injection Neutralization
  // ========================================================================
  function formatLocalHHMM(timestampMs) {
    if (typeof timestampMs !== "number" || !Number.isFinite(timestampMs) || timestampMs < 0) {
      return "";
    }
    const d = new Date(timestampMs);
    return padTwoDigits(d.getHours()) + ":" + padTwoDigits(d.getMinutes());
  }

  function neutralizeCsvFormula(text) {
    const str = text === null || text === undefined ? "" : String(text);
    if (str.length === 0) {
      return "";
    }
    const first = str.charAt(0);
    if (first === "=" || first === "+" || first === "-" || first === "@" || first === "\t" || first === "\r") {
      return "'" + str;
    }
    return str;
  }

  function escapeCsvField(rawValue, options) {
    const opts = options || {};
    let str = rawValue === null || rawValue === undefined ? "" : String(rawValue);
    if (opts.sanitizeFormula) {
      str = neutralizeCsvFormula(str);
    }
    if (/[",\n\r]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function formatConfidenceLabel(rawConfidence) {
    const clean = normalizeConfidenceLevel(rawConfidence);
    return clean ? CONFIDENCE_LABELS[clean] || "" : "";
  }

  function syncTopicConfidenceFromSession(topics, session, nowMs) {
    const list = Array.isArray(topics) ? topics : [];
    if (!session || typeof session !== "object") {
      return { topics: list, updatedTopic: null, changed: false };
    }
    const topicId =
      typeof session.topicId === "string" ? session.topicId.trim() : "";
    const confidence = normalizeConfidenceLevel(session.confidence);
    if (topicId.length === 0 || confidence === null) {
      return { topics: list, updatedTopic: null, changed: false };
    }
    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();
    let updatedTopic = null;
    const nextTopics = list.map(function (topic) {
      if (topic && topic.id === topicId) {
        updatedTopic = Object.assign({}, topic, {
          lastConfidence: confidence,
          lastRevisedAt: ts,
          updatedAt: ts,
        });
        return updatedTopic;
      }
      return topic;
    });
    if (!updatedTopic) {
      return { topics: list, updatedTopic: null, changed: false };
    }
    return { topics: nextTopics, updatedTopic: updatedTopic, changed: true };
  }

  function sessionsToCsv(sessions) {
    const header = "date,start_time,end_time,subject,mode,source,duration_minutes,note,Clarity";
    const rows = [header];
    const list = Array.isArray(sessions) ? sessions.slice() : [];

    list.sort(function (a, b) {
      const dateCmp = String(a.date || "").localeCompare(String(b.date || ""));
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0);
    });

    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      if (!s || !isValidDateString(s.date)) {
        continue;
      }
      const durationSec = Math.max(0, Number(s.durationSeconds) || 0);
      const offline = isOfflineSession(s);
      let startMs = null;
      if (
        typeof s.startedAtOriginal === "number" &&
        Number.isFinite(s.startedAtOriginal) &&
        s.startedAtOriginal >= 0
      ) {
        startMs = s.startedAtOriginal;
      } else if (!offline && typeof s.createdAt === "number" && Number.isFinite(s.createdAt)) {
        startMs = Math.max(0, s.createdAt - durationSec * 1000);
      }
      const endMs = startMs !== null ? startMs + durationSec * 1000 : null;
      const durationMinutes = Math.round((durationSec / 60) * 100) / 100;

      const cols = [
        escapeCsvField(s.date),
        escapeCsvField(startMs !== null ? formatLocalHHMM(startMs) : ""),
        escapeCsvField(endMs !== null ? formatLocalHHMM(endMs) : ""),
        escapeCsvField(s.label || "", { sanitizeFormula: true }),
        escapeCsvField(normalizeSessionMode(s.mode) || "", { sanitizeFormula: true }),
        escapeCsvField(offline ? "offline" : "timed", { sanitizeFormula: true }),
        escapeCsvField(durationMinutes),
        escapeCsvField(normalizeSessionNote(s.note).trim(), { sanitizeFormula: true }),
        escapeCsvField(formatConfidenceLabel(s.confidence), { sanitizeFormula: true }),
      ];
      rows.push(cols.join(","));
    }

    return rows.join("\n");
  }

  function resolveCrossTabActiveSession(localActive, remoteActive) {
    if (localActive && (localActive.status === "running" || localActive.status === "paused")) {
      return localActive;
    }
    return normalizeActiveSession(remoteActive);
  }

  function isCrossTabSyncMessage(msg, ownSourceId) {
    if (!msg || typeof msg !== "object" || msg.type !== "sync") {
      return false;
    }
    if (typeof msg.sourceId !== "string" || msg.sourceId.length === 0) {
      return false;
    }
    return msg.sourceId !== ownSourceId;
  }

  // ========================================================================
  // 6. Backup Export, Validation, Migration & Duplicate-Free Merge
  // ========================================================================
  function buildBackupPayload(input) {
    const opts = input || {};
    const sessions = Array.isArray(opts.sessions) ? opts.sessions : [];
    const normalizedSessions = [];

    for (let i = 0; i < sessions.length; i += 1) {
      const result = normalizeSessionRecord(sessions[i], {
        crypto: opts.crypto,
        index: i,
      });
      if (result.valid) {
        normalizedSessions.push(result.session);
      }
    }

    const rawMocks = Array.isArray(opts.mockTests) ? opts.mockTests : [];
    const normalizedMocks = [];
    for (let i = 0; i < rawMocks.length; i += 1) {
      const res = normalizeMockTestRecord(rawMocks[i], { crypto: opts.crypto, index: i });
      if (res.valid) {
        normalizedMocks.push(res.mockTest);
      }
    }

    const rawRevisions = Array.isArray(opts.revisionQueue) ? opts.revisionQueue : [];
    const normalizedRevisions = [];
    for (let i = 0; i < rawRevisions.length; i += 1) {
      const res = normalizeRevisionItem(rawRevisions[i], { crypto: opts.crypto, index: i });
      if (res.valid) {
        normalizedRevisions.push(res.item);
      }
    }

    const normalizedTopics = normalizeTopics(opts.topics, { crypto: opts.crypto });
    const normalizedWeeklyReviews = normalizeWeeklyReviews(opts.weeklyReviews, {
      crypto: opts.crypto,
    });

    const goalMinutes = normalizeGoalMinutes(opts.goalMinutes).goalMinutes;
    const labels = normalizeLabels(opts.labels).labels;
    const exam = normalizeExam(opts.exam);
    const labelTargets = normalizeLabelTargets(opts.labelTargets, labels);
    const exportedAt =
      typeof opts.exportedAt === "string" && opts.exportedAt.length > 0
        ? opts.exportedAt
        : new Date().toISOString();

    return {
      version: BACKUP_VERSION,
      exportedAt: exportedAt,
      goalMinutes: goalMinutes,
      labels: labels.slice(),
      sessions: normalizedSessions,
      exam: exam,
      labelTargets: labelTargets,
      mockTests: normalizedMocks,
      revisionQueue: normalizedRevisions,
      planner: normalizePlanner(opts.planner),
      topics: normalizedTopics,
      weeklyReviews: normalizedWeeklyReviews,
      activePackId: normalizeActivePackId(opts.activePackId),
      activePackVersion: normalizeActivePackVersion(opts.activePackVersion),
      setupMode: normalizeSetupMode(opts.setupMode),
      setupCompletedAt: normalizeSetupCompletedAt(opts.setupCompletedAt),
      sequenceSteps: normalizeSequenceSteps(opts.sequenceSteps, labels, labels[0]),
      timerMode: normalizeTimerMode(opts.timerMode),
      countdownMinutes: normalizeCountdownMinutes(opts.countdownMinutes),
      lastStudyMode: normalizeSessionMode(opts.lastStudyMode) || DEFAULT_STUDY_MODE,
      audioPrefs: normalizeAudioPrefs(opts.audioPrefs),
      soundEnabled: normalizeSoundEnabled(opts.soundEnabled),
      keepAwake: normalizeKeepAwake(opts.keepAwake),
      theme: normalizeThemePreference(opts.theme),
    };
  }

  function validateAndMigrateBackup(parsed, options) {
    const opts = options || {};

    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, error: "Backup must be a JSON object." };
    }

    if (
      parsed.version !== undefined &&
      (typeof parsed.version !== "number" ||
        !Number.isInteger(parsed.version) ||
        parsed.version < 1 ||
        parsed.version > BACKUP_VERSION)
    ) {
      return {
        valid: false,
        error: "version must be an integer between 1 and " + BACKUP_VERSION + ".",
      };
    }

    if (
      typeof parsed.goalMinutes !== "number" ||
      !Number.isInteger(parsed.goalMinutes) ||
      parsed.goalMinutes < LIMITS.MIN_GOAL_MINUTES ||
      parsed.goalMinutes > LIMITS.MAX_GOAL_MINUTES
    ) {
      return {
        valid: false,
        error:
          "goalMinutes must be a whole number between " +
          LIMITS.MIN_GOAL_MINUTES +
          " and " +
          LIMITS.MAX_GOAL_MINUTES +
          ".",
      };
    }

    if (!Array.isArray(parsed.labels) || parsed.labels.length === 0) {
      return { valid: false, error: "labels must be a non-empty array." };
    }

    const cleanLabels = [];
    for (let i = 0; i < parsed.labels.length; i += 1) {
      const item = parsed.labels[i];
      if (typeof item !== "string" || item.trim().length === 0) {
        return { valid: false, error: "Every label must be a non-empty string." };
      }
      const trimmed = item.trim();
      if (!hasLabelCaseInsensitive(cleanLabels, trimmed)) {
        cleanLabels.push(trimmed);
      }
    }

    if (!Array.isArray(parsed.sessions)) {
      return { valid: false, error: "sessions must be an array." };
    }

    const cleanSessions = [];
    const sessionMeta = [];
    const seenIds = Object.create(null);
    let assignedIdCount = 0;

    for (let i = 0; i < parsed.sessions.length; i += 1) {
      const indexLabel = "Session #" + (i + 1);
      const result = normalizeSessionRecord(parsed.sessions[i], {
        crypto: opts.crypto,
        index: i,
      });

      if (!result.valid) {
        return { valid: false, error: indexLabel + " " + result.error };
      }

      if (result.hadOriginalId && seenIds[result.session.id]) {
        return { valid: false, error: "Duplicate session id: " + result.session.id };
      }

      seenIds[result.session.id] = true;
      if (!result.hadOriginalId) {
        assignedIdCount += 1;
      }

      cleanSessions.push(result.session);
      sessionMeta.push({
        hadOriginalId: result.hadOriginalId,
        hasExplicitCreatedAt: result.hasExplicitCreatedAt,
        fingerprint: result.fingerprint,
      });
    }

    const hasExamField = parsed.exam !== undefined && parsed.exam !== null;
    let cleanExam = null;
    if (hasExamField) {
      if (typeof parsed.exam !== "object" || Array.isArray(parsed.exam)) {
        return { valid: false, error: "exam must be an object or null." };
      }
      cleanExam = normalizeExam(parsed.exam);
    }

    const hasLabelTargetsField = parsed.labelTargets !== undefined && parsed.labelTargets !== null;
    let cleanLabelTargets = {};
    if (hasLabelTargetsField) {
      if (typeof parsed.labelTargets !== "object" || Array.isArray(parsed.labelTargets)) {
        return { valid: false, error: "labelTargets must be an object." };
      }
      cleanLabelTargets = normalizeLabelTargets(parsed.labelTargets, cleanLabels);
    }

    // Optional v4 collections (absent in v1–v3 backups)
    const hasMockTestsField = parsed.mockTests !== undefined && parsed.mockTests !== null;
    const cleanMockTests = [];
    if (hasMockTestsField) {
      if (!Array.isArray(parsed.mockTests)) {
        return { valid: false, error: "mockTests must be an array." };
      }
      const seenMockIds = Object.create(null);
      for (let i = 0; i < parsed.mockTests.length; i += 1) {
        const res = normalizeMockTestRecord(parsed.mockTests[i], { crypto: opts.crypto, index: i });
        if (!res.valid) {
          return { valid: false, error: "Mock test #" + (i + 1) + " " + res.error };
        }
        if (res.hadOriginalId && seenMockIds[res.mockTest.id]) {
          return { valid: false, error: "Duplicate mock test id: " + res.mockTest.id };
        }
        seenMockIds[res.mockTest.id] = true;
        cleanMockTests.push(res.mockTest);
      }
    }

    const hasRevisionQueueField = parsed.revisionQueue !== undefined && parsed.revisionQueue !== null;
    const cleanRevisionQueue = [];
    if (hasRevisionQueueField) {
      if (!Array.isArray(parsed.revisionQueue)) {
        return { valid: false, error: "revisionQueue must be an array." };
      }
      const seenRevIds = Object.create(null);
      for (let i = 0; i < parsed.revisionQueue.length; i += 1) {
        const res = normalizeRevisionItem(parsed.revisionQueue[i], { crypto: opts.crypto, index: i });
        if (!res.valid) {
          return { valid: false, error: "Revision item #" + (i + 1) + " " + res.error };
        }
        if (res.hadOriginalId && seenRevIds[res.item.id]) {
          return { valid: false, error: "Duplicate revision item id: " + res.item.id };
        }
        seenRevIds[res.item.id] = true;
        cleanRevisionQueue.push(res.item);
      }
    }

    // Optional v4 preference & workflow fields (absent in older v1–v4 backups)
    const hasSequenceStepsField =
      parsed.sequenceSteps !== undefined && parsed.sequenceSteps !== null;
    let cleanSequenceSteps = null;
    if (hasSequenceStepsField) {
      if (!Array.isArray(parsed.sequenceSteps)) {
        return { valid: false, error: "sequenceSteps must be an array." };
      }
      cleanSequenceSteps = normalizeSequenceSteps(
        parsed.sequenceSteps,
        cleanLabels,
        cleanLabels[0]
      );
    }

    const hasTimerModeField = parsed.timerMode !== undefined && parsed.timerMode !== null;
    let cleanTimerMode = null;
    if (hasTimerModeField) {
      if (
        typeof parsed.timerMode !== "string" ||
        VALID_TIMER_MODES.indexOf(parsed.timerMode.trim().toLowerCase()) === -1
      ) {
        return { valid: false, error: "timerMode must be stopwatch, countdown, or sequence." };
      }
      cleanTimerMode = normalizeTimerMode(parsed.timerMode);
    }

    const hasCountdownMinutesField =
      parsed.countdownMinutes !== undefined && parsed.countdownMinutes !== null;
    let cleanCountdownMinutes = null;
    if (hasCountdownMinutesField) {
      if (
        typeof parsed.countdownMinutes !== "number" ||
        !Number.isInteger(parsed.countdownMinutes) ||
        parsed.countdownMinutes < LIMITS.MIN_BLOCK_MINUTES ||
        parsed.countdownMinutes > LIMITS.MAX_BLOCK_MINUTES
      ) {
        return {
          valid: false,
          error:
            "countdownMinutes must be a whole number between " +
            LIMITS.MIN_BLOCK_MINUTES +
            " and " +
            LIMITS.MAX_BLOCK_MINUTES +
            ".",
        };
      }
      cleanCountdownMinutes = parsed.countdownMinutes;
    }

    const hasLastStudyModeField =
      parsed.lastStudyMode !== undefined && parsed.lastStudyMode !== null;
    let cleanLastStudyMode = null;
    if (hasLastStudyModeField) {
      const normalizedLastMode = normalizeSessionMode(parsed.lastStudyMode);
      if (!normalizedLastMode) {
        return { valid: false, error: "lastStudyMode must be learn, revise, or practice." };
      }
      cleanLastStudyMode = normalizedLastMode;
    }

    const hasAudioPrefsField = parsed.audioPrefs !== undefined && parsed.audioPrefs !== null;
    let cleanAudioPrefs = null;
    if (hasAudioPrefsField) {
      if (typeof parsed.audioPrefs !== "object" || Array.isArray(parsed.audioPrefs)) {
        return { valid: false, error: "audioPrefs must be an object." };
      }
      cleanAudioPrefs = normalizeAudioPrefs(parsed.audioPrefs);
    }

    const hasSoundEnabledField =
      parsed.soundEnabled !== undefined && parsed.soundEnabled !== null;
    let cleanSoundEnabled = null;
    if (hasSoundEnabledField) {
      if (typeof parsed.soundEnabled !== "boolean") {
        return { valid: false, error: "soundEnabled must be a boolean." };
      }
      cleanSoundEnabled = parsed.soundEnabled;
    }

    const hasKeepAwakeField = parsed.keepAwake !== undefined && parsed.keepAwake !== null;
    let cleanKeepAwake = null;
    if (hasKeepAwakeField) {
      if (typeof parsed.keepAwake !== "boolean") {
        return { valid: false, error: "keepAwake must be a boolean." };
      }
      cleanKeepAwake = parsed.keepAwake;
    }

    const hasThemeField = parsed.theme !== undefined && parsed.theme !== null;
    let cleanTheme = null;
    if (hasThemeField) {
      if (
        parsed.theme !== "light" &&
        parsed.theme !== "dark" &&
        parsed.theme !== "system"
      ) {
        return { valid: false, error: "theme must be light, dark, or system." };
      }
      cleanTheme = parsed.theme;
    }

    // Optional v5 collections & setup fields (absent in v1–v4 backups)
    const hasTopicsField = parsed.topics !== undefined && parsed.topics !== null;
    let cleanTopics = [];
    if (hasTopicsField) {
      if (!Array.isArray(parsed.topics)) {
        return { valid: false, error: "topics must be an array." };
      }
      const seenTopicIds = Object.create(null);
      for (let i = 0; i < parsed.topics.length; i += 1) {
        const rawTopic = parsed.topics[i];
        const topic = normalizeTopic(rawTopic, { crypto: opts.crypto, index: i });
        if (!topic) {
          return { valid: false, error: "Topic #" + (i + 1) + " is invalid." };
        }
        const hadOriginalTopicId =
          rawTopic && typeof rawTopic.id === "string" && rawTopic.id.trim().length > 0;
        if (hadOriginalTopicId && seenTopicIds[topic.id]) {
          return { valid: false, error: "Duplicate topic id: " + topic.id };
        }
        seenTopicIds[topic.id] = true;
        cleanTopics.push(topic);
      }
    }

    const hasWeeklyReviewsField =
      parsed.weeklyReviews !== undefined && parsed.weeklyReviews !== null;
    let cleanWeeklyReviews = [];
    if (hasWeeklyReviewsField) {
      if (!Array.isArray(parsed.weeklyReviews)) {
        return { valid: false, error: "weeklyReviews must be an array." };
      }
      const seenWeeks = Object.create(null);
      for (let i = 0; i < parsed.weeklyReviews.length; i += 1) {
        const review = normalizeWeeklyReview(parsed.weeklyReviews[i], {
          crypto: opts.crypto,
          index: i,
        });
        if (!review) {
          return { valid: false, error: "Weekly review #" + (i + 1) + " is invalid." };
        }
        if (seenWeeks[review.weekStart]) {
          return { valid: false, error: "Duplicate weekly review weekStart: " + review.weekStart };
        }
        seenWeeks[review.weekStart] = true;
        cleanWeeklyReviews.push(review);
      }
    }

    const hasActivePackIdField =
      parsed.activePackId !== undefined && parsed.activePackId !== null;
    let cleanActivePackId = null;
    if (hasActivePackIdField) {
      if (typeof parsed.activePackId !== "string") {
        return { valid: false, error: "activePackId must be a string." };
      }
      cleanActivePackId = normalizeActivePackId(parsed.activePackId);
    }

    const hasActivePackVersionField =
      parsed.activePackVersion !== undefined && parsed.activePackVersion !== null;
    let cleanActivePackVersion = null;
    if (hasActivePackVersionField) {
      cleanActivePackVersion = normalizeActivePackVersion(parsed.activePackVersion);
      if (cleanActivePackVersion === null) {
        return { valid: false, error: "activePackVersion must be a positive integer." };
      }
    }

    const hasSetupModeField = parsed.setupMode !== undefined && parsed.setupMode !== null;
    let cleanSetupMode = null;
    if (hasSetupModeField) {
      cleanSetupMode = normalizeSetupMode(parsed.setupMode);
      if (cleanSetupMode === null) {
        return { valid: false, error: "setupMode must be pack, custom, or own_plan." };
      }
    }

    const hasSetupCompletedAtField =
      parsed.setupCompletedAt !== undefined && parsed.setupCompletedAt !== null;
    let cleanSetupCompletedAt = null;
    if (hasSetupCompletedAtField) {
      cleanSetupCompletedAt = normalizeSetupCompletedAt(parsed.setupCompletedAt);
      if (cleanSetupCompletedAt === null) {
        return { valid: false, error: "setupCompletedAt must be a valid date string." };
      }
    }

    return {
      valid: true,
      data: {
        version: parsed.version !== undefined ? parsed.version : 1,
        goalMinutes: parsed.goalMinutes,
        labels: cleanLabels,
        sessions: cleanSessions,
        exam: cleanExam,
        labelTargets: cleanLabelTargets,
        mockTests: cleanMockTests,
        revisionQueue: cleanRevisionQueue,
        planner: normalizePlanner(parsed.planner),
        topics: cleanTopics,
        weeklyReviews: cleanWeeklyReviews,
        activePackId: cleanActivePackId,
        activePackVersion: cleanActivePackVersion,
        setupMode: cleanSetupMode,
        setupCompletedAt: cleanSetupCompletedAt,
        sequenceSteps: cleanSequenceSteps,
        timerMode: cleanTimerMode,
        countdownMinutes: cleanCountdownMinutes,
        lastStudyMode: cleanLastStudyMode,
        audioPrefs: cleanAudioPrefs,
        soundEnabled: cleanSoundEnabled,
        keepAwake: cleanKeepAwake,
        theme: cleanTheme,
      },
      hasExam: hasExamField && cleanExam !== null,
      hasLabelTargets: hasLabelTargetsField,
      hasMockTests: hasMockTestsField,
      hasRevisionQueue: hasRevisionQueueField,
      hasTopics: hasTopicsField,
      hasWeeklyReviews: hasWeeklyReviewsField,
      hasActivePackId: hasActivePackIdField,
      hasActivePackVersion: hasActivePackVersionField,
      hasSetupMode: hasSetupModeField,
      hasSetupCompletedAt: hasSetupCompletedAtField,
      hasSequenceSteps: hasSequenceStepsField,
      hasTimerMode: hasTimerModeField,
      hasCountdownMinutes: hasCountdownMinutesField,
      hasLastStudyMode: hasLastStudyModeField,
      hasAudioPrefs: hasAudioPrefsField,
      hasSoundEnabled: hasSoundEnabledField,
      hasKeepAwake: hasKeepAwakeField,
      hasTheme: hasThemeField,
      sessionMeta: sessionMeta,
      assignedIdCount: assignedIdCount,
    };
  }

  function mergeLabels(existingLabels, incomingLabels) {
    const merged = [];

    if (Array.isArray(existingLabels)) {
      for (let i = 0; i < existingLabels.length; i += 1) {
        const trimmed = typeof existingLabels[i] === "string" ? existingLabels[i].trim() : "";
        if (trimmed.length > 0 && !hasLabelCaseInsensitive(merged, trimmed)) {
          merged.push(trimmed);
        }
      }
    }

    if (Array.isArray(incomingLabels)) {
      for (let i = 0; i < incomingLabels.length; i += 1) {
        const trimmed = typeof incomingLabels[i] === "string" ? incomingLabels[i].trim() : "";
        if (trimmed.length > 0 && !hasLabelCaseInsensitive(merged, trimmed)) {
          merged.push(trimmed);
        }
      }
    }

    return merged.length > 0 ? merged : DEFAULT_LABELS.slice();
  }

  // Merge incoming sessions into existing sessions without wiping existing data
  // and without introducing duplicates (by id, and by deterministic composite key
  // for legacy sessions missing an id).
  function mergeSessions(existingSessions, incomingSessions, incomingMeta) {
    const merged = [];
    const seenIds = Object.create(null);
    const seenFingerprints = Object.create(null);

    const existingList = Array.isArray(existingSessions) ? existingSessions : [];
    for (let i = 0; i < existingList.length; i += 1) {
      const session = existingList[i];
      if (!session || typeof session.id !== "string") {
        continue;
      }
      if (seenIds[session.id]) {
        continue;
      }
      seenIds[session.id] = true;
      seenFingerprints[getSessionFingerprint(session)] = true;
      merged.push(session);
    }

    const incomingList = Array.isArray(incomingSessions) ? incomingSessions : [];
    let addedCount = 0;
    let skippedDuplicateCount = 0;

    for (let i = 0; i < incomingList.length; i += 1) {
      const session = incomingList[i];
      const meta =
        Array.isArray(incomingMeta) && incomingMeta[i]
          ? incomingMeta[i]
          : { hadOriginalId: true, fingerprint: getSessionFingerprint(session) };

      const fingerprint = meta.fingerprint || getSessionFingerprint(session);

      if (seenIds[session.id]) {
        skippedDuplicateCount += 1;
        continue;
      }

      if (!meta.hadOriginalId && seenFingerprints[fingerprint]) {
        skippedDuplicateCount += 1;
        continue;
      }

      seenIds[session.id] = true;
      seenFingerprints[fingerprint] = true;
      merged.push(session);
      addedCount += 1;
    }

    return {
      sessions: merged,
      addedCount: addedCount,
      skippedDuplicateCount: skippedDuplicateCount,
    };
  }

  function mergeById(existingList, incomingList) {
    const merged = [];
    const seen = Object.create(null);
    const existing = Array.isArray(existingList) ? existingList : [];
    const incoming = Array.isArray(incomingList) ? incomingList : [];
    let addedCount = 0;

    for (let i = 0; i < existing.length; i += 1) {
      const item = existing[i];
      if (!item || typeof item.id !== "string" || seen[item.id]) {
        continue;
      }
      seen[item.id] = true;
      merged.push(item);
    }
    for (let i = 0; i < incoming.length; i += 1) {
      const item = incoming[i];
      if (!item || typeof item.id !== "string" || seen[item.id]) {
        continue;
      }
      seen[item.id] = true;
      merged.push(item);
      addedCount += 1;
    }

    return { items: merged, addedCount: addedCount };
  }

  function mergeByUpdatedAt(existingList, incomingList, keyField) {
    const mergedMap = Object.create(null);
    const orderedKeys = [];
    const existing = Array.isArray(existingList) ? existingList : [];
    const incoming = Array.isArray(incomingList) ? incomingList : [];
    let addedCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < existing.length; i += 1) {
      const item = existing[i];
      if (!item || typeof item[keyField] !== "string" || item[keyField].length === 0) {
        continue;
      }
      const key = item[keyField];
      if (!mergedMap[key]) {
        orderedKeys.push(key);
        mergedMap[key] = item;
      } else {
        const prevTs = typeof mergedMap[key].updatedAt === "number" ? mergedMap[key].updatedAt : 0;
        const currTs = typeof item.updatedAt === "number" ? item.updatedAt : 0;
        if (currTs > prevTs) {
          mergedMap[key] = item;
        }
      }
    }

    for (let i = 0; i < incoming.length; i += 1) {
      const item = incoming[i];
      if (!item || typeof item[keyField] !== "string" || item[keyField].length === 0) {
        continue;
      }
      const key = item[keyField];
      if (!mergedMap[key]) {
        orderedKeys.push(key);
        mergedMap[key] = item;
        addedCount += 1;
      } else {
        const prevTs = typeof mergedMap[key].updatedAt === "number" ? mergedMap[key].updatedAt : 0;
        const currTs = typeof item.updatedAt === "number" ? item.updatedAt : 0;
        if (currTs > prevTs) {
          mergedMap[key] = item;
          updatedCount += 1;
        }
      }
    }

    const items = orderedKeys.map(function (key) {
      return mergedMap[key];
    });
    return { items: items, addedCount: addedCount, updatedCount: updatedCount };
  }

  // Has the student set anything on this topic, or is it as the syllabus came?
  function isTopicSetByHand(topic) {
    return (
      topic.status !== DEFAULT_TOPIC_STATUS || topic.hidden === true || Boolean(topic.targetMinutes)
    );
  }

  // True on a new install, also after starting the map, as long as nothing was studied,
  // planned or changed. A backup then takes over instead of being added to it.
  function isNewInstall(current, importedData) {
    const lists = [
      current.sessions,
      current.mockTests,
      current.revisionQueue,
      current.planner ? current.planner.items : [],
      current.planner && current.planner.news ? current.planner.news.days : [],
    ];
    const isUsed = lists.some(function (list) {
      return Array.isArray(list) && list.length > 0;
    });
    if (isUsed || current.activeSession) {
      return false;
    }
    const labels = Array.isArray(current.labels) ? current.labels : [];
    const topics = Array.isArray(current.topics) ? current.topics : [];
    if (topics.length === 0) {
      return (
        labels.join() === DEFAULT_LABELS.join() &&
        Object.keys(current.labelTargets || {}).length === 0
      );
    }
    return (
      importedData.topics.length > 0 &&
      topics.every(function (topic) {
        return topic.packTopicKey && topic.updatedAt === topic.createdAt && !isTopicSetByHand(topic);
      }) &&
      labels.every(function (label) {
        return (
          label === DEFAULT_LABELS[0] ||
          topics.some(function (topic) {
            return topic.subject === label;
          })
        );
      })
    );
  }

  // The same topic has another id on every device. Finds the pairs: { idInBackup: idHere }.
  function matchTopicIds(currentTopics, importedTopics) {
    const hereByKey = Object.create(null);
    const hereByName = Object.create(null);
    const hereIds = Object.create(null);
    const getName = function (topic) {
      return topic.subject.toLowerCase() + "|" + topic.name.toLowerCase();
    };
    currentTopics.forEach(function (topic) {
      hereIds[topic.id] = true;
      hereByName[getName(topic)] = topic.id;
      if (topic.packTopicKey) {
        hereByKey[topic.packTopicKey] = topic.id;
      }
    });
    const idMap = Object.create(null);
    importedTopics.forEach(function (topic) {
      const match = hereByKey[topic.packTopicKey] || hereByName[getName(topic)];
      if (match && !hereIds[topic.id]) {
        idMap[topic.id] = match;
      }
    });
    return idMap;
  }

  // Copies saved data with other topic ids, wherever they are kept.
  function replaceTopicIds(value, idMap) {
    if (Array.isArray(value)) {
      return value.map(function (item) {
        return replaceTopicIds(item, idMap);
      });
    }
    if (!value || typeof value !== "object") {
      return value;
    }
    const copy = {};
    Object.keys(value).forEach(function (key) {
      if (key === "topicId") {
        copy[key] = idMap[value[key]] || value[key];
      } else if (key === "weakTopicIds" && Array.isArray(value[key])) {
        copy[key] = value[key].map(function (id) {
          return idMap[id] || id;
        });
      } else {
        copy[key] = replaceTopicIds(value[key], idMap);
      }
    });
    return copy;
  }

  function mergeImportedBackup(currentState, validationResult) {
    let current = currentState || {};
    let importedData = validationResult.data;
    if (isNewInstall(current, importedData)) {
      current = Object.assign({}, current, { labels: [], topics: [], labelTargets: {} });
    }
    const currentTopics = Array.isArray(current.topics) ? current.topics : [];
    const idMap = matchTopicIds(currentTopics, importedData.topics);
    if (Object.keys(idMap).length > 0) {
      importedData = replaceTopicIds(importedData, idMap);
      importedData.topics = importedData.topics.map(function (topic) {
        return idMap[topic.id] ? Object.assign({}, topic, { id: idMap[topic.id] }) : topic;
      });
      // A topic nobody touched here takes what the backup says about it.
      const joined = Object.create(null);
      importedData.topics.forEach(function (topic) {
        joined[topic.id] = topic;
      });
      const isJoined = Object.create(null);
      Object.keys(idMap).forEach(function (id) {
        isJoined[idMap[id]] = true;
      });
      current = Object.assign({}, current, {
        topics: currentTopics.map(function (topic) {
          return isJoined[topic.id] && !isTopicSetByHand(topic) ? joined[topic.id] : topic;
        }),
      });
    }
    const sessionMerge = mergeSessions(
      current.sessions,
      importedData.sessions,
      validationResult.sessionMeta
    );
    const mergedLabels = mergeLabels(current.labels, importedData.labels);
    const mergedExam = validationResult.hasExam
      ? importedData.exam
      : normalizeExam(current.exam);
    const existingTargets = normalizeLabelTargets(current.labelTargets, mergedLabels);
    const incomingTargets = validationResult.hasLabelTargets
      ? normalizeLabelTargets(importedData.labelTargets, mergedLabels)
      : {};
    const mergedLabelTargets = Object.assign({}, existingTargets, incomingTargets);

    const mockMerge = validationResult.hasMockTests
      ? mergeById(current.mockTests, importedData.mockTests)
      : { items: Array.isArray(current.mockTests) ? current.mockTests.slice() : [], addedCount: 0 };
    const revMerge = validationResult.hasRevisionQueue
      ? mergeById(current.revisionQueue, importedData.revisionQueue)
      : { items: Array.isArray(current.revisionQueue) ? current.revisionQueue.slice() : [], addedCount: 0 };

    const topicsMerge = validationResult.hasTopics
      ? mergeByUpdatedAt(current.topics, importedData.topics, "id")
      : {
          items: Array.isArray(current.topics) ? current.topics.slice() : [],
          addedCount: 0,
          updatedCount: 0,
        };
    const weeklyReviewsMerge = validationResult.hasWeeklyReviews
      ? mergeByUpdatedAt(current.weeklyReviews, importedData.weeklyReviews, "weekStart")
      : {
          items: Array.isArray(current.weeklyReviews) ? current.weeklyReviews.slice() : [],
          addedCount: 0,
          updatedCount: 0,
        };

    const mergedActivePackId = validationResult.hasActivePackId
      ? normalizeActivePackId(importedData.activePackId)
      : normalizeActivePackId(current.activePackId);
    const mergedActivePackVersion = validationResult.hasActivePackVersion
      ? normalizeActivePackVersion(importedData.activePackVersion)
      : normalizeActivePackVersion(current.activePackVersion);
    const mergedSetupMode = validationResult.hasSetupMode
      ? normalizeSetupMode(importedData.setupMode)
      : normalizeSetupMode(current.setupMode);
    const mergedSetupCompletedAt = validationResult.hasSetupCompletedAt
      ? normalizeSetupCompletedAt(importedData.setupCompletedAt)
      : normalizeSetupCompletedAt(current.setupCompletedAt);

    const mergedSequenceSteps = validationResult.hasSequenceSteps
      ? normalizeSequenceSteps(importedData.sequenceSteps, mergedLabels, mergedLabels[0])
      : normalizeSequenceSteps(current.sequenceSteps, mergedLabels, mergedLabels[0]);
    const mergedTimerMode = validationResult.hasTimerMode
      ? normalizeTimerMode(importedData.timerMode)
      : normalizeTimerMode(current.timerMode);
    const mergedCountdownMinutes = validationResult.hasCountdownMinutes
      ? normalizeCountdownMinutes(importedData.countdownMinutes)
      : normalizeCountdownMinutes(current.countdownMinutes);
    const mergedLastStudyMode = validationResult.hasLastStudyMode
      ? normalizeSessionMode(importedData.lastStudyMode) || DEFAULT_STUDY_MODE
      : normalizeSessionMode(current.lastStudyMode) || DEFAULT_STUDY_MODE;
    const mergedAudioPrefs = validationResult.hasAudioPrefs
      ? normalizeAudioPrefs(importedData.audioPrefs)
      : normalizeAudioPrefs(current.audioPrefs);
    const mergedSoundEnabled = validationResult.hasSoundEnabled
      ? normalizeSoundEnabled(importedData.soundEnabled)
      : normalizeSoundEnabled(current.soundEnabled);
    const mergedKeepAwake = validationResult.hasKeepAwake
      ? normalizeKeepAwake(importedData.keepAwake)
      : normalizeKeepAwake(current.keepAwake);
    const mergedTheme = validationResult.hasTheme
      ? normalizeThemePreference(importedData.theme)
      : normalizeThemePreference(current.theme);

    return {
      goalMinutes: importedData.goalMinutes,
      labels: mergedLabels,
      sessions: sessionMerge.sessions,
      exam: mergedExam,
      labelTargets: mergedLabelTargets,
      mockTests: mockMerge.items,
      revisionQueue: revMerge.items,
      planner: mergePlanners(current.planner, importedData.planner),
      topics: topicsMerge.items,
      weeklyReviews: weeklyReviewsMerge.items,
      activePackId: mergedActivePackId,
      activePackVersion: mergedActivePackVersion,
      setupMode: mergedSetupMode,
      setupCompletedAt: mergedSetupCompletedAt,
      sequenceSteps: mergedSequenceSteps,
      timerMode: mergedTimerMode,
      countdownMinutes: mergedCountdownMinutes,
      lastStudyMode: mergedLastStudyMode,
      audioPrefs: mergedAudioPrefs,
      soundEnabled: mergedSoundEnabled,
      keepAwake: mergedKeepAwake,
      theme: mergedTheme,
      addedCount: sessionMerge.addedCount,
      addedMocksCount: mockMerge.addedCount,
      addedRevisionsCount: revMerge.addedCount,
      addedTopicsCount: topicsMerge.addedCount,
      updatedTopicsCount: topicsMerge.updatedCount,
      addedWeeklyReviewsCount: weeklyReviewsMerge.addedCount,
      updatedWeeklyReviewsCount: weeklyReviewsMerge.updatedCount,
      skippedDuplicateCount: sessionMerge.skippedDuplicateCount,
      importedTotalCount: importedData.sessions.length,
    };
  }

  // ========================================================================
  // Sequence Mode Helpers (Study / Break step builder & transition engine)
  // ========================================================================
  function createSequenceStepId(prefix, index) {
    return (prefix || "step") + "-" + String(index) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function buildSequencePreset(presetId, defaultLabel) {
    const label = typeof defaultLabel === "string" && defaultLabel.trim() ? defaultLabel.trim() : DEFAULT_LABELS[0];
    let preset = SEQUENCE_PRESETS[2]; // Default: 50/10 × 2
    for (let i = 0; i < SEQUENCE_PRESETS.length; i += 1) {
      if (SEQUENCE_PRESETS[i].id === presetId) {
        preset = SEQUENCE_PRESETS[i];
        break;
      }
    }
    const steps = [];
    for (let r = 0; r < preset.rounds; r += 1) {
      steps.push({
        id: "seq-s-" + preset.id + "-" + r,
        type: "study",
        minutes: preset.studyMinutes,
        label: label,
      });
      if (r < preset.rounds - 1 && preset.breakMinutes > 0) {
        steps.push({
          id: "seq-b-" + preset.id + "-" + r,
          type: "break",
          minutes: preset.breakMinutes,
        });
      }
    }
    return steps;
  }

  function normalizeSequenceStep(rawStep, validLabels, fallbackLabel, index) {
    if (!rawStep || typeof rawStep !== "object") {
      return null;
    }
    const rawType = typeof rawStep.type === "string" ? rawStep.type.trim().toLowerCase() : "study";
    const type = rawType === "break" ? "break" : "study";
    const rawMins = Number(rawStep.minutes);
    const defaultMins = type === "break" ? 5 : 25;
    const minutes = Number.isFinite(rawMins)
      ? Math.max(1, Math.min(240, Math.round(rawMins)))
      : defaultMins;
    const id =
      typeof rawStep.id === "string" && rawStep.id.trim().length > 0
        ? rawStep.id.trim().slice(0, 64)
        : createSequenceStepId(type, index || 0);

    if (type === "break") {
      return { id: id, type: "break", minutes: minutes };
    }

    const hasValidLabels = Array.isArray(validLabels) && validLabels.length > 0;
    const safeFallback =
      typeof fallbackLabel === "string" && fallbackLabel.trim().length > 0
        ? fallbackLabel.trim()
        : hasValidLabels
          ? validLabels[0]
          : DEFAULT_LABELS[0];
    let resolvedLabel = safeFallback;
    if (typeof rawStep.label === "string" && rawStep.label.trim().length > 0) {
      const candidate = rawStep.label.trim();
      if (hasValidLabels) {
        const found = validLabels.find(function (l) {
          return l.toLowerCase() === candidate.toLowerCase();
        });
        resolvedLabel = found || safeFallback;
      } else {
        resolvedLabel = candidate.slice(0, 40);
      }
    }
    const step = {
      id: id,
      type: "study",
      minutes: minutes,
      label: resolvedLabel,
    };
    const note = normalizeSessionNote(rawStep.note);
    if (note.length > 0) {
      step.note = note;
    }
    if (typeof rawStep.topicId === "string" && rawStep.topicId.trim().length > 0) {
      step.topicId = rawStep.topicId.trim();
    }
    return step;
  }

  function normalizeSequenceSteps(rawSteps, validLabels, fallbackLabel) {
    const hasValidLabels = Array.isArray(validLabels) && validLabels.length > 0;
    const safeFallback =
      typeof fallbackLabel === "string" && fallbackLabel.trim().length > 0
        ? fallbackLabel.trim()
        : hasValidLabels
          ? validLabels[0]
          : DEFAULT_LABELS[0];

    if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
      return buildSequencePreset("50-10-2", safeFallback);
    }

    const normalized = [];
    for (let i = 0; i < rawSteps.length && normalized.length < MAX_SEQUENCE_STEPS; i += 1) {
      const step = normalizeSequenceStep(rawSteps[i], validLabels, safeFallback, i);
      if (step) {
        normalized.push(step);
      }
    }
    return normalized.length > 0 ? normalized : buildSequencePreset("50-10-2", safeFallback);
  }

  // One tap on + or −: five minutes at a time, single minutes below five.
  function nudgeMinutes(minutes, direction) {
    if (direction > 0) {
      return minutes < 5 ? minutes + 1 : Math.min(240, (Math.floor(minutes / 5) + 1) * 5);
    }
    return minutes <= 5 ? Math.max(1, minutes - 1) : (Math.ceil(minutes / 5) - 1) * 5;
  }

  // Adds a study round like the last one, with a break before it.
  function isStudyStep(step) {
    return step.type === "study";
  }

  function getLastStep(steps, type) {
    return steps
      .filter(function (step) {
        return step.type === type;
      })
      .pop();
  }

  function createStudyStep(steps, fallbackLabel) {
    return Object.assign({ minutes: 25, label: fallbackLabel }, getLastStep(steps, "study"), {
      id: createSequenceStepId("study", steps.length),
      type: "study",
    });
  }

  function createBreakStep(steps, minutes) {
    const last = getLastStep(steps, "break");
    const study = getLastStep(steps, "study");
    const usual = last ? last.minutes : study && study.minutes >= 45 ? 10 : 5;
    return { id: createSequenceStepId("break", steps.length), type: "break", minutes: minutes || usual };
  }

  // Another round like the last one. A plan made without breaks stays without them.
  function addSequenceRound(steps, fallbackLabel) {
    const next = steps.slice();
    const hasNoBreaks = steps.filter(isStudyStep).length > 1 && !getLastStep(steps, "break");
    if (next.length > 0 && isStudyStep(next[next.length - 1]) && !hasNoBreaks) {
      next.push(createBreakStep(steps));
    }
    next.push(createStudyStep(steps, fallbackLabel));
    return next.length > MAX_SEQUENCE_STEPS ? steps.slice() : next;
  }

  // One new block after the given one (or at the end): a break after study, study after a break.
  function addSequenceBlock(steps, index, fallbackLabel) {
    if (steps.length >= MAX_SEQUENCE_STEPS) {
      return { steps: steps.slice(), block: null };
    }
    const at = index >= 0 && index < steps.length ? index : steps.length - 1;
    const before = steps.slice(0, at + 1);
    const after = steps.slice(at + 1);
    const wantsBreak = isStudyStep(steps[at]) && !(after[0] && after[0].type === "break");
    const block = wantsBreak ? createBreakStep(steps) : createStudyStep(before, fallbackLabel);
    return { steps: before.concat(block, after), block: block };
  }

  function setSequenceRounds(steps, count, fallbackLabel) {
    let next = steps.slice();
    while (next.filter(isStudyStep).length > Math.max(1, count)) {
      next.splice(next.lastIndexOf(getLastStep(next, "study")));
      while (next[next.length - 1].type === "break") {
        next.pop();
      }
    }
    while (next.filter(isStudyStep).length < count) {
      const longer = addSequenceRound(next, fallbackLabel);
      if (longer.length === next.length) {
        break;
      }
      next = longer;
    }
    return next;
  }

  // Sets every break. Zero takes them out; from zero they come back between rounds.
  function setSequenceBreaks(steps, minutes) {
    if (minutes === 0) {
      return steps.filter(isStudyStep);
    }
    if (getLastStep(steps, "break")) {
      return steps.map(function (step) {
        return isStudyStep(step) ? step : Object.assign({}, step, { minutes: minutes });
      });
    }
    const next = [];
    steps.forEach(function (step, index) {
      if (index > 0 && steps.length + index <= MAX_SEQUENCE_STEPS) {
        next.push(createBreakStep(next, minutes));
      }
      next.push(step);
    });
    return next;
  }

  function setSequenceStepType(steps, index, type, fallbackLabel) {
    const step = steps[index];
    if (!step || step.type === type || (type === "break" && steps.filter(isStudyStep).length < 2)) {
      return steps.slice();
    }
    const next = steps.slice();
    next[index] =
      type === "break"
        ? { id: step.id, type: "break", minutes: step.minutes }
        : Object.assign(createStudyStep(steps.slice(0, index), fallbackLabel), { id: step.id, minutes: step.minutes });
    return next;
  }

  function removeSequenceStep(steps, index) {
    const step = steps[index];
    const studyCount = steps.filter(function (item) {
      return item.type === "study";
    }).length;
    if (!step || (step.type === "study" && studyCount <= 1)) {
      return steps.slice();
    }
    const next = steps.slice();
    if (step.type === "break") {
      next.splice(index, 1);
    } else if (next[index + 1] && next[index + 1].type === "break") {
      next.splice(index, 2);
    } else if (next[index - 1] && next[index - 1].type === "break") {
      next.splice(index - 1, 2);
    } else {
      next.splice(index, 1);
    }
    return next;
  }

  // Index of the study round before or after this one, or -1.
  function findNeighbourRound(steps, index, direction) {
    for (let i = index + direction; steps[index] && i >= 0 && i < steps.length; i += direction) {
      if (steps[i].type === steps[index].type) {
        return i;
      }
    }
    return -1;
  }

  function reorderSequenceSteps(steps, fromIndex, toIndex) {
    if (!Array.isArray(steps)) {
      return [];
    }
    if (
      fromIndex < 0 ||
      fromIndex >= steps.length ||
      toIndex < 0 ||
      toIndex >= steps.length ||
      fromIndex === toIndex
    ) {
      return steps.slice();
    }
    const copy = steps.slice();
    const moved = copy.splice(fromIndex, 1)[0];
    copy.splice(toIndex, 0, moved);
    return copy;
  }

  function getSequenceStepSummary(steps, currentIndex) {
    if (!Array.isArray(steps) || steps.length === 0) {
      return null;
    }
    const idx = Math.max(0, Math.min(steps.length - 1, Math.floor(Number(currentIndex) || 0)));
    const currentStep = steps[idx];
    const nextStep = idx + 1 < steps.length ? steps[idx + 1] : null;
    const stepNumber = idx + 1;
    const totalSteps = steps.length;
    const isLastStep = nextStep === null;

    let nextText = "Final step";
    if (nextStep) {
      nextText = nextStep.type === "break"
        ? "Next: " + nextStep.minutes + "m Break"
        : "Next: " + nextStep.minutes + "m " + nextStep.label;
    }

    return {
      currentStep: currentStep,
      nextStep: nextStep,
      currentIndex: idx,
      stepNumber: stepNumber,
      totalSteps: totalSteps,
      isLastStep: isLastStep,
      nextText: nextText,
      indicatorText: "Step " + stepNumber + " of " + totalSteps + " · " + nextText,
    };
  }

  function getSequenceRunTotals(steps) {
    const list = Array.isArray(steps) ? steps : [];
    let studyMinutes = 0;
    let breakMinutes = 0;
    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      if (!s || typeof s.minutes !== "number" || !Number.isFinite(s.minutes)) {
        continue;
      }
      if (s.type === "break") {
        breakMinutes += Math.max(0, Math.round(s.minutes));
      } else {
        studyMinutes += Math.max(0, Math.round(s.minutes));
      }
    }
    const studyPart = fmtSessionDur(studyMinutes * 60) + " study";
    const text = breakMinutes > 0
      ? "Total: " + studyPart + " · " + fmtSessionDur(breakMinutes * 60) + " break"
      : "Total: " + studyPart;
    return {
      studyMinutes: studyMinutes,
      breakMinutes: breakMinutes,
      totalMinutes: studyMinutes + breakMinutes,
      text: text,
    };
  }

  // A Pomodoro in progress: every step, and which one is on.
  function normalizeSequenceRun(rawRun) {
    if (
      !rawRun ||
      !Array.isArray(rawRun.steps) ||
      rawRun.steps.length === 0 ||
      !Number.isInteger(rawRun.currentIndex)
    ) {
      return null;
    }
    const steps = normalizeSequenceSteps(rawRun.steps);
    if (rawRun.currentIndex < 0 || rawRun.currentIndex >= steps.length) {
      return null;
    }
    return { steps: steps, currentIndex: rawRun.currentIndex };
  }

  // Only trust a saved run when its current step is the round or break that is really on.
  function matchSequenceRun(rawRun, activeSession, breakSession) {
    const run = normalizeSequenceRun(rawRun);
    if (!run) {
      return null;
    }
    const step = run.steps[run.currentIndex];
    const targetMs = step.minutes * 60 * 1000;
    const timer = step.type === "break" ? breakSession : activeSession;
    return timer && timer.targetDurationMs === targetMs ? run : null;
  }

  // When a running countdown reaches zero, whatever the time is now.
  function getCountdownEndMs(session, nowMs) {
    if (!session || session.status !== "running" || typeof session.targetDurationMs !== "number") {
      return nowMs;
    }
    return Math.min(
      nowMs,
      session.startedAt + session.targetDurationMs - (session.elapsedBeforePauseMs || 0)
    );
  }

  function advanceSequenceRun(sequenceRun) {
    if (!sequenceRun || !Array.isArray(sequenceRun.steps) || sequenceRun.steps.length === 0) {
      return { done: true, nextRun: null, nextStep: null };
    }
    const nextIndex = (typeof sequenceRun.currentIndex === "number" ? sequenceRun.currentIndex : 0) + 1;
    if (nextIndex >= sequenceRun.steps.length) {
      return { done: true, nextRun: null, nextStep: null };
    }
    const nextStep = sequenceRun.steps[nextIndex];
    return {
      done: false,
      nextStep: nextStep,
      nextRun: {
        steps: sequenceRun.steps,
        currentIndex: nextIndex,
      },
    };
  }

  // ========================================================================
  // Exam-Aware Priority Engine (deterministic; zero randomness)
  // ========================================================================
  function resolveReferenceDate(now) {
    if (now instanceof Date && Number.isFinite(now.getTime())) {
      return new Date(now.getTime());
    }
    if (typeof now === "number" && Number.isFinite(now)) {
      return new Date(now);
    }
    return new Date();
  }

  function getUniqueConfiguredLabels(rawLabels) {
    const out = [];
    const seen = Object.create(null);
    if (!Array.isArray(rawLabels)) {
      return out;
    }
    for (let i = 0; i < rawLabels.length; i += 1) {
      const val = rawLabels[i];
      if (typeof val !== "string") {
        continue;
      }
      const trimmed = val.trim();
      if (trimmed.length === 0) {
        continue;
      }
      const key = trimmed.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        out.push(trimmed);
      }
    }
    return out;
  }

  function getSessionRecencyTimestamp(session) {
    if (
      typeof session.startedAtOriginal === "number" &&
      Number.isFinite(session.startedAtOriginal) &&
      session.startedAtOriginal > 0
    ) {
      return session.startedAtOriginal;
    }
    if (isValidDateString(session.date)) {
      const noon = getLocalNoonTimestamp(session.date);
      if (
        typeof session.createdAt === "number" &&
        Number.isFinite(session.createdAt) &&
        session.createdAt > 0 &&
        getLocalDateString(new Date(session.createdAt)) === session.date
      ) {
        return session.createdAt;
      }
      return noon;
    }
    if (
      typeof session.createdAt === "number" &&
      Number.isFinite(session.createdAt) &&
      session.createdAt > 0
    ) {
      return session.createdAt;
    }
    return 0;
  }

  function getSubjectsByLeastRecentlyStudied(validLabels, sessions) {
    const canonicalByKey = Object.create(null);
    const lastStudiedByKey = Object.create(null);
    for (let i = 0; i < validLabels.length; i += 1) {
      const key = validLabels[i].toLowerCase();
      canonicalByKey[key] = validLabels[i];
      lastStudiedByKey[key] = -1;
    }

    const list = Array.isArray(sessions) ? sessions : [];
    for (let i = 0; i < list.length; i += 1) {
      const session = list[i];
      if (
        !session ||
        typeof session !== "object" ||
        typeof session.label !== "string" ||
        typeof session.durationSeconds !== "number" ||
        session.durationSeconds <= 0
      ) {
        continue;
      }
      const key = session.label.trim().toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(lastStudiedByKey, key)) {
        continue;
      }
      const ts = getSessionRecencyTimestamp(session);
      if (ts > lastStudiedByKey[key]) {
        lastStudiedByKey[key] = ts;
      }
    }

    return validLabels
      .map(function (label) {
        const key = label.toLowerCase();
        return {
          label: canonicalByKey[key],
          lastStudiedAt: lastStudiedByKey[key],
        };
      })
      .sort(function (a, b) {
        if (a.lastStudiedAt !== b.lastStudiedAt) {
          return a.lastStudiedAt - b.lastStudiedAt;
        }
        return a.label.localeCompare(b.label);
      });
  }

  function getWeeklyTargetDeficits(state, refDate, validLabels, last7) {
    const input = state && typeof state === "object" ? state : {};
    const validLabelsArg = validLabels.length > 0 ? validLabels : undefined;
    const cleanTargets = normalizeLabelTargets(input.labelTargets, validLabelsArg);
    if (Object.keys(cleanTargets).length === 0) {
      return [];
    }
    const sessions = Array.isArray(input.sessions) ? input.sessions : [];
    const breakdown = calculateSubjectBreakdown(
      sessions,
      validLabelsArg,
      cleanTargets,
      last7,
      refDate
    );
    const deficits = [];
    for (let i = 0; i < breakdown.length; i += 1) {
      const row = breakdown[i];
      if (!row.hasTarget || typeof row.targetSeconds !== "number") {
        continue;
      }
      const deficitSeconds = row.targetSeconds - row.loggedSeconds;
      if (deficitSeconds > 0) {
        deficits.push({
          label: row.label,
          deficitSeconds: deficitSeconds,
          loggedSeconds: row.loggedSeconds,
          targetSeconds: row.targetSeconds,
        });
      }
    }
    deficits.sort(function (a, b) {
      if (a.deficitSeconds !== b.deficitSeconds) {
        return b.deficitSeconds - a.deficitSeconds;
      }
      return a.label.localeCompare(b.label);
    });
    return deficits;
  }

  function pickModeFromStudyBalance(sessions, last7) {
    const split = calculateModeSplit(sessions, last7);
    if (!split || split.totalSeconds <= 0) {
      return DEFAULT_STUDY_MODE;
    }
    let reviseSeconds = 0;
    let practiceSeconds = 0;
    for (let i = 0; i < split.entries.length; i += 1) {
      const entry = split.entries[i];
      if (entry.mode === "revise") {
        reviseSeconds = entry.seconds;
      } else if (entry.mode === "practice") {
        practiceSeconds = entry.seconds;
      }
    }
    const reviseShare = reviseSeconds / split.totalSeconds;
    const practiceShare = practiceSeconds / split.totalSeconds;
    if (reviseShare < 0.2) {
      return "revise";
    }
    if (practiceShare < 0.3) {
      return "practice";
    }
    return "learn";
  }

  function formatDeficitDuration(deficitSeconds) {
    const safe = Math.max(1, Math.floor(Number(deficitSeconds) || 0));
    if (safe >= 60) {
      return fmtHours(safe);
    }
    return fmtSessionDur(safe);
  }

  function getRecommendedPlan(state, now, options) {
    if (!state || typeof state !== "object") {
      return null;
    }
    const opts = options && typeof options === "object" ? options : {};
    const excludeRevisions = opts.excludeRevisions === true;
    const refDate = resolveReferenceDate(now);
    const sessions = Array.isArray(state.sessions) ? state.sessions : [];
    const validLabels = getUniqueConfiguredLabels(state.labels);
    const dueRevisions = excludeRevisions ? [] : getDueRevisions(state.revisionQueue, refDate);

    // Priority 1: Due revision (oldest overdue first, then due today)
    if (dueRevisions.length > 0) {
      const rev = dueRevisions[0];
      return {
        kind: "revision",
        label: rev.subject,
        mode: "revise",
        durationMinutes: 25,
        note: rev.topic,
        reason: rev.isOverdue ? rev.daysOverdue + "d overdue" : "Due today",
        revisionId: rev.id,
      };
    }

    const last7 = getLastNDaysDateStrings(7, refDate);
    const deficits = getWeeklyTargetDeficits(state, refDate, validLabels, last7);

    // Priority 2: Largest weekly target deficit
    if (deficits.length > 0) {
      const top = deficits[0];
      return {
        kind: "target",
        label: top.label,
        mode: pickModeFromStudyBalance(sessions, last7),
        durationMinutes: top.deficitSeconds >= 45 * 60 ? 50 : 25,
        note: "",
        reason: formatDeficitDuration(top.deficitSeconds) + " left",
        revisionId: null,
      };
    }

    // Priority 3: Daily goal fallback (requires historical session or non-default subject)
    let hasHistoricalSession = false;
    const todayStr = getLocalDateString(refDate);
    let todaySeconds = 0;
    for (let i = 0; i < sessions.length; i += 1) {
      const s = sessions[i];
      if (!s || typeof s !== "object" || typeof s.durationSeconds !== "number" || s.durationSeconds <= 0) {
        continue;
      }
      hasHistoricalSession = true;
      if (s.date === todayStr) {
        todaySeconds += s.durationSeconds;
      }
    }

    const defaultLabelKey = DEFAULT_LABELS[0].toLowerCase();
    const hasNonDefaultSubject = validLabels.some(function (lbl) {
      return lbl.toLowerCase() !== defaultLabelKey;
    });

    const dailyGoalSeconds =
      typeof state.dailyGoalSeconds === "number" && Number.isFinite(state.dailyGoalSeconds)
        ? Math.max(0, state.dailyGoalSeconds)
        : normalizeGoalMinutes(state.goalMinutes).goalMinutes * 60;

    if (
      validLabels.length > 0 &&
      todaySeconds < dailyGoalSeconds &&
      (hasHistoricalSession || hasNonDefaultSubject)
    ) {
      const leastRecent = getSubjectsByLeastRecentlyStudied(validLabels, sessions);
      return {
        kind: "daily",
        label: leastRecent[0].label,
        mode: normalizeSessionMode(state.lastStudyMode) || DEFAULT_STUDY_MODE,
        durationMinutes: 50,
        note: "",
        reason: "Least studied recently",
        revisionId: null,
      };
    }

    // Cold start or all targets & daily goal satisfied
    return null;
  }

  function buildAutoSequence(state, now) {
    if (!state || typeof state !== "object") {
      return null;
    }
    const refDate = resolveReferenceDate(now);
    const sessions = Array.isArray(state.sessions) ? state.sessions : [];
    const validLabels = getUniqueConfiguredLabels(state.labels);
    const dueRevisions = getDueRevisions(state.revisionQueue, refDate);
    const last7 = getLastNDaysDateStrings(7, refDate);
    const deficits = getWeeklyTargetDeficits(state, refDate, validLabels, last7);

    if (dueRevisions.length === 0 && deficits.length === 0) {
      return null;
    }

    const studyBlocks = [];
    const usedLabelKeys = Object.create(null);
    const hasDueRevision = dueRevisions.length > 0;
    const hasOverdueRevision = hasDueRevision && dueRevisions[0].isOverdue;
    let usedDeficitCount = 0;
    let usedFallbackCount = 0;

    if (hasDueRevision) {
      const rev = dueRevisions[0];
      studyBlocks.push({
        label: rev.subject,
        minutes: 25,
        breakAfterMinutes: 5,
        note: normalizeSessionNote(rev.topic),
      });
      usedLabelKeys[rev.subject.toLowerCase()] = true;
    }

    // Fill remaining slots (up to 3 total) with top distinct weekly deficit subjects
    for (let i = 0; i < deficits.length && studyBlocks.length < 3; i += 1) {
      const candidate = deficits[i].label;
      const key = candidate.toLowerCase();
      if (usedLabelKeys[key]) {
        continue;
      }
      studyBlocks.push({
        label: candidate,
        minutes: 50,
        breakAfterMinutes: 10,
        note: "",
      });
      usedLabelKeys[key] = true;
      usedDeficitCount += 1;
    }

    // If fewer than 2 blocks so far, fill up to 2 with least-recently studied subjects
    if (studyBlocks.length < 2) {
      const fallbackPoolLabels = validLabels.slice();
      for (let i = 0; i < deficits.length; i += 1) {
        const key = deficits[i].label.toLowerCase();
        const exists = fallbackPoolLabels.some(function (l) {
          return l.toLowerCase() === key;
        });
        if (!exists) {
          fallbackPoolLabels.push(deficits[i].label);
        }
      }
      const leastRecent = getSubjectsByLeastRecentlyStudied(fallbackPoolLabels, sessions);
      // Distinct subjects first
      for (let i = 0; i < leastRecent.length && studyBlocks.length < 2; i += 1) {
        const candidate = leastRecent[i].label;
        const key = candidate.toLowerCase();
        if (usedLabelKeys[key]) {
          continue;
        }
        studyBlocks.push({
          label: candidate,
          minutes: 50,
          breakAfterMinutes: 10,
          note: "",
        });
        usedLabelKeys[key] = true;
        usedFallbackCount += 1;
      }
      // If only 1 distinct subject exists, still allow a 2nd block on it
      if (studyBlocks.length < 2 && leastRecent.length > 0) {
        studyBlocks.push({
          label: leastRecent[0].label,
          minutes: 50,
          breakAfterMinutes: 10,
          note: "",
        });
        usedFallbackCount += 1;
      }
    }

    const steps = [];
    for (let i = 0; i < studyBlocks.length; i += 1) {
      const block = studyBlocks[i];
      const studyStep = {
        id: "seq-auto-s-" + i,
        type: "study",
        minutes: block.minutes,
        label: block.label,
      };
      if (block.note && block.note.length > 0) {
        studyStep.note = block.note;
      }
      steps.push(studyStep);
      if (i < studyBlocks.length - 1) {
        steps.push({
          id: "seq-auto-b-" + i,
          type: "break",
          minutes: block.breakAfterMinutes,
        });
      }
    }

    const recommended = getRecommendedPlan(state, refDate);
    const mode = (recommended && normalizeSessionMode(recommended.mode)) || DEFAULT_STUDY_MODE;
    const blockCount = studyBlocks.length;
    const blockWord = blockCount === 1 ? "block" : "blocks";
    const revPhrase = hasOverdueRevision ? "overdue revision" : "due revision";
    let summary;
    if (hasDueRevision && usedDeficitCount > 0) {
      summary = "Planned " + blockCount + " " + blockWord + " from " + revPhrase + " & weekly targets";
    } else if (hasDueRevision && usedFallbackCount > 0) {
      summary = "Planned " + blockCount + " " + blockWord + " from " + revPhrase + " & recent history";
    } else if (hasDueRevision) {
      summary = "Planned " + blockCount + " " + blockWord + " from " + revPhrase;
    } else if (usedFallbackCount > 0) {
      summary = "Planned " + blockCount + " " + blockWord + " from weekly targets & recent history";
    } else {
      summary = "Planned " + blockCount + " " + blockWord + " from weekly targets";
    }

    return {
      steps: steps,
      mode: mode,
      summary: summary,
    };
  }

  // ========================================================================
  // Release 1 Data Layer: Topics, Weekly Reviews & Setup/Pack Normalizers
  // ========================================================================
  function resolveNormalizerOptions(nowOrOptions) {
    if (typeof nowOrOptions === "number" && Number.isFinite(nowOrOptions)) {
      return { nowMs: nowOrOptions, crypto: undefined };
    }
    if (nowOrOptions instanceof Date && Number.isFinite(nowOrOptions.getTime())) {
      return { nowMs: nowOrOptions.getTime(), crypto: undefined };
    }
    if (nowOrOptions && typeof nowOrOptions === "object") {
      const rawNow = nowOrOptions.now;
      let nowMs = Date.now();
      if (typeof rawNow === "number" && Number.isFinite(rawNow)) {
        nowMs = rawNow;
      } else if (rawNow instanceof Date && Number.isFinite(rawNow.getTime())) {
        nowMs = rawNow.getTime();
      }
      return { nowMs: nowMs, crypto: nowOrOptions.crypto };
    }
    return { nowMs: Date.now(), crypto: undefined };
  }

  function normalizeTopicStatus(rawStatus) {
    if (typeof rawStatus === "string") {
      const trimmed = rawStatus.trim().toLowerCase();
      if (VALID_TOPIC_STATUSES.indexOf(trimmed) !== -1) {
        return trimmed;
      }
    }
    return DEFAULT_TOPIC_STATUS;
  }

  function formatTopicStatus(status) {
    const clean = normalizeTopicStatus(status);
    return TOPIC_STATUS_LABELS[clean] || TOPIC_STATUS_LABELS[DEFAULT_TOPIC_STATUS];
  }

  function createTopicRecord(existingTopics, input, nowMs) {
    const list = Array.isArray(existingTopics) ? existingTopics : [];
    const data = input && typeof input === "object" ? input : {};
    const subject = typeof data.subject === "string" ? data.subject.trim() : "";
    if (subject.length === 0) {
      return { ok: false, error: "Choose a subject." };
    }
    if (subject.length > LIMITS.MAX_SUBJECT_LENGTH) {
      return {
        ok: false,
        error: "Subject name must be " + LIMITS.MAX_SUBJECT_LENGTH + " characters or fewer.",
      };
    }
    const name = typeof data.name === "string" ? data.name.trim() : "";
    if (name.length === 0) {
      return { ok: false, error: "Enter a topic name." };
    }
    if (name.length > LIMITS.MAX_TOPIC_NAME_LENGTH) {
      return {
        ok: false,
        error: "Topic name must be " + LIMITS.MAX_TOPIC_NAME_LENGTH + " characters or fewer.",
      };
    }
    if (list.length >= LIMITS.MAX_TOPICS) {
      return { ok: false, error: "Maximum of " + LIMITS.MAX_TOPICS + " topics reached." };
    }

    const subjectKey = subject.toLowerCase();
    const nameKey = name.toLowerCase();
    let maxOrder = -1;
    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || typeof item.subject !== "string") {
        continue;
      }
      if (item.subject.trim().toLowerCase() !== subjectKey) {
        continue;
      }
      if (typeof item.order === "number" && Number.isFinite(item.order) && item.order > maxOrder) {
        maxOrder = Math.floor(item.order);
      }
      if (!item.hidden && String(item.name || "").trim().toLowerCase() === nameKey) {
        return { ok: false, error: "That topic already exists in " + subject + "." };
      }
    }

    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();
    let weightage = 3;
    if (typeof data.weightage === "number" && Number.isFinite(data.weightage)) {
      weightage = Math.max(1, Math.min(5, Math.round(data.weightage)));
    }

    const topic = {
      id: createUuid(),
      subject: subject,
      name: name,
      status: DEFAULT_TOPIC_STATUS,
      weightage: weightage,
      order: maxOrder + 1,
      hidden: false,
      packTopicKey: null,
      lastRevisedAt: null,
      lastConfidence: null,
      createdAt: ts,
      updatedAt: ts,
    };

    return {
      ok: true,
      topic: topic,
      topics: list.concat([topic]),
    };
  }

  function setTopicStatus(topics, topicId, status, nowMs) {
    const list = Array.isArray(topics) ? topics : [];
    const normalizedStatus = typeof status === "string" ? status.trim().toLowerCase() : "";
    if (VALID_TOPIC_STATUSES.indexOf(normalizedStatus) === -1) {
      return { ok: false, error: "Invalid topic status.", topics: list, topic: null };
    }
    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();
    let updatedTopic = null;
    const nextTopics = list.map(function (item) {
      if (item && item.id === topicId) {
        updatedTopic = Object.assign({}, item, {
          status: normalizedStatus,
          updatedAt: ts,
        });
        return updatedTopic;
      }
      return item;
    });
    if (!updatedTopic) {
      return { ok: false, error: "Topic not found.", topics: list, topic: null };
    }
    return { ok: true, topics: nextTopics, topic: updatedTopic };
  }

  function toggleTopicHidden(topics, topicId, nowMs) {
    const list = Array.isArray(topics) ? topics : [];
    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();
    let updatedTopic = null;
    const nextTopics = list.map(function (item) {
      if (item && item.id === topicId) {
        updatedTopic = Object.assign({}, item, {
          hidden: !item.hidden,
          updatedAt: ts,
        });
        return updatedTopic;
      }
      return item;
    });
    if (!updatedTopic) {
      return { ok: false, error: "Topic not found.", topics: list, topic: null };
    }
    return { ok: true, topics: nextTopics, topic: updatedTopic };
  }

  function reorderTopicWithinSubject(topics, topicId, direction, nowMs) {
    const list = Array.isArray(topics) ? topics : [];
    if (direction !== "up" && direction !== "down") {
      return { ok: false, error: "Direction must be up or down.", changed: false, topics: list, updatedTopics: [] };
    }
    let target = null;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i] && list[i].id === topicId) {
        target = list[i];
        break;
      }
    }
    if (!target || target.hidden) {
      return { ok: true, changed: false, topics: list, updatedTopics: [] };
    }

    const subjectKey = String(target.subject || "").trim().toLowerCase();
    const visible = list
      .filter(function (item) {
        return item && !item.hidden && String(item.subject || "").trim().toLowerCase() === subjectKey;
      })
      .sort(function (a, b) {
        if (a.order !== b.order) {
          return a.order - b.order;
        }
        if (a.createdAt !== b.createdAt) {
          return a.createdAt - b.createdAt;
        }
        return String(a.id).localeCompare(String(b.id));
      });

    const idx = visible.findIndex(function (item) {
      return item.id === topicId;
    });
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= visible.length) {
      return { ok: true, changed: false, topics: list, updatedTopics: [] };
    }

    const reordered = visible.slice();
    const moved = reordered[idx];
    reordered[idx] = reordered[swapIdx];
    reordered[swapIdx] = moved;

    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();
    const updatesById = Object.create(null);
    const updatedTopics = [];
    for (let i = 0; i < reordered.length; i += 1) {
      if (reordered[i].order !== i) {
        const cloned = Object.assign({}, reordered[i], { order: i, updatedAt: ts });
        updatesById[cloned.id] = cloned;
        updatedTopics.push(cloned);
      }
    }

    const nextTopics = list.map(function (item) {
      if (item && updatesById[item.id]) {
        return updatesById[item.id];
      }
      return item;
    });

    return {
      ok: true,
      changed: updatedTopics.length > 0,
      topics: nextTopics,
      updatedTopics: updatedTopics,
    };
  }

  function getSyllabusCoverageStats(topics) {
    const list = Array.isArray(topics) ? topics : [];
    let total = 0;
    let notCovered = 0;
    let covered = 0;
    let proficient = 0;
    let hiddenCount = 0;

    for (let i = 0; i < list.length; i += 1) {
      const item = list[i];
      if (!item || typeof item !== "object") {
        continue;
      }
      if (item.hidden) {
        hiddenCount += 1;
        continue;
      }
      total += 1;
      const status = normalizeTopicStatus(item.status);
      if (status === "proficient") {
        proficient += 1;
      } else if (status === "covered") {
        covered += 1;
      } else {
        notCovered += 1;
      }
    }

    const percentCovered =
      total === 0 ? 0 : Math.round(((covered + proficient) / total) * 100);

    return {
      total: total,
      notCovered: notCovered,
      covered: covered,
      proficient: proficient,
      hiddenCount: hiddenCount,
      percentCovered: percentCovered,
    };
  }

  // ========================================================================
  // Syllabus map: how well each topic is likely to be remembered
  // ========================================================================
  // Days a topic stays fresh after it was studied on 1, 2, 3... separate days.
  // Each return makes it last longer, which is the idea behind spaced revision.
  const FRESH_DAYS = [3, 7, 16, 35, 75];

  // Offline sessions can be logged days later, so trust their date over the save time.
  function getStudiedMs(session) {
    if (isOfflineSession(session) && getLocalDateString(new Date(session.createdAt)) !== session.date) {
      return parseLocalDateTimeMs(session.date, "12:00") || session.createdAt;
    }
    return session.createdAt;
  }

  // Topic id -> the times it was answered wrong in a mock, up to nowMs.
  function getMissedTimes(mockTests, nowMs) {
    const missed = Object.create(null);
    (Array.isArray(mockTests) ? mockTests : []).forEach(function (mock) {
      const loggedSameDay = getLocalDateString(new Date(mock.createdAt)) === mock.date;
      const ms = loggedSameDay ? mock.createdAt : getLocalNoonTimestamp(mock.date);
      if (ms <= nowMs) {
        (mock.weakTopicIds || []).forEach(function (id) {
          (missed[id] = missed[id] || []).push(ms);
        });
      }
    });
    return missed;
  }

  // Hours a topic needs before it counts as covered: the student's own number, or an
  // estimate from how much the topic weighs in the exam (4 to 10 hours in the UPSC pack).
  const MINUTES_PER_WEIGHT = 120;
  // A day with less study than this does not refresh a topic. Its minutes still count.
  const MIN_VISIT_SECONDS = 10 * 60;

  function getTopicMinutesNeeded(topic) {
    return topic.targetMinutes || topic.weightage * MINUTES_PER_WEIGHT;
  }

  function setTopicHours(topics, topicId, hours, nowMs) {
    const minutes = Number(hours) > 0 ? normalizeTopicTarget(Number(hours) * 60) : null;
    const next = topics.map(function (topic) {
      return topic.id === topicId
        ? Object.assign({}, topic, { targetMinutes: minutes, updatedAt: nowMs })
        : topic;
    });
    return {
      topics: next,
      topic: next.find(function (topic) {
        return topic.id === topicId;
      }),
    };
  }

  function normalizeTopicTarget(value) {
    return typeof value === "number" && Number.isFinite(value) && value > 0
      ? Math.max(30, Math.min(6000, Math.round(value)))
      : null;
  }

  // Coverage is how much of a topic is done; strength is how well it is remembered.
  // A wrong answer dims the topic until it is studied again, and each one costs a
  // step of the spacing, so the topic also fades sooner afterwards.
  function getTopicMemory(topic, topicSessions, nowMs, missedTimes) {
    const list = Array.isArray(topicSessions) ? topicSessions : [];
    const misses = missedTimes || [];
    const secondsByDay = Object.create(null);
    let totalSeconds = 0;
    list.forEach(function (session) {
      const seconds = session.durationSeconds || 0;
      totalSeconds += seconds;
      secondsByDay[session.date] = (secondsByDay[session.date] || 0) + seconds;
    });
    let lastMs = null;
    let lastSession = null;
    list.forEach(function (session) {
      const studiedMs = getStudiedMs(session);
      if (secondsByDay[session.date] >= MIN_VISIT_SECONDS && (lastMs === null || studiedMs > lastMs)) {
        lastMs = studiedMs;
        lastSession = session;
      }
    });
    let visits = Object.keys(secondsByDay).filter(function (date) {
      return secondsByDay[date] >= MIN_VISIT_SECONDS;
    }).length;
    const isMarked = topic.status !== DEFAULT_TOPIC_STATUS;
    if (isMarked) {
      const markedMs = topic.lastRevisedAt || topic.updatedAt;
      lastMs = lastMs === null ? markedMs : Math.max(lastMs, markedMs);
      visits = Math.max(visits, topic.status === "proficient" ? 3 : 1);
    }
    const neededMinutes = getTopicMinutesNeeded(topic);
    const progress = {
      studiedMinutes: totalSeconds / 60,
      neededMinutes: neededMinutes,
      coverage: isMarked ? 1 : Math.min(1, totalSeconds / 60 / neededMinutes),
    };
    if (visits === 0 || lastMs === null) {
      return Object.assign(progress, {
        state: "new",
        strength: 0,
        daysSince: null,
        visits: 0,
        freshDays: 0,
        urgency: 0,
        missed: misses.length > 0,
      });
    }

    const missed = misses.length > 0 && Math.max.apply(null, misses) > lastMs;
    const level = Math.max(1, Math.min(visits, FRESH_DAYS.length) - misses.length);
    let freshDays = FRESH_DAYS[level - 1];
    const clarity = lastSession ? normalizeConfidenceLevel(lastSession.confidence) : null;
    if (clarity === "low") {
      freshDays = freshDays / 2;
    } else if (clarity === "high") {
      freshDays = freshDays * 1.5;
    }
    const elapsedDays = Math.max(0, (nowMs - lastMs) / MS_PER_DAY);
    return Object.assign(progress, {
      state: missed || elapsedDays >= freshDays ? "fading" : "fresh",
      strength: Math.pow(2, -elapsedDays / freshDays) * (missed ? 0.3 : 1),
      daysSince: Math.floor(elapsedDays),
      visits: visits,
      freshDays: freshDays,
      urgency: (elapsedDays / freshDays + (missed ? 2 : 0)) * topic.weightage,
      missed: missed,
    });
  }

  // 0.4% early on, whole numbers later, and never 100% before everything is done.
  function formatPercent(done, total) {
    const percent = total > 0 ? Math.min(100, (done / total) * 100) : 0;
    return (percent < 10 ? Math.floor(percent * 10 + 1e-6) / 10 : Math.floor(percent + 1e-6)) + "%";
  }

  // Current affairs is a habit that never finishes. Its topics can be studied and fade like any
  // other, but their hours are not part of the syllabus, the pace or the forecast.
  function isDailySubject(name) {
    return name === "Current Affairs";
  }

  // With labels, rows follow the order of the subjects, and a subject without topics gets a row too.
  function buildSyllabusMap(topics, sessions, nowMs, mockTests, labels) {
    const missedTimes = getMissedTimes(mockTests, nowMs);
    const byTopic = Object.create(null);
    (Array.isArray(sessions) ? sessions : []).forEach(function (session) {
      if (session && typeof session.topicId === "string") {
        (byTopic[session.topicId] = byTopic[session.topicId] || []).push(session);
      }
    });

    const groups = [];
    const groupBySubject = Object.create(null);
    const counts = { total: 0, fresh: 0, fading: 0, started: 0, covered: 0 };
    (Array.isArray(topics) ? topics : [])
      .filter(function (topic) {
        return topic && !topic.hidden;
      })
      .sort(function (a, b) {
        return a.order - b.order;
      })
      .forEach(function (topic) {
        const memory = getTopicMemory(topic, byTopic[topic.id], nowMs, missedTimes[topic.id]);
        if (!groupBySubject[topic.subject]) {
          groupBySubject[topic.subject] = {
            subject: topic.subject,
            tiles: [],
            doneMinutes: 0,
            neededMinutes: 0,
          };
          groups.push(groupBySubject[topic.subject]);
        }
        groupBySubject[topic.subject].tiles.push({ topic: topic, memory: memory });
        if (!isDailySubject(topic.subject)) {
          groupBySubject[topic.subject].doneMinutes += memory.coverage * memory.neededMinutes;
          groupBySubject[topic.subject].neededMinutes += memory.neededMinutes;
        }
        counts.total += 1;
        if (memory.coverage >= 1) {
          counts.covered += 1;
        }
        if (memory.state !== "new") {
          counts[memory.state] += 1;
          counts.started += 1;
        }
      });
    if (Array.isArray(labels)) {
      labels.forEach(function (label) {
        if (!groupBySubject[label]) {
          groups.push({ subject: label, tiles: [], doneMinutes: 0, neededMinutes: 0 });
        }
      });
      const rank = function (group) {
        const at = labels.indexOf(group.subject);
        return at === -1 ? labels.length : at;
      };
      groups.sort(function (a, b) {
        return rank(a) - rank(b);
      });
    }
    const sumOf = function (key) {
      return groups.reduce(function (sum, group) {
        return sum + group[key];
      }, 0);
    };
    return {
      groups: groups,
      doneMinutes: sumOf("doneMinutes"),
      neededMinutes: sumOf("neededMinutes"),
      covered: counts.covered,
      total: counts.total,
      fresh: counts.fresh,
      fading: counts.fading,
      started: counts.started,
    };
  }

  // Topics that have started to fade or went wrong in a mock, the most urgent first.
  function getTopicsToRevise(map) {
    const tiles = [];
    map.groups.forEach(function (group) {
      group.tiles.forEach(function (tile) {
        if (tile.memory.state === "fading" || tile.memory.missed) {
          tiles.push(tile);
        }
      });
    });
    return tiles.sort(function (a, b) {
      return b.memory.urgency - a.memory.urgency;
    });
  }

  // Subjects nobody has opened yet, once enough of the rest is done that it stands out.
  // Before that every subject is untouched, and saying so helps no one.
  const UNTOUCHED_AFTER_SHARE = 0.1;

  function getUntouchedSubjects(map) {
    if (map.neededMinutes === 0 || map.doneMinutes / map.neededMinutes < UNTOUCHED_AFTER_SHARE) {
      return [];
    }
    return map.groups.filter(function (group) {
      return group.neededMinutes > 0 && group.doneMinutes === 0;
    });
  }

  // What to repair first: topics wrong in a mock, then one topic from each subject that was
  // never opened, then the most faded.
  function getFixFirst(map, limit) {
    const revise = getTopicsToRevise(map);
    const missed = revise.filter(function (tile) {
      return tile.memory.missed;
    });
    const openers = getUntouchedSubjects(map)
      .filter(function (group) {
        return !missed.some(function (tile) {
          return tile.topic.subject === group.subject;
        });
      })
      .map(function (group) {
        return Object.assign({ untouchedMinutes: group.neededMinutes }, group.tiles[0]);
      });
    const faded = revise.filter(function (tile) {
      return !tile.memory.missed;
    });
    return missed.concat(openers, faded).slice(0, limit);
  }

  // Up to two topics being forgotten, then one to carry on with, then new ones.
  // Never two of the last kinds from one subject.
  function pickNextTopics(map, limit) {
    const max = limit || 3;
    const tiles = [];
    map.groups.forEach(function (group) {
      group.tiles.forEach(function (tile) {
        tiles.push({ tile: tile, memory: tile.memory, share: group.doneMinutes / group.neededMinutes });
      });
    });
    const picks = tiles
      .filter(function (item) {
        return item.memory.state === "fading";
      })
      .sort(function (a, b) {
        return b.memory.urgency - a.memory.urgency;
      })
      .slice(0, 2)
      .map(function (item) {
        return item.tile;
      });
    const usedSubjects = Object.create(null);
    picks.forEach(function (tile) {
      usedSubjects[tile.topic.subject] = true;
    });
    const isUnderWay = function (item) {
      return item.memory.state === "fresh" && item.memory.coverage < 1;
    };
    let carryOn = 0;
    tiles
      .filter(function (item) {
        return item.memory.state === "new" || isUnderWay(item);
      })
      .sort(function (a, b) {
        return (
          Number(b.memory.missed) - Number(a.memory.missed) ||
          Number(isUnderWay(b)) - Number(isUnderWay(a)) ||
          (isUnderWay(a) ? b.memory.coverage - a.memory.coverage : 0) ||
          a.share - b.share ||
          b.tile.topic.weightage - a.tile.topic.weightage
        );
      })
      .forEach(function (item) {
        if (picks.length >= max || usedSubjects[item.tile.topic.subject]) {
          return;
        }
        if (isUnderWay(item)) {
          carryOn += 1;
          if (carryOn > 1) {
            return;
          }
        }
        usedSubjects[item.tile.topic.subject] = true;
        picks.push(item.tile);
      });
    return picks;
  }

  // Hours a week that finish the syllabus and still leave time to revise it.
  function getSyllabusPace(hoursLeft, daysLeft) {
    if (hoursLeft <= 0 || typeof daysLeft !== "number" || daysLeft <= 0) {
      return null;
    }
    const revisionDays = Math.min(30, Math.floor(daysLeft / 4));
    const weeks = Math.max(1, (daysLeft - revisionDays) / 7);
    return { perWeek: Math.ceil(hoursLeft / weeks), revisionDays: revisionDays };
  }

  // Hours a week as hours a day, up to the next half hour. The app speaks only in hours a day.
  function getHoursPerDay(perWeek) {
    return Math.ceil((perWeek / 7) * 2) / 2;
  }

  // Shares the hours of a week over the subjects in the proportions they already have, in
  // half hours, so the weekly plan and the daily goal always agree.
  function scaleLabelTargets(targets, totalMinutes) {
    const names = Object.keys(targets || {}).filter(function (name) {
      return targets[name] > 0;
    });
    const sum = names.reduce(function (total, name) {
      return total + targets[name];
    }, 0);
    if (names.length === 0 || !(totalMinutes > 0)) {
      return Object.assign({}, targets);
    }
    const parts = names.map(function (name) {
      const exact = (targets[name] / sum) * (totalMinutes / 30);
      return { name: name, units: Math.max(1, Math.floor(exact)), rest: exact - Math.floor(exact) };
    });
    let left = Math.round(totalMinutes / 30) - parts.reduce(function (total, part) {
      return total + part.units;
    }, 0);
    parts
      .slice()
      .sort(function (a, b) {
        return b.rest - a.rest;
      })
      .forEach(function (part) {
        if (left > 0) {
          part.units += 1;
          left -= 1;
        }
      });
    const scaled = {};
    parts.forEach(function (part) {
      scaled[part.name] = part.units * 30;
    });
    return scaled;
  }

  // Everything lives on one device, so once a week it is time to save a copy elsewhere.
  function isBackupDue(options) {
    const week = 7 * MS_PER_DAY;
    const first = (options.sessions || []).reduce(function (earliest, session) {
      return Math.min(earliest, getStudiedMs(session));
    }, Infinity);
    const last = Math.max(Date.parse(options.lastBackupAt || "") || 0, options.askedAt || 0);
    return options.nowMs - first >= week && options.nowMs - last >= week;
  }

  // ========================================================================
  // Planner: what to study on which day
  // ========================================================================
  // An item is a topic (or a whole subject) on a day, once or repeating. Whether it is
  // done is never stored: it comes from the sessions of that day.
  const MAX_PLAN_ITEMS = 1000;
  const PLAN_REPEATS = ["none", "daily", "weekly"];
  const PLAN_DONE_SHARE = 0.8; // A 50 minute session finishes a planned hour.

  function normalizeTimeOfDay(value) {
    return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "";
  }

  function normalizePlanItem(raw) {
    if (!raw || typeof raw !== "object" || !isValidDateString(raw.date)) {
      return null;
    }
    const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
    if (subject.length === 0 || subject.length > LIMITS.MAX_SUBJECT_LENGTH) {
      return null;
    }
    const minutes = Math.round(Number(raw.minutes));
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : createUuid(),
      date: raw.date,
      until: isValidDateString(raw.until) ? raw.until : null,
      repeat: PLAN_REPEATS.indexOf(raw.repeat) === -1 ? "none" : raw.repeat,
      subject: subject,
      topicId: typeof raw.topicId === "string" && raw.topicId ? raw.topicId : null,
      minutes: minutes >= 5 && minutes <= 720 ? minutes : 60,
      time: normalizeTimeOfDay(raw.time),
    };
  }

  const MAX_NEWS_DAYS = 400;

  // Besides the items: the reminder, whether the student chose the daily goal, the days the
  // newspaper was read, and when a backup was last suggested.
  function normalizePlanner(raw) {
    const planner = raw && typeof raw === "object" ? raw : {};
    const reminder = planner.reminder || {};
    const news = planner.news || {};
    return {
      items: (Array.isArray(planner.items) ? planner.items : [])
        .map(normalizePlanItem)
        .filter(Boolean)
        .slice(-MAX_PLAN_ITEMS),
      reminder: { on: reminder.on === true, time: normalizeTimeOfDay(reminder.time) || "19:00" },
      remindedAt: Number.isFinite(planner.remindedAt) ? planner.remindedAt : 0,
      isGoalSet: planner.isGoalSet === true,
      news: {
        on: news.on !== false,
        days: Array.from(new Set((Array.isArray(news.days) ? news.days : []).filter(isValidDateString)))
          .sort()
          .slice(-MAX_NEWS_DAYS),
      },
      backupAskedAt: Number.isFinite(planner.backupAskedAt) ? planner.backupAskedAt : 0,
    };
  }

  function toggleNewsDay(news, date) {
    const days = news.days.filter(function (day) {
      return day !== date;
    });
    return { on: news.on, days: days.length === news.days.length ? days.concat(date) : days };
  }

  function mergePlanners(current, incoming) {
    const own = normalizePlanner(current);
    const other = normalizePlanner(incoming);
    own.items = mergeById(own.items, other.items).items;
    own.isGoalSet = own.isGoalSet || other.isGoalSet;
    own.news.on = own.news.on && other.news.on;
    own.news.days = own.news.days.concat(other.news.days);
    return normalizePlanner(own);
  }

  function isPlannedOn(item, date) {
    if (date < item.date || (item.until !== null && date > item.until)) {
      return false;
    }
    if (item.repeat === "none") {
      return date === item.date;
    }
    return (
      item.repeat === "daily" ||
      new Date(date + "T12:00:00").getDay() === new Date(item.date + "T12:00:00").getDay()
    );
  }

  // The items of one day with the minutes already studied. Topic items are filled by sessions
  // on that topic; a whole-subject item takes the subject's other sessions.
  function getDayPlan(items, date, sessions) {
    const list = items.filter(function (item) {
      return isPlannedOn(item, date);
    });
    const topicIds = list.map(function (item) {
      return item.topicId;
    });
    const pool = Object.create(null);
    (Array.isArray(sessions) ? sessions : []).forEach(function (session) {
      if (session.date === date) {
        const key =
          session.topicId && topicIds.indexOf(session.topicId) !== -1
            ? "topic " + session.topicId
            : "subject " + session.label.toLowerCase();
        pool[key] = (pool[key] || 0) + session.durationSeconds / 60;
      }
    });
    return list
      .map(function (item, index) {
        const key = item.topicId ? "topic " + item.topicId : "subject " + item.subject.toLowerCase();
        const doneMinutes = Math.min(item.minutes, pool[key] || 0);
        pool[key] = (pool[key] || 0) - doneMinutes;
        return Object.assign({}, item, {
          doneMinutes: doneMinutes,
          isDone: doneMinutes >= item.minutes * PLAN_DONE_SHARE,
          index: index,
        });
      })
      .sort(function (a, b) {
        return (a.time || "99").localeCompare(b.time || "99") || a.index - b.index;
      });
  }

  function addPlanItem(items, input) {
    const item = normalizePlanItem(input);
    return item ? items.concat(item).slice(-MAX_PLAN_ITEMS) : items;
  }

  function updatePlanItem(items, id, patch) {
    return items.map(function (item) {
      return item.id === id ? normalizePlanItem(Object.assign({}, item, patch)) || item : item;
    });
  }

  // Taking a repeating item off a day ends it there. The days before it stay as they were.
  function removePlanItem(items, id, date) {
    return items
      .map(function (item) {
        return item.id === id && item.repeat !== "none" && date > item.date
          ? Object.assign({}, item, { until: addLocalDays(date, -1) })
          : item;
      })
      .filter(function (item) {
        return item.id !== id || (item.until !== null && item.until < date);
      });
  }

  // What to offer next: planned work first, with up to half the places kept for revision.
  function getUpNext(planned, revisions, limit) {
    const kept = Math.min(revisions.length, Math.floor(limit / 2));
    const first = planned.slice(0, limit - kept);
    return first.concat(revisions.slice(0, limit - first.length));
  }

  // One-time items of the last seven days that were not done.
  function getUnfinishedPlan(items, sessions, today) {
    const missed = [];
    for (let back = 7; back >= 1; back -= 1) {
      getDayPlan(items, addLocalDays(today, -back), sessions).forEach(function (item) {
        if (item.repeat === "none" && !item.isDone) {
          missed.push(item);
        }
      });
    }
    return missed;
  }

  // Fills the free hours of the next seven days, with two or three subjects a day: each
  // subject gets its weekly hours, and
  // inside a subject fading topics come first, then started ones, then the heaviest new ones.
  function fillPlanWeek(options) {
    const today = getLocalDateString(new Date(options.nowMs));
    const map = buildSyllabusMap(options.topics, options.sessions, options.nowMs, options.mockTests, options.labels);
    const targets = options.labelTargets || {};
    const hasTargets = options.labels.some(function (label) {
      return targets[label] > 0;
    });
    const plans = [];
    for (let day = 0; day < 7; day += 1) {
      plans.push(getDayPlan(options.items, addLocalDays(today, day), options.sessions));
    }
    const subjects = map.groups
      .map(function (group) {
        const target = hasTargets
          ? targets[group.subject] || 0
          : (options.goalMinutes * 7) / map.groups.length;
        let planned = 0;
        const plannedIds = Object.create(null);
        plans.forEach(function (plan) {
          plan.forEach(function (item) {
            if (item.subject === group.subject) {
              planned += item.minutes;
              plannedIds[item.topicId] = (plannedIds[item.topicId] || 0) + item.minutes;
            }
          });
        });
        const kind = function (memory) {
          return memory.state === "fading" ? 0 : memory.state === "fresh" ? 1 : 2;
        };
        const queue = group.tiles
          .map(function (tile) {
            const memory = tile.memory;
            const left = memory.coverage >= 1 ? 0 : memory.neededMinutes - memory.studiedMinutes;
            return {
              topicId: tile.topic.id,
              memory: memory,
              weight: tile.topic.weightage,
              left: (left === 0 && memory.state === "fading" ? 45 : left) - (plannedIds[tile.topic.id] || 0),
            };
          })
          .filter(function (entry) {
            return entry.left >= 15;
          })
          .sort(function (a, b) {
            return (
              kind(a.memory) - kind(b.memory) ||
              b.memory.urgency - a.memory.urgency ||
              b.memory.coverage - a.memory.coverage ||
              b.weight - a.weight
            );
          });
        return { name: group.subject, target: target, left: target - planned, queue: queue };
      })
      .filter(function (subject) {
        // With the newspaper on the day, the hours of current affairs are its hours.
        return subject.target > 0 && !(options.hasNews && isDailySubject(subject.name));
      });

    let items = options.items;
    const now = new Date(options.nowMs);
    for (let day = 0; day < 7; day += 1) {
      const date = addLocalDays(today, day);
      const used = plans[day].reduce(function (sum, item) {
        return sum + item.minutes;
      }, 0);
      // What is left is spread evenly, so the last day is not half empty.
      const left = subjects.reduce(function (sum, subject) {
        return sum + Math.max(0, subject.left);
      }, 0);
      let free = Math.min(
        options.goalMinutes - used,
        Math.max(30, Math.ceil(left / (7 - day) / 15) * 15)
      );
      if (day === 0) {
        const studied = (options.sessions || []).reduce(function (sum, session) {
          return session.date === today ? sum + session.durationSeconds / 60 : sum;
        }, 0);
        // Nobody studies past midnight because an app said so.
        free = Math.min(free - studied, 23 * 60 - now.getHours() * 60 - now.getMinutes());
      }
      const usedToday = Object.create(null);
      plans[day].forEach(function (item) {
        usedToday[item.subject] = true;
      });
      let places = (options.goalMinutes <= 120 ? 2 : 3) - Object.keys(usedToday).length;
      while (free >= 30 && places > 0) {
        const next = subjects
          .filter(function (subject) {
            return subject.left >= 30 && !usedToday[subject.name];
          })
          .sort(function (a, b) {
            return b.left / b.target - a.left / a.target || b.target - a.target;
          })[0];
        if (!next) {
          break;
        }
        const open = subjects.filter(function (subject) {
          return subject.left >= 30 && !usedToday[subject.name];
        }).length;
        places = Math.min(places, open);
        let share = Math.min(next.left, Math.max(30, Math.floor(free / places / 15) * 15));
        if (next.left - share < 30) {
          share = Math.min(next.left, free); // No crumbs left for another day.
        }
        usedToday[next.name] = true;
        places -= 1;
        next.left -= share;
        free -= share;
        while (share > 0) {
          const topic = next.queue[0] || null;
          let minutes = topic ? Math.min(share, Math.max(30, Math.ceil(topic.left / 15) * 15)) : share;
          if (share - minutes < 30) {
            minutes = share;
          }
          items = addPlanItem(items, {
            date: date,
            subject: next.name,
            topicId: topic ? topic.topicId : null,
            minutes: minutes,
          });
          share -= minutes;
          if (topic) {
            topic.left -= minutes;
            if (topic.left < 15) {
              next.queue.shift();
            }
          }
        }
      }
    }
    return items;
  }

  // The latest reminder that is due and was not shown yet, or null. A reminder older than
  // three hours is dropped: the home screen shows the same things anyway.
  function getDueReminder(options) {
    const planner = options.planner;
    if (!planner.reminder.on) {
      return null;
    }
    const today = getLocalDateString(new Date(options.nowMs));
    const waiting = getDayPlan(planner.items, today, options.sessions).filter(function (item) {
      return !item.isDone;
    });
    const list = function (names) {
      const more = names.length - 2;
      return names.slice(0, 2).join(", ") + (more > 0 ? " and " + more + " more" : "");
    };
    const events = waiting
      .filter(function (item) {
        return item.time !== "";
      })
      .map(function (item) {
        return { time: item.time, text: "Planned for now: " + options.getName(item) };
      });
    if (options.revisionNames.length > 0) {
      events.push({ time: planner.reminder.time, text: "Time to revise: " + list(options.revisionNames) });
    } else if (waiting.length > 0) {
      events.push({ time: planner.reminder.time, text: "Still planned for today: " + list(waiting.map(options.getName)) });
    }
    return (
      events
        .map(function (event) {
          return { ms: parseLocalDateTimeMs(today, event.time), text: event.text };
        })
        .filter(function (event) {
          return (
            event.ms <= options.nowMs &&
            event.ms > planner.remindedAt &&
            options.nowMs - event.ms < 3 * 60 * 60 * 1000
          );
        })
        .sort(function (a, b) {
          return b.ms - a.ms;
        })[0] || null
    );
  }

  // Is the syllabus on course to be finished before the revision weeks begin?
  // Only hours that move a topic towards covered count. Extra hours are revision.
  function getCoverageForecast(topics, sessions, examDate, nowMs) {
    const visible = (Array.isArray(topics) ? topics : []).filter(function (topic) {
      return !topic.hidden && !isDailySubject(topic.subject);
    });
    const byTopic = Object.create(null);
    let firstEver = null;
    (Array.isArray(sessions) ? sessions : []).forEach(function (session) {
      if (session && typeof session.topicId === "string") {
        const ms = getStudiedMs(session);
        (byTopic[session.topicId] = byTopic[session.topicId] || []).push({
          ms: ms,
          minutes: (session.durationSeconds || 0) / 60,
          isStudy: true,
        });
        firstEver = firstEver === null ? ms : Math.min(firstEver, ms);
      }
    });

    const gains = [];
    let totalMinutes = 0;
    let doneMinutes = 0;
    let covered = 0;
    let recent = 0;
    visible.forEach(function (topic) {
      const needed = getTopicMinutesNeeded(topic);
      const steps = byTopic[topic.id] || [];
      if (topic.status !== DEFAULT_TOPIC_STATUS) {
        steps.push({ ms: topic.lastRevisedAt || topic.updatedAt, minutes: needed, isStudy: false });
      }
      steps.sort(function (a, b) {
        return a.ms - b.ms;
      });
      let done = 0;
      steps.forEach(function (step) {
        const minutes = Math.min(step.minutes, needed - done);
        if (minutes > 0) {
          done += minutes;
          gains.push({ ms: step.ms, minutes: minutes });
          if (step.isStudy && nowMs - step.ms < 14 * MS_PER_DAY) {
            recent += minutes;
          }
        }
      });
      totalMinutes += needed;
      doneMinutes += done;
      covered += done >= needed ? 1 : 0;
    });
    gains.sort(function (a, b) {
      return a.ms - b.ms;
    });

    const examMs = isValidDateString(examDate) ? parseLocalDateTimeMs(examDate, "00:00") : null;
    const daysLeft = examMs === null ? null : Math.ceil((examMs - nowMs) / MS_PER_DAY);
    const remaining = totalMinutes - doneMinutes;
    const pace = getSyllabusPace(remaining / 60, daysLeft);
    // Someone new is measured over the days they have.
    const days =
      firstEver === null ? 14 : Math.min(14, Math.max(7, (nowMs - firstEver) / MS_PER_DAY));
    const perWeek = (recent / days) * 7;
    // One good or bad day says nothing yet, so the first week gets no verdict.
    const isEarly = firstEver !== null && nowMs - firstEver < 7 * MS_PER_DAY;
    const finishMs = perWeek > 0 && !isEarly ? nowMs + (remaining / perWeek) * 7 * MS_PER_DAY : null;
    const revisionMs = pace ? examMs - pace.revisionDays * MS_PER_DAY : null;

    let status = "no-date";
    if (visible.length > 0 && remaining === 0) {
      status = "done";
    } else if (pace && isEarly) {
      status = "early";
    } else if (pace && finishMs === null) {
      status = "not-started";
    } else if (pace) {
      status = finishMs <= revisionMs ? "on-track" : "behind";
    }
    return {
      status: status,
      total: visible.length,
      covered: covered,
      totalMinutes: totalMinutes,
      doneMinutes: doneMinutes,
      gains: gains,
      perWeek: perWeek,
      neededPerWeek: pace ? pace.perWeek : null,
      finishMs: remaining === 0 ? null : finishMs,
      revisionMs: revisionMs,
      examMs: examMs,
    };
  }

  function applyExamPackTopics(existingTopics, pack, nowMs) {
    const baseList = Array.isArray(existingTopics) ? existingTopics.slice() : [];
    if (!pack || !Array.isArray(pack.topics)) {
      return { topics: baseList, addedCount: 0, preservedCount: 0 };
    }
    const ts =
      typeof nowMs === "number" && Number.isFinite(nowMs) && nowMs >= 0
        ? nowMs
        : Date.now();

    const indexByPackKey = Object.create(null);
    const maxOrderBySubject = Object.create(null);

    for (let i = 0; i < baseList.length; i += 1) {
      const existing = baseList[i];
      if (!existing || typeof existing !== "object") {
        continue;
      }
      const subjKey = String(existing.subject || "").trim().toLowerCase();
      const currOrder =
        typeof existing.order === "number" && Number.isFinite(existing.order)
          ? Math.floor(existing.order)
          : -1;
      if (
        maxOrderBySubject[subjKey] === undefined ||
        currOrder > maxOrderBySubject[subjKey]
      ) {
        maxOrderBySubject[subjKey] = currOrder;
      }
      if (typeof existing.packTopicKey === "string" && existing.packTopicKey.trim().length > 0) {
        indexByPackKey[existing.packTopicKey.trim()] = i;
      }
    }

    let addedCount = 0;
    let preservedCount = 0;

    for (let i = 0; i < pack.topics.length; i += 1) {
      const raw = pack.topics[i];
      if (!raw || typeof raw !== "object") {
        continue;
      }
      const packKey =
        typeof raw.packTopicKey === "string" ? raw.packTopicKey.trim() : "";
      const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
      const name = typeof raw.name === "string" ? raw.name.trim() : "";
      if (packKey.length === 0 || subject.length === 0 || name.length === 0) {
        continue;
      }
      const weightage =
        typeof raw.weightage === "number" && Number.isFinite(raw.weightage)
          ? Math.max(1, Math.min(5, Math.round(raw.weightage)))
          : 3;

      if (indexByPackKey[packKey] !== undefined) {
        const idx = indexByPackKey[packKey];
        const prev = baseList[idx];
        const changed =
          prev.name !== name || prev.subject !== subject || prev.weightage !== weightage;
        baseList[idx] = changed
          ? Object.assign({}, prev, {
              name: name,
              subject: subject,
              weightage: weightage,
              updatedAt: ts,
            })
          : prev;
        preservedCount += 1;
        continue;
      }

      if (baseList.length >= LIMITS.MAX_TOPICS) {
        break;
      }

      const subjKey = subject.toLowerCase();
      const nextOrder =
        maxOrderBySubject[subjKey] === undefined ? 0 : maxOrderBySubject[subjKey] + 1;
      maxOrderBySubject[subjKey] = nextOrder;

      const created = normalizeTopic(
        {
          id: createUuid(),
          subject: subject,
          name: name,
          status: DEFAULT_TOPIC_STATUS,
          weightage: weightage,
          order: nextOrder,
          hidden: false,
          packTopicKey: packKey,
          lastRevisedAt: null,
          lastConfidence: null,
          createdAt: ts,
          updatedAt: ts,
        },
        ts
      );
      if (created) {
        indexByPackKey[packKey] = baseList.length;
        baseList.push(created);
        addedCount += 1;
      }
    }

    return {
      topics: baseList,
      addedCount: addedCount,
      preservedCount: preservedCount,
    };
  }

  function normalizeConfidenceLevel(rawConfidence) {
    if (typeof rawConfidence === "string") {
      const trimmed = rawConfidence.trim().toLowerCase();
      if (VALID_CONFIDENCE_LEVELS.indexOf(trimmed) !== -1) {
        return trimmed;
      }
    }
    return null;
  }

  function normalizeTopic(raw, nowOrOptions) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return null;
    }
    const opts = resolveNormalizerOptions(nowOrOptions);
    const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
    if (subject.length === 0 || subject.length > LIMITS.MAX_SUBJECT_LENGTH) {
      return null;
    }
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    if (name.length === 0 || name.length > LIMITS.MAX_TOPIC_NAME_LENGTH) {
      return null;
    }

    const id =
      typeof raw.id === "string" && raw.id.trim().length > 0
        ? raw.id.trim()
        : createUuid(opts.crypto);

    const status = normalizeTopicStatus(raw.status);
    let weightage = 3;
    if (typeof raw.weightage === "number" && Number.isFinite(raw.weightage)) {
      weightage = Math.max(1, Math.min(5, Math.round(raw.weightage)));
    }

    let order = 0;
    if (typeof raw.order === "number" && Number.isFinite(raw.order) && raw.order >= 0) {
      order = Math.floor(raw.order);
    }

    const hidden = raw.hidden === true;
    const packTopicKey =
      typeof raw.packTopicKey === "string" && raw.packTopicKey.trim().length > 0
        ? raw.packTopicKey.trim()
        : null;
    const lastRevisedAt =
      typeof raw.lastRevisedAt === "number" &&
      Number.isFinite(raw.lastRevisedAt) &&
      raw.lastRevisedAt >= 0
        ? raw.lastRevisedAt
        : null;
    const lastConfidence = normalizeConfidenceLevel(raw.lastConfidence);

    const createdAt =
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) && raw.createdAt >= 0
        ? raw.createdAt
        : opts.nowMs;
    const updatedAt =
      typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0
        ? raw.updatedAt
        : createdAt;

    const topic = {
      id: id,
      subject: subject,
      name: name,
      status: status,
      weightage: weightage,
      order: order,
      hidden: hidden,
      packTopicKey: packTopicKey,
      lastRevisedAt: lastRevisedAt,
      lastConfidence: lastConfidence,
      createdAt: createdAt,
      updatedAt: updatedAt,
    };
    const targetMinutes = normalizeTopicTarget(raw.targetMinutes);
    if (targetMinutes !== null) {
      topic.targetMinutes = targetMinutes;
    }
    return topic;
  }

  function normalizeTopics(list, nowOrOptions) {
    if (!Array.isArray(list)) {
      return [];
    }
    const opts = resolveNormalizerOptions(nowOrOptions);
    const byId = Object.create(null);
    const orderKeys = [];
    for (let i = 0; i < list.length && orderKeys.length < LIMITS.MAX_TOPICS; i += 1) {
      const normalized = normalizeTopic(list[i], opts);
      if (!normalized) {
        continue;
      }
      if (!byId[normalized.id]) {
        orderKeys.push(normalized.id);
        byId[normalized.id] = normalized;
      } else if (normalized.updatedAt > byId[normalized.id].updatedAt) {
        byId[normalized.id] = normalized;
      }
    }
    return orderKeys.map(function (id) {
      return byId[id];
    });
  }

  function normalizePlannedItem(raw, opts) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return null;
    }
    const subject = typeof raw.subject === "string" ? raw.subject.trim() : "";
    if (subject.length === 0 || subject.length > LIMITS.MAX_SUBJECT_LENGTH) {
      return null;
    }
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (title.length === 0 || title.length > LIMITS.MAX_TOPIC_NAME_LENGTH) {
      return null;
    }
    const id =
      typeof raw.id === "string" && raw.id.trim().length > 0
        ? raw.id.trim()
        : createUuid(opts.crypto);
    const topicId =
      typeof raw.topicId === "string" && raw.topicId.trim().length > 0
        ? raw.topicId.trim()
        : null;
    let targetMinutes = 60;
    if (typeof raw.targetMinutes === "number" && Number.isFinite(raw.targetMinutes)) {
      targetMinutes = Math.max(
        LIMITS.MIN_PLANNED_MINUTES,
        Math.min(LIMITS.MAX_PLANNED_MINUTES, Math.round(raw.targetMinutes))
      );
    }
    let status = DEFAULT_PLANNED_ITEM_STATUS;
    if (typeof raw.status === "string") {
      const trimmedStatus = raw.status.trim().toLowerCase();
      if (VALID_PLANNED_ITEM_STATUSES.indexOf(trimmedStatus) !== -1) {
        status = trimmedStatus;
      }
    }
    const movedToWeek =
      typeof raw.movedToWeek === "string" && isValidDateString(raw.movedToWeek.trim())
        ? raw.movedToWeek.trim()
        : null;

    return {
      id: id,
      subject: subject,
      topicId: topicId,
      title: title,
      targetMinutes: targetMinutes,
      status: status,
      movedToWeek: movedToWeek,
    };
  }

  function normalizeWeeklyReview(raw, nowOrOptions) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return null;
    }
    const opts = resolveNormalizerOptions(nowOrOptions);
    const weekStart = typeof raw.weekStart === "string" ? raw.weekStart.trim() : "";
    if (!isValidDateString(weekStart)) {
      return null;
    }

    const plannedItems = [];
    if (Array.isArray(raw.plannedItems)) {
      const seenItemIds = Object.create(null);
      for (let i = 0; i < raw.plannedItems.length; i += 1) {
        const cleanItem = normalizePlannedItem(raw.plannedItems[i], opts);
        if (!cleanItem || seenItemIds[cleanItem.id]) {
          continue;
        }
        seenItemIds[cleanItem.id] = true;
        plannedItems.push(cleanItem);
      }
    }

    const reflectionNote =
      typeof raw.reflectionNote === "string"
        ? raw.reflectionNote.trim().slice(0, LIMITS.MAX_REFLECTION_NOTE_LENGTH)
        : "";
    const completedAt =
      typeof raw.completedAt === "number" &&
      Number.isFinite(raw.completedAt) &&
      raw.completedAt >= 0
        ? raw.completedAt
        : null;
    const createdAt =
      typeof raw.createdAt === "number" && Number.isFinite(raw.createdAt) && raw.createdAt >= 0
        ? raw.createdAt
        : opts.nowMs;
    const updatedAt =
      typeof raw.updatedAt === "number" && Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0
        ? raw.updatedAt
        : createdAt;

    return {
      weekStart: weekStart,
      plannedItems: plannedItems,
      reflectionNote: reflectionNote,
      completedAt: completedAt,
      createdAt: createdAt,
      updatedAt: updatedAt,
    };
  }

  function normalizeWeeklyReviews(list, nowOrOptions) {
    if (!Array.isArray(list)) {
      return [];
    }
    const opts = resolveNormalizerOptions(nowOrOptions);
    const byWeek = Object.create(null);
    const orderKeys = [];
    for (let i = 0; i < list.length && orderKeys.length < LIMITS.MAX_WEEKLY_REVIEWS; i += 1) {
      const normalized = normalizeWeeklyReview(list[i], opts);
      if (!normalized) {
        continue;
      }
      if (!byWeek[normalized.weekStart]) {
        orderKeys.push(normalized.weekStart);
        byWeek[normalized.weekStart] = normalized;
      } else if (normalized.updatedAt > byWeek[normalized.weekStart].updatedAt) {
        byWeek[normalized.weekStart] = normalized;
      }
    }
    return orderKeys.map(function (weekStart) {
      return byWeek[weekStart];
    });
  }

  function normalizeActivePackId(raw) {
    if (typeof raw !== "string") {
      return null;
    }
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed.slice(0, 64) : null;
  }

  function normalizeActivePackVersion(raw) {
    if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) {
      return null;
    }
    return raw;
  }

  function normalizeSetupMode(raw) {
    if (typeof raw !== "string") {
      return null;
    }
    const trimmed = raw.trim().toLowerCase();
    return VALID_SETUP_MODES.indexOf(trimmed) !== -1 ? trimmed : null;
  }

  function normalizeSetupCompletedAt(raw) {
    if (typeof raw !== "string") {
      return null;
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) {
      return null;
    }
    return Number.isFinite(Date.parse(trimmed)) ? trimmed : null;
  }

  function normalizeSkippedToday(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return null;
    }
    const date = typeof raw.date === "string" ? raw.date.trim() : "";
    if (!isValidDateString(date)) {
      return null;
    }
    const topicIds = [];
    const seen = Object.create(null);
    if (Array.isArray(raw.topicIds)) {
      for (let i = 0; i < raw.topicIds.length; i += 1) {
        const val = typeof raw.topicIds[i] === "string" ? raw.topicIds[i].trim() : "";
        if (val.length > 0 && !seen[val]) {
          seen[val] = true;
          topicIds.push(val);
        }
      }
    }
    return { date: date, topicIds: topicIds };
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    LIMITS: LIMITS,
    isValidExamDate: isValidExamDate,
    DEFAULT_LABELS: DEFAULT_LABELS,
    DEFAULT_GOAL_MINUTES: DEFAULT_GOAL_MINUTES,
    MIN_SESSION_DURATION_SECONDS: MIN_SESSION_DURATION_SECONDS,
    STREAK_MIN_MINUTES: STREAK_MIN_MINUTES,
    SCHEMA_VERSION: SCHEMA_VERSION,
    BACKUP_VERSION: BACKUP_VERSION,
    VALID_TOPIC_STATUSES: VALID_TOPIC_STATUSES,
    DEFAULT_TOPIC_STATUS: DEFAULT_TOPIC_STATUS,
    TOPIC_STATUS_LABELS: TOPIC_STATUS_LABELS,
    VALID_CONFIDENCE_LEVELS: VALID_CONFIDENCE_LEVELS,
    CONFIDENCE_LABELS: CONFIDENCE_LABELS,
    VALID_PLANNED_ITEM_STATUSES: VALID_PLANNED_ITEM_STATUSES,
    VALID_SETUP_MODES: VALID_SETUP_MODES,
    VALID_SESSION_MODES: VALID_SESSION_MODES,
    DEFAULT_STUDY_MODE: DEFAULT_STUDY_MODE,
    VALID_AMBIENT_MODES: VALID_AMBIENT_MODES,
    DEFAULT_AUDIO_PREFS: DEFAULT_AUDIO_PREFS,
    SESSION_MODE_LABELS: SESSION_MODE_LABELS,
    VALID_TIMER_MODES: VALID_TIMER_MODES,
    COUNTDOWN_PRESETS_MINUTES: COUNTDOWN_PRESETS_MINUTES,
    DEFAULT_COUNTDOWN_MINUTES: DEFAULT_COUNTDOWN_MINUTES,
    HEATMAP_DEFAULT_WEEKS: HEATMAP_DEFAULT_WEEKS,
    HEATMAP_WEEKS: HEATMAP_WEEKS,
    SUBJECT_INKS: SUBJECT_INKS,
    EXAM_PRESETS: EXAM_PRESETS,
    padTwoDigits: padTwoDigits,
    getLocalDateString: getLocalDateString,
    isValidDateString: isValidDateString,
    getMsUntilNextLocalMidnight: getMsUntilNextLocalMidnight,
    formatReadableDate: formatReadableDate,
    getActiveSubjectInkMap: getActiveSubjectInkMap,
    getSubjectInk: getSubjectInk,
    createUuid: createUuid,
    hasLabelCaseInsensitive: hasLabelCaseInsensitive,
    normalizeSessionMode: normalizeSessionMode,
    formatSessionModeLabel: formatSessionModeLabel,
    normalizeSessionNote: normalizeSessionNote,
    isOfflineSession: isOfflineSession,
    validateLabelRename: validateLabelRename,
    normalizeTimerMode: normalizeTimerMode,
    normalizeCountdownMinutes: normalizeCountdownMinutes,
    normalizeStudyBlockMinutes: normalizeStudyBlockMinutes,
    SEQUENCE_PRESETS: SEQUENCE_PRESETS,
    buildSequencePreset: buildSequencePreset,
    normalizeSequenceStep: normalizeSequenceStep,
    normalizeSequenceSteps: normalizeSequenceSteps,
    reorderSequenceSteps: reorderSequenceSteps,
    getSequenceStepSummary: getSequenceStepSummary,
    getSequenceRunTotals: getSequenceRunTotals,
    advanceSequenceRun: advanceSequenceRun,
    getRecommendedPlan: getRecommendedPlan,
    buildAutoSequence: buildAutoSequence,
    hasLegacyUserData: hasLegacyUserData,
    normalizeOnboardingCompleted: normalizeOnboardingCompleted,
    shouldShowOnboarding: shouldShowOnboarding,
    detectInstallPlatform: detectInstallPlatform,
    normalizeInstallBannerDismissed: normalizeInstallBannerDismissed,
    shouldShowInstallBanner: shouldShowInstallBanner,
    getOnboardingStepCount: getOnboardingStepCount,
    getInstallUiState: getInstallUiState,
    minutesToHoursMinutes: minutesToHoursMinutes,
    hoursMinutesToMinutes: hoursMinutesToMinutes,
    fmtHourValue: fmtHourValue,
    fmtHours: fmtHours,
    fmtCompactHours: fmtCompactHours,
    fmtRatio: fmtRatio,
    fmtSessionDur: fmtSessionDur,
    formatClockDisplay: formatClockDisplay,
    getPresetExamDate: getPresetExamDate,
    nudgeMinutes: nudgeMinutes,
    addSequenceRound: addSequenceRound,
    removeSequenceStep: removeSequenceStep,
    findNeighbourRound: findNeighbourRound,
    getTopicMemory: getTopicMemory,
    getMissedTimes: getMissedTimes,
    buildSyllabusMap: buildSyllabusMap,
    pickNextTopics: pickNextTopics,
    getSyllabusPace: getSyllabusPace,
    getHoursPerDay: getHoursPerDay,
    scaleLabelTargets: scaleLabelTargets,
    isBackupDue: isBackupDue,
    toggleNewsDay: toggleNewsDay,
    isDailySubject: isDailySubject,
    normalizePlanner: normalizePlanner,
    isPlannedOn: isPlannedOn,
    getDayPlan: getDayPlan,
    getTopicsToRevise: getTopicsToRevise,
    getUntouchedSubjects: getUntouchedSubjects,
    isNewInstall: isNewInstall,
    getFixFirst: getFixFirst,
    addPlanItem: addPlanItem,
    updatePlanItem: updatePlanItem,
    removePlanItem: removePlanItem,
    getUnfinishedPlan: getUnfinishedPlan,
    getUpNext: getUpNext,
    fillPlanWeek: fillPlanWeek,
    getDueReminder: getDueReminder,
    setTopicHours: setTopicHours,
    formatPercent: formatPercent,
    addSequenceBlock: addSequenceBlock,
    setSequenceRounds: setSequenceRounds,
    setSequenceBreaks: setSequenceBreaks,
    setSequenceStepType: setSequenceStepType,
    getCoverageForecast: getCoverageForecast,
    formatCountdownPillText: formatCountdownPillText,
    normalizeExam: normalizeExam,
    getExamCountdown: getExamCountdown,
    getUnmatchedSessionSubjects: getUnmatchedSessionSubjects,
    planExamPresetSwitch: planExamPresetSwitch,
    normalizeLabelTargets: normalizeLabelTargets,
    syncLabelTargetsOnDelete: syncLabelTargetsOnDelete,
    syncLabelTargetsOnRename: syncLabelTargetsOnRename,
    renameSubjectAcrossState: renameSubjectAcrossState,
    parseTargetHoursToMinutes: parseTargetHoursToMinutes,
    formatTargetHours: formatTargetHours,
    isValidActiveSession: isValidActiveSession,
    normalizeActiveSession: normalizeActiveSession,
    normalizeLabels: normalizeLabels,
    normalizeGoalMinutes: normalizeGoalMinutes,
    normalizeThemePreference: normalizeThemePreference,
    normalizeKeepAwake: normalizeKeepAwake,
    normalizeSoundEnabled: normalizeSoundEnabled,
    normalizeAudioPrefs: normalizeAudioPrefs,
    normalizeClockScale: normalizeClockScale,
    buildShareCard: buildShareCard,
    normalizeSequenceRun: normalizeSequenceRun,
    matchSequenceRun: matchSequenceRun,
    getCountdownEndMs: getCountdownEndMs,
    addLocalDays: addLocalDays,
    getRecommendedBreakMinutes: getRecommendedBreakMinutes,
    getBreakCountdownState: getBreakCountdownState,
    normalizeBreakSession: normalizeBreakSession,
    getSessionFingerprint: getSessionFingerprint,
    normalizeSessionRecord: normalizeSessionRecord,
    isValidSession: isValidSession,
    migrateLegacyLocalStorageSnapshot: migrateLegacyLocalStorageSnapshot,
    getElapsedMilliseconds: getElapsedMilliseconds,
    createRunningSession: createRunningSession,
    pauseRunningSession: pauseRunningSession,
    resumePausedSession: resumePausedSession,
    computeFinishOutcome: computeFinishOutcome,
    calculateDailyGoalRingProgress: calculateDailyGoalRingProgress,
    getCountdownState: getCountdownState,
    calculateTotalSeconds: calculateTotalSeconds,
    calculateTimedOfflineSplit: calculateTimedOfflineSplit,
    formatTimedOfflineSplit: formatTimedOfflineSplit,
    groupSecondsByDate: groupSecondsByDate,
    calculateStreak: calculateStreak,
    calculateBestStreak: calculateBestStreak,
    getStreakInfo: getStreakInfo,
    countSessionsInDates: countSessionsInDates,
    getHeatmapLevel: getHeatmapLevel,
    getHeatmapWeeksCount: getHeatmapWeeksCount,
    buildHeatmapGrid: buildHeatmapGrid,
    formatStudyLogDateHeader: formatStudyLogDateHeader,
    groupSessionsForLog: groupSessionsForLog,
    calculateSubjectBreakdown: calculateSubjectBreakdown,
    getWeekGrid: getWeekGrid,
    calculateModeSplit: calculateModeSplit,
    getLastNDaysDateStrings: getLastNDaysDateStrings,
    getElapsedWindowDays: getElapsedWindowDays,
    formatNonZeroHours: formatNonZeroHours,
    calculateDailyAverage: calculateDailyAverage,
    calculateExamPaceProjection: calculateExamPaceProjection,
    validateManualSessionInput: validateManualSessionInput,
    createManualSessionRecord: createManualSessionRecord,
    updateSessionRecord: updateSessionRecord,
    validateMockTestInput: validateMockTestInput,
    normalizeMockTestRecord: normalizeMockTestRecord,
    createMockTestRecord: createMockTestRecord,
    updateMockTestRecord: updateMockTestRecord,
    sortMockTests: sortMockTests,
    getMockTestStats: getMockTestStats,
    normalizeRevisionItem: normalizeRevisionItem,
    createRevisionItem: createRevisionItem,
    getDueRevisions: getDueRevisions,
    getUpcomingRevisions: getUpcomingRevisions,
    completeRevisionItem: completeRevisionItem,
    snoozeRevisionItem: snoozeRevisionItem,
    sessionsToCsv: sessionsToCsv,
    resolveCrossTabActiveSession: resolveCrossTabActiveSession,
    isCrossTabSyncMessage: isCrossTabSyncMessage,
    buildBackupPayload: buildBackupPayload,
    validateAndMigrateBackup: validateAndMigrateBackup,
    mergeLabels: mergeLabels,
    mergeSessions: mergeSessions,
    mergeByUpdatedAt: mergeByUpdatedAt,
    mergeImportedBackup: mergeImportedBackup,
    normalizeTopicStatus: normalizeTopicStatus,
    formatTopicStatus: formatTopicStatus,
    createTopicRecord: createTopicRecord,
    setTopicStatus: setTopicStatus,
    toggleTopicHidden: toggleTopicHidden,
    reorderTopicWithinSubject: reorderTopicWithinSubject,
    getSyllabusCoverageStats: getSyllabusCoverageStats,
    applyExamPackTopics: applyExamPackTopics,
    normalizeConfidenceLevel: normalizeConfidenceLevel,
    formatConfidenceLabel: formatConfidenceLabel,
    syncTopicConfidenceFromSession: syncTopicConfidenceFromSession,
    normalizeTopic: normalizeTopic,
    normalizeTopics: normalizeTopics,
    normalizeWeeklyReview: normalizeWeeklyReview,
    normalizeWeeklyReviews: normalizeWeeklyReviews,
    normalizeActivePackId: normalizeActivePackId,
    normalizeActivePackVersion: normalizeActivePackVersion,
    normalizeSetupMode: normalizeSetupMode,
    normalizeSetupCompletedAt: normalizeSetupCompletedAt,
    normalizeSkippedToday: normalizeSkippedToday,
  };
});
