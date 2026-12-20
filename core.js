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
  };

  const DEFAULT_LABELS = ["Coding", "Study", "Editing", "Other"];
  const DEFAULT_GOAL_MINUTES = 60;
  const MIN_SESSION_DURATION_SECONDS = 10;

  // Schema & backup versions
  const SCHEMA_VERSION = 1;
  const BACKUP_VERSION = 2;

  const VALID_SESSION_MODES = ["learn", "revise", "practice"];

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

  function normalizeSessionNote(rawNote) {
    if (typeof rawNote === "string") {
      return rawNote;
    }
    return "";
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

    return {
      label: rawSession.label.trim(),
      status: rawSession.status,
      startedAt: rawSession.status === "running" ? rawSession.startedAt : null,
      elapsedBeforePauseMs: rawSession.elapsedBeforePauseMs,
    };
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
      if (trimmed.length === 0) {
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
      rawGoal >= 1
    ) {
      return { goalMinutes: rawGoal, resetToDefault: false };
    }
    return { goalMinutes: DEFAULT_GOAL_MINUTES, resetToDefault: true };
  }

  function normalizeThemePreference(rawTheme) {
    if (rawTheme === "light" || rawTheme === "dark") {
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

  function createRunningSession(label, nowMs) {
    const startTime = typeof nowMs === "number" ? nowMs : Date.now();
    return {
      label: label,
      status: "running",
      startedAt: startTime,
      elapsedBeforePauseMs: 0,
    };
  }

  function pauseRunningSession(session, nowMs) {
    if (session === null || session.status !== "running") {
      return session;
    }

    return {
      label: session.label,
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: getElapsedMilliseconds(session, nowMs),
    };
  }

  function resumePausedSession(session, nowMs) {
    if (session === null || session.status !== "paused") {
      return session;
    }

    const startTime = typeof nowMs === "number" ? nowMs : Date.now();
    return {
      label: session.label,
      status: "running",
      startedAt: startTime,
      elapsedBeforePauseMs: session.elapsedBeforePauseMs,
    };
  }

  function computeFinishOutcome(activeSession, nowMs, options) {
    if (activeSession === null || activeSession === undefined) {
      return null;
    }

    const opts = options || {};
    const referenceNow = typeof nowMs === "number" ? nowMs : Date.now();
    const previousActiveSession = {
      label: activeSession.label,
      status: activeSession.status,
      startedAt: activeSession.startedAt,
      elapsedBeforePauseMs: activeSession.elapsedBeforePauseMs,
    };

    const elapsedMs = getElapsedMilliseconds(previousActiveSession, referenceNow);
    const durationSeconds = Math.floor(elapsedMs / 1000);

    if (durationSeconds < MIN_SESSION_DURATION_SECONDS) {
      return {
        shouldSave: false,
        durationSeconds: durationSeconds,
        savedSession: null,
        previousActiveSession: previousActiveSession,
      };
    }

    const savedSession = {
      id: createUuid(opts.crypto),
      date: getLocalDateString(new Date(referenceNow)),
      label: previousActiveSession.label,
      durationSeconds: durationSeconds,
      createdAt: referenceNow,
      mode: null,
      note: "",
    };

    return {
      shouldSave: true,
      durationSeconds: durationSeconds,
      savedSession: savedSession,
      previousActiveSession: previousActiveSession,
    };
  }

  function calculateTotalSeconds(sessions) {
    let total = 0;
    for (let i = 0; i < sessions.length; i += 1) {
      total += sessions[i].durationSeconds;
    }
    return total;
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

  function calculateStreak(sessions, goalMinutes, referenceDate) {
    const goalSeconds = goalMinutes * 60;
    const totalsByDate = groupSecondsByDate(sessions);

    // Anchor at local noon so subtracting days is DST-safe.
    const cursorDate = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    cursorDate.setHours(12, 0, 0, 0);

    const todayKey = getLocalDateString(cursorDate);
    if ((totalsByDate[todayKey] || 0) < goalSeconds) {
      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    let streak = 0;
    while (true) {
      const key = getLocalDateString(cursorDate);
      if ((totalsByDate[key] || 0) < goalSeconds) {
        break;
      }
      streak += 1;
      cursorDate.setDate(cursorDate.getDate() - 1);
    }

    return streak;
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

    const goalMinutes = normalizeGoalMinutes(opts.goalMinutes).goalMinutes;
    const labels = normalizeLabels(opts.labels).labels;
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
    };
  }

  function validateAndMigrateBackup(parsed, options) {
    const opts = options || {};

    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { valid: false, error: "Backup must be a JSON object." };
    }

    if (
      parsed.version !== undefined &&
      (typeof parsed.version !== "number" || !Number.isInteger(parsed.version) || parsed.version < 1)
    ) {
      return { valid: false, error: "version must be a positive integer." };
    }

    if (
      typeof parsed.goalMinutes !== "number" ||
      !Number.isInteger(parsed.goalMinutes) ||
      parsed.goalMinutes < 1
    ) {
      return { valid: false, error: "goalMinutes must be a whole number of at least 1." };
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

    return {
      valid: true,
      data: {
        version: parsed.version !== undefined ? parsed.version : 1,
        goalMinutes: parsed.goalMinutes,
        labels: cleanLabels,
        sessions: cleanSessions,
      },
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

  function mergeImportedBackup(currentState, validationResult) {
    const current = currentState || {};
    const importedData = validationResult.data;
    const sessionMerge = mergeSessions(
      current.sessions,
      importedData.sessions,
      validationResult.sessionMeta
    );
    const mergedLabels = mergeLabels(current.labels, importedData.labels);

    return {
      goalMinutes: importedData.goalMinutes,
      labels: mergedLabels,
      sessions: sessionMerge.sessions,
      addedCount: sessionMerge.addedCount,
      skippedDuplicateCount: sessionMerge.skippedDuplicateCount,
      importedTotalCount: importedData.sessions.length,
    };
  }

  return {
    STORAGE_KEYS: STORAGE_KEYS,
    DEFAULT_LABELS: DEFAULT_LABELS,
    DEFAULT_GOAL_MINUTES: DEFAULT_GOAL_MINUTES,
    MIN_SESSION_DURATION_SECONDS: MIN_SESSION_DURATION_SECONDS,
    SCHEMA_VERSION: SCHEMA_VERSION,
    BACKUP_VERSION: BACKUP_VERSION,
    VALID_SESSION_MODES: VALID_SESSION_MODES,
    padTwoDigits: padTwoDigits,
    getLocalDateString: getLocalDateString,
    isValidDateString: isValidDateString,
    createUuid: createUuid,
    hasLabelCaseInsensitive: hasLabelCaseInsensitive,
    normalizeSessionMode: normalizeSessionMode,
    normalizeSessionNote: normalizeSessionNote,
    isValidActiveSession: isValidActiveSession,
    normalizeActiveSession: normalizeActiveSession,
    normalizeLabels: normalizeLabels,
    normalizeGoalMinutes: normalizeGoalMinutes,
    normalizeThemePreference: normalizeThemePreference,
    normalizeKeepAwake: normalizeKeepAwake,
    getSessionFingerprint: getSessionFingerprint,
    normalizeSessionRecord: normalizeSessionRecord,
    isValidSession: isValidSession,
    migrateLegacyLocalStorageSnapshot: migrateLegacyLocalStorageSnapshot,
    getElapsedMilliseconds: getElapsedMilliseconds,
    createRunningSession: createRunningSession,
    pauseRunningSession: pauseRunningSession,
    resumePausedSession: resumePausedSession,
    computeFinishOutcome: computeFinishOutcome,
    calculateTotalSeconds: calculateTotalSeconds,
    groupSecondsByDate: groupSecondsByDate,
    calculateStreak: calculateStreak,
    buildBackupPayload: buildBackupPayload,
    validateAndMigrateBackup: validateAndMigrateBackup,
    mergeLabels: mergeLabels,
    mergeSessions: mergeSessions,
    mergeImportedBackup: mergeImportedBackup,
  };
});
