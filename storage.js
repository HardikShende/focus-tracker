// ==========================================================================
// Daily Focus Tracker — IndexedDB Storage Layer with Schema Migrations,
// One-Time localStorage Migration, Graceful Fallback & Persistent Storage
// Works in both browsers (classic script) and Node/Vitest (CommonJS require).
// ==========================================================================
(function (root, factory) {
  let core = root && root.DFTCore ? root.DFTCore : null;
  if (!core && typeof require === "function") {
    core = require("./core.js");
  }
  const api = factory(core);
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.DFTStorage = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (DFTCore) {
  "use strict";

  const DB_NAME = "dft_db";
  const DB_VERSION = 2;
  const IDB_BLOCKED_CODE = "IDB_BLOCKED";
  const IDB_BLOCKED_MESSAGE =
    "Database access is blocked by another open Paperlamp tab. Close other Paperlamp tabs and reload to load your saved data.";
  const IDB_VERSION_CHANGE_MESSAGE =
    "Paperlamp was updated in another tab. Reload this page to keep saving your data safely.";

  function createBlockedError(message) {
    const err = new Error(message || IDB_BLOCKED_MESSAGE);
    err.name = "BlockedError";
    err.code = IDB_BLOCKED_CODE;
    return err;
  }

  function isBlockedError(error) {
    return Boolean(
      error && (error.code === IDB_BLOCKED_CODE || error.name === "BlockedError")
    );
  }

  const STORES = {
    SESSIONS: "sessions",
    LABELS: "labels",
    SETTINGS: "settings",
    ACTIVE_SESSION: "activeSession",
    META: "meta",
    TOPICS: "topics",
    WEEKLY_REVIEWS: "weeklyReviews",
  };

  const LABELS_RECORD_ID = "list";
  const ACTIVE_SESSION_RECORD_ID = "current";

  // Explicit versioned schema migration runner executed inside onupgradeneeded.
  function applySchemaMigrations(db, oldVersion) {
    if (oldVersion < 1) {
      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        const sessionsStore = db.createObjectStore(STORES.SESSIONS, { keyPath: "id" });
        sessionsStore.createIndex("by_date", "date", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.LABELS)) {
        db.createObjectStore(STORES.LABELS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: "key" });
      }
      if (!db.objectStoreNames.contains(STORES.ACTIVE_SESSION)) {
        db.createObjectStore(STORES.ACTIVE_SESSION, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.META)) {
        db.createObjectStore(STORES.META, { keyPath: "key" });
      }
    }
    if (oldVersion < 2) {
      if (!db.objectStoreNames.contains(STORES.TOPICS)) {
        const topicsStore = db.createObjectStore(STORES.TOPICS, { keyPath: "id" });
        topicsStore.createIndex("by_subject", "subject", { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.WEEKLY_REVIEWS)) {
        db.createObjectStore(STORES.WEEKLY_REVIEWS, { keyPath: "weekStart" });
      }
    }
    // Future migrations go here: if (oldVersion < 3) { ... }
  }

  function requestToPromise(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () {
        resolve(request.result);
      };
      request.onerror = function () {
        reject(request.error || new Error("IndexedDB request failed."));
      };
    });
  }

  function transactionToPromise(transaction) {
    return new Promise(function (resolve, reject) {
      transaction.oncomplete = function () {
        resolve();
      };
      transaction.onerror = function () {
        reject(transaction.error || new Error("IndexedDB transaction failed."));
      };
      transaction.onabort = function () {
        reject(transaction.error || new Error("IndexedDB transaction aborted."));
      };
    });
  }

  function openDatabase(indexedDBFactory, options) {
    const opts = options || {};
    const onVersionChange =
      typeof opts.onVersionChange === "function" ? opts.onVersionChange : null;

    return new Promise(function (resolve, reject) {
      if (!indexedDBFactory || typeof indexedDBFactory.open !== "function") {
        reject(new Error("IndexedDB is unavailable."));
        return;
      }

      let settled = false;
      let request = null;

      try {
        request = indexedDBFactory.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }

      request.onupgradeneeded = function (event) {
        const db = event.target.result;
        const oldVersion = typeof event.oldVersion === "number" ? event.oldVersion : 0;
        applySchemaMigrations(db, oldVersion, DB_VERSION, event.target.transaction);
      };

      request.onsuccess = function () {
        const openedDb = request.result;
        if (settled) {
          openedDb.close();
          return;
        }
        settled = true;
        openedDb.onversionchange = function () {
          try {
            openedDb.close();
          } catch (error) {
            // Ignore close errors during version change.
          }
          if (onVersionChange) {
            onVersionChange(IDB_VERSION_CHANGE_MESSAGE, openedDb);
          }
        };
        resolve(openedDb);
      };

      request.onerror = function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(request.error || new Error("Failed to open IndexedDB."));
      };

      request.onblocked = function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(createBlockedError(IDB_BLOCKED_MESSAGE));
      };
    });
  }

  function readLegacyLocalStorageSnapshot(localStorageObj) {
    const keys = DFTCore.STORAGE_KEYS;
    const warnings = [];

    function safeGet(key) {
      if (!localStorageObj || typeof localStorageObj.getItem !== "function") {
        return null;
      }
      try {
        return localStorageObj.getItem(key);
      } catch (error) {
        warnings.push("Browser storage is unavailable. Changes may not persist after refreshing.");
        return null;
      }
    }

    return {
      snapshot: {
        labels: safeGet(keys.LABELS),
        goalMinutes: safeGet(keys.GOAL_MINUTES),
        sessions: safeGet(keys.SESSIONS),
        activeSession: safeGet(keys.ACTIVE_SESSION),
        theme: safeGet(keys.THEME),
        keepAwake: safeGet(keys.KEEP_AWAKE),
      },
      warnings: warnings,
    };
  }

  function mirrorThemeToLocalStorage(localStorageObj, preference) {
    if (!localStorageObj) {
      return false;
    }
    try {
      if (preference === "light" || preference === "dark") {
        localStorageObj.setItem(DFTCore.STORAGE_KEYS.THEME, preference);
      } else {
        localStorageObj.removeItem(DFTCore.STORAGE_KEYS.THEME);
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  // Safely request persistent storage without ever throwing or blocking boot.
  function requestPersistentStorage(navigatorObj) {
    const nav =
      navigatorObj !== undefined
        ? navigatorObj
        : typeof globalThis !== "undefined"
          ? globalThis.navigator
          : null;

    try {
      if (
        nav &&
        nav.storage &&
        typeof nav.storage.persist === "function"
      ) {
        const result = nav.storage.persist();
        if (result && typeof result.then === "function") {
          return result
            .then(function (granted) {
              return Boolean(granted);
            })
            .catch(function () {
              return false;
            });
        }
        return Promise.resolve(Boolean(result));
      }
    } catch (error) {
      return Promise.resolve(false);
    }

    return Promise.resolve(false);
  }

  function createStorageClient(options) {
    const opts = options || {};
    const indexedDBFactory =
      opts.indexedDB !== undefined
        ? opts.indexedDB
        : typeof globalThis !== "undefined"
          ? globalThis.indexedDB
          : null;
    const localStorageObj =
      opts.localStorage !== undefined
        ? opts.localStorage
        : typeof globalThis !== "undefined"
          ? globalThis.localStorage
          : null;
    const cryptoObj = opts.crypto;
    const nowFn =
      typeof opts.now === "function"
        ? opts.now
        : function () {
            return new Date();
          };
    const onVersionChangeCb =
      typeof opts.onVersionChange === "function" ? opts.onVersionChange : null;
    const onBlockedCb = typeof opts.onBlocked === "function" ? opts.onBlocked : null;

    let db = null;
    let backend = "localstorage";
    const memoryStore = Object.create(null);

    function canUseLocalStorage() {
      if (!localStorageObj || typeof localStorageObj.getItem !== "function" || typeof localStorageObj.setItem !== "function") {
        return false;
      }
      const probeKey = "__dft_probe__";
      try {
        localStorageObj.setItem(probeKey, "1");
        if (typeof localStorageObj.removeItem === "function") {
          localStorageObj.removeItem(probeKey);
        }
        return true;
      } catch (error) {
        return false;
      }
    }

    function safeWriteLocalJson(key, value) {
      memoryStore[key] = value;
      if (!localStorageObj || typeof localStorageObj.setItem !== "function") {
        return backend === "memory";
      }
      try {
        localStorageObj.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        backend = "memory";
        return true;
      }
    }

    function safeRemoveLocal(key) {
      delete memoryStore[key];
      if (!localStorageObj || typeof localStorageObj.removeItem !== "function") {
        return backend === "memory";
      }
      try {
        localStorageObj.removeItem(key);
        return true;
      } catch (error) {
        backend = "memory";
        return true;
      }
    }

    function safeReadLocalJson(key, options) {
      if (backend === "memory" && Object.prototype.hasOwnProperty.call(memoryStore, key)) {
        return memoryStore[key];
      }
      if (!localStorageObj || typeof localStorageObj.getItem !== "function") {
        return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : undefined;
      }
      let raw = null;
      try {
        raw = localStorageObj.getItem(key);
      } catch (error) {
        backend = "memory";
        return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : undefined;
      }
      if (raw === null || raw === undefined) {
        return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : undefined;
      }
      try {
        return JSON.parse(raw);
      } catch (error) {
        if (options && options.allowRawString) {
          return raw;
        }
        return undefined;
      }
    }

    function readFallbackSettings(validLabels) {
      const keys = DFTCore.STORAGE_KEYS;
      const rawSoundEnabled = safeReadLocalJson(keys.SOUND_ENABLED);
      const rawAudioPrefs = safeReadLocalJson(keys.AUDIO_PREFS);
      const rawMockTests = safeReadLocalJson(keys.MOCK_TESTS);
      const rawRevisionQueue = safeReadLocalJson(keys.REVISION_QUEUE);
      const rawExam = safeReadLocalJson(keys.EXAM);
      const rawLabelTargets = safeReadLocalJson(keys.LABEL_TARGETS);
      const rawTimerMode = safeReadLocalJson(keys.TIMER_MODE, { allowRawString: true });
      const rawCountdownMinutes = safeReadLocalJson(keys.COUNTDOWN_MINUTES);
      const rawOnboardingCompleted = safeReadLocalJson(keys.ONBOARDING_COMPLETED);
      const rawInstallBannerDismissed = safeReadLocalJson(keys.INSTALL_BANNER_DISMISSED);
      const rawBreakSession = safeReadLocalJson(keys.BREAK_SESSION);
      const rawSequenceSteps = safeReadLocalJson(keys.SEQUENCE_STEPS);
      const rawLastStudyMode = safeReadLocalJson(keys.LAST_STUDY_MODE, { allowRawString: true });
      const rawLastBackupAt = safeReadLocalJson(keys.LAST_BACKUP_AT, { allowRawString: true });
      const rawActivePackId = safeReadLocalJson(keys.ACTIVE_PACK_ID, { allowRawString: true });
      const rawActivePackVersion = safeReadLocalJson(keys.ACTIVE_PACK_VERSION);
      const rawSetupMode = safeReadLocalJson(keys.SETUP_MODE, { allowRawString: true });
      const rawSetupCompletedAt = safeReadLocalJson(keys.SETUP_COMPLETED_AT, { allowRawString: true });
      const rawSkippedToday = safeReadLocalJson(keys.SKIPPED_TODAY);

      return {
        soundEnabled: DFTCore.normalizeSoundEnabled(rawSoundEnabled),
        audioPrefs: DFTCore.normalizeAudioPrefs(rawAudioPrefs),
        clockScale: DFTCore.normalizeClockScale(safeReadLocalJson(keys.CLOCK_SCALE)),
        planner: DFTCore.normalizePlanner(safeReadLocalJson(keys.PLANNER)),
        mockTests: normalizeMockTestsList(rawMockTests),
        revisionQueue: normalizeRevisionList(rawRevisionQueue),
        exam: DFTCore.normalizeExam(rawExam),
        labelTargets: DFTCore.normalizeLabelTargets(rawLabelTargets, validLabels),
        timerMode: DFTCore.normalizeTimerMode(rawTimerMode),
        countdownMinutes: DFTCore.normalizeCountdownMinutes(rawCountdownMinutes),
        sequenceSteps: DFTCore.normalizeSequenceSteps(
          rawSequenceSteps,
          validLabels,
          Array.isArray(validLabels) && validLabels.length > 0
            ? validLabels[0]
            : DFTCore.DEFAULT_LABELS[0]
        ),
        lastStudyMode: DFTCore.normalizeSessionMode(rawLastStudyMode) || DFTCore.DEFAULT_STUDY_MODE,
        lastBackupAt: typeof rawLastBackupAt === "string" && rawLastBackupAt.trim().length > 0 ? rawLastBackupAt.trim() : null,
        onboardingCompleted: DFTCore.normalizeOnboardingCompleted(rawOnboardingCompleted),
        installBannerDismissed: DFTCore.normalizeInstallBannerDismissed(rawInstallBannerDismissed),
        breakSession: DFTCore.normalizeBreakSession(rawBreakSession),
        sequenceRun: DFTCore.normalizeSequenceRun(safeReadLocalJson(keys.SEQUENCE_RUN)),
        activePackId: DFTCore.normalizeActivePackId(rawActivePackId),
        activePackVersion: DFTCore.normalizeActivePackVersion(rawActivePackVersion),
        setupMode: DFTCore.normalizeSetupMode(rawSetupMode),
        setupCompletedAt: DFTCore.normalizeSetupCompletedAt(rawSetupCompletedAt),
        skippedToday: DFTCore.normalizeSkippedToday(rawSkippedToday),
      };
    }

    function normalizeMockTestsList(rawList) {
      if (!Array.isArray(rawList)) {
        return [];
      }
      const clean = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const res = DFTCore.normalizeMockTestRecord(rawList[i], { crypto: cryptoObj, index: i });
        if (res.valid) {
          clean.push(res.mockTest);
        }
      }
      return clean;
    }

    function normalizeRevisionList(rawList) {
      if (!Array.isArray(rawList)) {
        return [];
      }
      const clean = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const res = DFTCore.normalizeRevisionItem(rawList[i], { crypto: cryptoObj, index: i });
        if (res.valid) {
          clean.push(res.item);
        }
      }
      return clean;
    }

    async function readMetaMap() {
      const tx = db.transaction([STORES.META], "readonly");
      const store = tx.objectStore(STORES.META);
      const records = await requestToPromise(store.getAll());
      const map = Object.create(null);
      for (let i = 0; i < records.length; i += 1) {
        map[records[i].key] = records[i].value;
      }
      return map;
    }

    async function readAllFromIdb() {
      const tx = db.transaction(
        [
          STORES.SESSIONS,
          STORES.LABELS,
          STORES.SETTINGS,
          STORES.ACTIVE_SESSION,
          STORES.META,
          STORES.TOPICS,
          STORES.WEEKLY_REVIEWS,
        ],
        "readonly"
      );

      const sessionsPromise = requestToPromise(tx.objectStore(STORES.SESSIONS).getAll());
      const labelsRecordPromise = requestToPromise(
        tx.objectStore(STORES.LABELS).get(LABELS_RECORD_ID)
      );
      const settingsRecordsPromise = requestToPromise(tx.objectStore(STORES.SETTINGS).getAll());
      const activeRecordPromise = requestToPromise(
        tx.objectStore(STORES.ACTIVE_SESSION).get(ACTIVE_SESSION_RECORD_ID)
      );
      const metaRecordsPromise = requestToPromise(tx.objectStore(STORES.META).getAll());
      const topicsPromise = requestToPromise(tx.objectStore(STORES.TOPICS).getAll());
      const weeklyReviewsPromise = requestToPromise(
        tx.objectStore(STORES.WEEKLY_REVIEWS).getAll()
      );

      const results = await Promise.all([
        sessionsPromise,
        labelsRecordPromise,
        settingsRecordsPromise,
        activeRecordPromise,
        metaRecordsPromise,
        topicsPromise,
        weeklyReviewsPromise,
      ]);

      const rawSessions = results[0] || [];
      const labelsRecord = results[1];
      const settingsRecords = results[2] || [];
      const activeRecord = results[3];
      const metaRecords = results[4] || [];
      const rawTopics = results[5] || [];
      const rawWeeklyReviews = results[6] || [];

      const settingsMap = Object.create(null);
      for (let i = 0; i < settingsRecords.length; i += 1) {
        settingsMap[settingsRecords[i].key] = settingsRecords[i].value;
      }

      const metaMap = Object.create(null);
      for (let i = 0; i < metaRecords.length; i += 1) {
        metaMap[metaRecords[i].key] = metaRecords[i].value;
      }

      const cleanSessions = [];
      for (let i = 0; i < rawSessions.length; i += 1) {
        const normalized = DFTCore.normalizeSessionRecord(rawSessions[i], {
          crypto: cryptoObj,
          index: i,
        });
        if (normalized.valid) {
          cleanSessions.push(normalized.session);
        }
      }

      const labels = labelsRecord
        ? DFTCore.normalizeLabels(labelsRecord.items).labels
        : DFTCore.DEFAULT_LABELS.slice();

      const goalMinutes = DFTCore.normalizeGoalMinutes(settingsMap.goalMinutes).goalMinutes;
      const theme = DFTCore.normalizeThemePreference(settingsMap.theme);
      const keepAwake = DFTCore.normalizeKeepAwake(settingsMap.keepAwake);
      const soundEnabled = DFTCore.normalizeSoundEnabled(settingsMap.soundEnabled);
      const audioPrefs = DFTCore.normalizeAudioPrefs(settingsMap.audioPrefs);
      const mockTests = normalizeMockTestsList(settingsMap.mockTests);
      const revisionQueue = normalizeRevisionList(settingsMap.revisionQueue);
      const exam = DFTCore.normalizeExam(settingsMap.exam);
      const labelTargets = DFTCore.normalizeLabelTargets(settingsMap.labelTargets, labels);
      const timerMode = DFTCore.normalizeTimerMode(settingsMap.timerMode);
      const countdownMinutes = DFTCore.normalizeCountdownMinutes(settingsMap.countdownMinutes);
      const sequenceSteps = DFTCore.normalizeSequenceSteps(
        settingsMap.sequenceSteps,
        labels,
        labels[0]
      );
      const lastStudyMode =
        DFTCore.normalizeSessionMode(settingsMap.lastStudyMode) || DFTCore.DEFAULT_STUDY_MODE;
      const lastBackupAt =
        typeof settingsMap.lastBackupAt === "string" && settingsMap.lastBackupAt.trim().length > 0
          ? settingsMap.lastBackupAt.trim()
          : null;
      const breakSession = DFTCore.normalizeBreakSession(settingsMap.breakSession);
      const installBannerDismissed = DFTCore.normalizeInstallBannerDismissed(
        settingsMap.installBannerDismissed
      );
      // Infer completed onboarding for existing DBs that predate the flag and already have user data.
      let onboardingCompleted = false;
      if (settingsMap.onboardingCompleted === true) {
        onboardingCompleted = true;
      } else if (settingsMap.onboardingCompleted === false) {
        onboardingCompleted = false;
      } else {
        const isOnlyDefaultGeneral =
          labels.length === 1 && labels[0].toLowerCase() === "general";
        if (cleanSessions.length > 0 || exam !== null || !isOnlyDefaultGeneral) {
          onboardingCompleted = true;
        }
      }
      const activeSession = activeRecord
        ? DFTCore.normalizeActiveSession(activeRecord.value)
        : null;
      const topics = DFTCore.normalizeTopics(rawTopics, { crypto: cryptoObj });
      const weeklyReviews = DFTCore.normalizeWeeklyReviews(rawWeeklyReviews, { crypto: cryptoObj });

      return {
        labels: labels,
        goalMinutes: goalMinutes,
        sessions: cleanSessions,
        activeSession: activeSession,
        theme: theme,
        keepAwake: keepAwake,
        soundEnabled: soundEnabled,
        audioPrefs: audioPrefs,
        clockScale: DFTCore.normalizeClockScale(settingsMap.clockScale),
        planner: DFTCore.normalizePlanner(settingsMap.planner),
        mockTests: mockTests,
        revisionQueue: revisionQueue,
        topics: topics,
        weeklyReviews: weeklyReviews,
        activePackId: DFTCore.normalizeActivePackId(settingsMap.activePackId),
        activePackVersion: DFTCore.normalizeActivePackVersion(settingsMap.activePackVersion),
        setupMode: DFTCore.normalizeSetupMode(settingsMap.setupMode),
        setupCompletedAt: DFTCore.normalizeSetupCompletedAt(settingsMap.setupCompletedAt),
        skippedToday: DFTCore.normalizeSkippedToday(settingsMap.skippedToday),
        exam: exam,
        labelTargets: labelTargets,
        timerMode: timerMode,
        countdownMinutes: countdownMinutes,
        sequenceSteps: sequenceSteps,
        lastStudyMode: lastStudyMode,
        lastBackupAt: lastBackupAt,
        breakSession: breakSession,
        sequenceRun: DFTCore.normalizeSequenceRun(settingsMap.sequenceRun),
        onboardingCompleted: onboardingCompleted,
        installBannerDismissed: installBannerDismissed,
        hasLegacyData: false,
        meta: metaMap,
      };
    }

    async function migrateLegacyDataAtomically(migratedData, migratedAtIso) {
      const tx = db.transaction(
        [STORES.SESSIONS, STORES.LABELS, STORES.SETTINGS, STORES.ACTIVE_SESSION, STORES.META],
        "readwrite"
      );
      const done = transactionToPromise(tx);

      const sessionsStore = tx.objectStore(STORES.SESSIONS);
      for (let i = 0; i < migratedData.sessions.length; i += 1) {
        sessionsStore.put(migratedData.sessions[i]);
      }

      tx.objectStore(STORES.LABELS).put({
        id: LABELS_RECORD_ID,
        items: migratedData.labels.slice(),
      });

      const settingsStore = tx.objectStore(STORES.SETTINGS);
      const hasLegacyData =
        Boolean(migratedData.hasLegacyData) || migratedData.sessions.length > 0;
      settingsStore.put({ key: "goalMinutes", value: migratedData.goalMinutes });
      settingsStore.put({ key: "theme", value: migratedData.theme });
      settingsStore.put({ key: "keepAwake", value: migratedData.keepAwake });
      settingsStore.put({ key: "exam", value: DFTCore.normalizeExam(migratedData.exam) });
      settingsStore.put({
        key: "labelTargets",
        value: DFTCore.normalizeLabelTargets(migratedData.labelTargets, migratedData.labels),
      });
      settingsStore.put({
        key: "onboardingCompleted",
        value: hasLegacyData,
      });

      tx.objectStore(STORES.ACTIVE_SESSION).put({
        id: ACTIVE_SESSION_RECORD_ID,
        value: migratedData.activeSession,
      });

      const metaStore = tx.objectStore(STORES.META);
      metaStore.put({ key: "schemaVersion", value: DFTCore.SCHEMA_VERSION });
      metaStore.put({ key: "migratedFromLocalStorageAt", value: migratedAtIso });

      await done;
    }

    async function init() {
      const warnings = [];
      let migrated = false;

      try {
        db = await openDatabase(indexedDBFactory, {
          onVersionChange: function (message, closedDb) {
            if (db === closedDb || db !== null) {
              db = null;
            }
            backend = "blocked";
            if (onVersionChangeCb) {
              onVersionChangeCb(message);
            }
          },
        });
        backend = "indexeddb";
      } catch (error) {
        db = null;
        if (isBlockedError(error)) {
          backend = "blocked";
          const blockedMessage = error.message || IDB_BLOCKED_MESSAGE;
          if (onBlockedCb) {
            onBlockedCb(blockedMessage);
          }
          const defaultLabels = DFTCore.DEFAULT_LABELS.slice();
          return {
            backend: backend,
            blocked: true,
            migrated: false,
            warnings: [blockedMessage],
            data: {
              labels: defaultLabels,
              goalMinutes: DFTCore.DEFAULT_GOAL_MINUTES,
              sessions: [],
              activeSession: null,
              theme: getSavedTheme() || "system",
              keepAwake: true,
              soundEnabled: true,
              audioPrefs: DFTCore.normalizeAudioPrefs(null),
              clockScale: DFTCore.normalizeClockScale(null),
              planner: DFTCore.normalizePlanner(null),
              mockTests: [],
              revisionQueue: [],
              topics: [],
              weeklyReviews: [],
              activePackId: null,
              activePackVersion: null,
              setupMode: null,
              setupCompletedAt: null,
              skippedToday: null,
              exam: null,
              labelTargets: {},
              timerMode: "stopwatch",
              countdownMinutes: DFTCore.DEFAULT_COUNTDOWN_MINUTES,
              sequenceSteps: DFTCore.normalizeSequenceSteps(
                undefined,
                defaultLabels,
                defaultLabels[0]
              ),
              lastStudyMode: DFTCore.DEFAULT_STUDY_MODE,
              lastBackupAt: null,
              breakSession: null,
              sequenceRun: null,
              onboardingCompleted: false,
              installBannerDismissed: false,
              hasLegacyData: false,
              meta: {
                schemaVersion: DFTCore.SCHEMA_VERSION,
                migratedFromLocalStorageAt: null,
              },
            },
          };
        }
        const lsWritable = canUseLocalStorage();
        backend = lsWritable ? "localstorage" : "memory";
        if (backend === "memory") {
          warnings.push("Browser storage is blocked. Sessions won't persist after closing this tab.");
        } else {
          warnings.push("Using fallback browser storage for this session.");
        }
        const legacyRead = lsWritable
          ? readLegacyLocalStorageSnapshot(localStorageObj)
          : { snapshot: {}, warnings: [] };
        const fallbackData = DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
          crypto: cryptoObj,
        });
        const mergedWarnings = legacyRead.warnings.concat(fallbackData.warnings);
        for (let i = 0; i < mergedWarnings.length; i += 1) {
          if (warnings.indexOf(mergedWarnings[i]) === -1) {
            warnings.push(mergedWarnings[i]);
          }
        }
        const fallbackSettings = readFallbackSettings(fallbackData.labels);
        const fallbackTopics = DFTCore.normalizeTopics(
          safeReadLocalJson(DFTCore.STORAGE_KEYS.TOPICS),
          { crypto: cryptoObj }
        );
        const fallbackWeeklyReviews = DFTCore.normalizeWeeklyReviews(
          safeReadLocalJson(DFTCore.STORAGE_KEYS.WEEKLY_REVIEWS),
          { crypto: cryptoObj }
        );
        const fallbackOnboarding =
          fallbackSettings.onboardingCompleted ||
          Boolean(fallbackData.hasLegacyData) ||
          fallbackData.sessions.length > 0;
        return {
          backend: backend,
          migrated: false,
          warnings: warnings,
          data: {
            labels: fallbackData.labels,
            goalMinutes: fallbackData.goalMinutes,
            sessions: fallbackData.sessions,
            activeSession: fallbackData.activeSession,
            theme: fallbackData.theme,
            keepAwake: fallbackData.keepAwake,
            soundEnabled: fallbackSettings.soundEnabled,
            audioPrefs: fallbackSettings.audioPrefs,
            clockScale: fallbackSettings.clockScale,
            planner: fallbackSettings.planner,
            mockTests: fallbackSettings.mockTests,
            revisionQueue: fallbackSettings.revisionQueue,
            topics: fallbackTopics,
            weeklyReviews: fallbackWeeklyReviews,
            activePackId: fallbackSettings.activePackId,
            activePackVersion: fallbackSettings.activePackVersion,
            setupMode: fallbackSettings.setupMode,
            setupCompletedAt: fallbackSettings.setupCompletedAt,
            skippedToday: fallbackSettings.skippedToday,
            exam: fallbackSettings.exam,
            labelTargets: fallbackSettings.labelTargets,
            timerMode: fallbackSettings.timerMode,
            countdownMinutes: fallbackSettings.countdownMinutes,
            sequenceSteps: fallbackSettings.sequenceSteps,
            lastStudyMode: fallbackSettings.lastStudyMode,
            lastBackupAt: fallbackSettings.lastBackupAt,
            breakSession: fallbackSettings.breakSession,
            sequenceRun: fallbackSettings.sequenceRun,
            onboardingCompleted: fallbackOnboarding,
            installBannerDismissed: fallbackSettings.installBannerDismissed,
            hasLegacyData: Boolean(fallbackData.hasLegacyData),
            meta: {
              schemaVersion: DFTCore.SCHEMA_VERSION,
              migratedFromLocalStorageAt: null,
            },
          },
        };
      }

      const metaMap = await readMetaMap();
      if (!metaMap.migratedFromLocalStorageAt) {
        const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
        const migratedData = DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
          crypto: cryptoObj,
        });
        const migratedAtIso = nowFn().toISOString();

        // Write atomically while keeping original localStorage keys untouched as backup.
        await migrateLegacyDataAtomically(migratedData, migratedAtIso);
        mirrorThemeToLocalStorage(localStorageObj, migratedData.theme);
        migrated = true;

        const mergedWarnings = legacyRead.warnings.concat(migratedData.warnings);
        for (let i = 0; i < mergedWarnings.length; i += 1) {
          if (warnings.indexOf(mergedWarnings[i]) === -1) {
            warnings.push(mergedWarnings[i]);
          }
        }

        const hasLegacyData =
          Boolean(migratedData.hasLegacyData) || migratedData.sessions.length > 0;
        return {
          backend: backend,
          migrated: migrated,
          warnings: warnings,
          data: {
            labels: migratedData.labels,
            goalMinutes: migratedData.goalMinutes,
            sessions: migratedData.sessions,
            activeSession: migratedData.activeSession,
            theme: migratedData.theme,
            keepAwake: migratedData.keepAwake,
            soundEnabled: true,
            audioPrefs: DFTCore.normalizeAudioPrefs(null),
            clockScale: DFTCore.normalizeClockScale(null),
            planner: DFTCore.normalizePlanner(null),
            mockTests: [],
            revisionQueue: [],
            topics: [],
            weeklyReviews: [],
            activePackId: null,
            activePackVersion: null,
            setupMode: null,
            setupCompletedAt: null,
            skippedToday: null,
            exam: null,
            labelTargets: {},
            timerMode: "stopwatch",
            countdownMinutes: DFTCore.DEFAULT_COUNTDOWN_MINUTES,
            sequenceSteps: DFTCore.normalizeSequenceSteps(
              undefined,
              migratedData.labels,
              migratedData.labels[0]
            ),
            lastStudyMode: DFTCore.DEFAULT_STUDY_MODE,
            lastBackupAt: null,
            breakSession: null,
            sequenceRun: null,
            onboardingCompleted: hasLegacyData,
            installBannerDismissed: false,
            hasLegacyData: hasLegacyData,
            meta: {
              schemaVersion: DFTCore.SCHEMA_VERSION,
              migratedFromLocalStorageAt: migratedAtIso,
            },
          },
        };
      }

      if (metaMap.schemaVersion !== DFTCore.SCHEMA_VERSION) {
        const metaTx = db.transaction([STORES.META], "readwrite");
        const metaDone = transactionToPromise(metaTx);
        metaTx.objectStore(STORES.META).put({
          key: "schemaVersion",
          value: DFTCore.SCHEMA_VERSION,
        });
        await metaDone;
      }

      const existingData = await readAllFromIdb();
      // Keep dft_theme mirrored so initial paint never flashes the wrong theme.
      mirrorThemeToLocalStorage(localStorageObj, existingData.theme);

      return {
        backend: backend,
        migrated: false,
        warnings: warnings,
        data: existingData,
      };
    }

    async function getSessions() {
      if (backend === "blocked") {
        return [];
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SESSIONS], "readonly");
        const raw = await requestToPromise(tx.objectStore(STORES.SESSIONS).getAll());
        return raw || [];
      }
      if (backend === "memory") {
        const memSessions = memoryStore[DFTCore.STORAGE_KEYS.SESSIONS];
        return Array.isArray(memSessions) ? memSessions.slice() : [];
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      return DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      }).sessions;
    }

    async function putSession(session) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SESSIONS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.SESSIONS).put(session);
        await done;
        return true;
      }
      const current = await getSessions();
      const next = current.filter(function (item) {
        return item.id !== session.id;
      });
      next.push(session);
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.SESSIONS, next);
    }

    async function deleteSession(sessionId) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SESSIONS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.SESSIONS).delete(sessionId);
        await done;
        return true;
      }
      const current = await getSessions();
      const next = current.filter(function (item) {
        return item.id !== sessionId;
      });
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.SESSIONS, next);
    }

    async function replaceAllSessions(sessions) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SESSIONS], "readwrite");
        const done = transactionToPromise(tx);
        const store = tx.objectStore(STORES.SESSIONS);
        store.clear();
        for (let i = 0; i < sessions.length; i += 1) {
          store.put(sessions[i]);
        }
        await done;
        return true;
      }
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.SESSIONS, sessions);
    }

    async function getLabels() {
      if (backend === "blocked") {
        return DFTCore.DEFAULT_LABELS.slice();
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.LABELS], "readonly");
        const record = await requestToPromise(tx.objectStore(STORES.LABELS).get(LABELS_RECORD_ID));
        return record
          ? DFTCore.normalizeLabels(record.items).labels
          : DFTCore.DEFAULT_LABELS.slice();
      }
      if (backend === "memory") {
        return DFTCore.normalizeLabels(memoryStore[DFTCore.STORAGE_KEYS.LABELS]).labels;
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      return DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      }).labels;
    }

    async function saveLabels(labels) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.LABELS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.LABELS).put({
          id: LABELS_RECORD_ID,
          items: labels.slice(),
        });
        await done;
        return true;
      }
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.LABELS, labels);
    }

    async function getSettings() {
      if (backend === "blocked") {
        const defaultLabels = DFTCore.DEFAULT_LABELS.slice();
        return {
          goalMinutes: DFTCore.DEFAULT_GOAL_MINUTES,
          theme: getSavedTheme() || "system",
          keepAwake: true,
          soundEnabled: true,
          audioPrefs: DFTCore.normalizeAudioPrefs(null),
          clockScale: DFTCore.normalizeClockScale(null),
          planner: DFTCore.normalizePlanner(null),
          mockTests: [],
          revisionQueue: [],
          activePackId: null,
          activePackVersion: null,
          setupMode: null,
          setupCompletedAt: null,
          skippedToday: null,
          exam: null,
          labelTargets: {},
          timerMode: "stopwatch",
          countdownMinutes: DFTCore.DEFAULT_COUNTDOWN_MINUTES,
          sequenceSteps: DFTCore.normalizeSequenceSteps(
            undefined,
            defaultLabels,
            defaultLabels[0]
          ),
          lastStudyMode: DFTCore.DEFAULT_STUDY_MODE,
          lastBackupAt: null,
          breakSession: null,
          sequenceRun: null,
          onboardingCompleted: false,
          installBannerDismissed: false,
        };
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SETTINGS, STORES.LABELS], "readonly");
        const results = await Promise.all([
          requestToPromise(tx.objectStore(STORES.SETTINGS).getAll()),
          requestToPromise(tx.objectStore(STORES.LABELS).get(LABELS_RECORD_ID)),
        ]);
        const records = results[0] || [];
        const labelsRecord = results[1];
        const validLabels = labelsRecord
          ? DFTCore.normalizeLabels(labelsRecord.items).labels
          : DFTCore.DEFAULT_LABELS.slice();
        const map = Object.create(null);
        for (let i = 0; i < records.length; i += 1) {
          map[records[i].key] = records[i].value;
        }
        return {
          goalMinutes: DFTCore.normalizeGoalMinutes(map.goalMinutes).goalMinutes,
          theme: DFTCore.normalizeThemePreference(map.theme),
          keepAwake: DFTCore.normalizeKeepAwake(map.keepAwake),
          soundEnabled: DFTCore.normalizeSoundEnabled(map.soundEnabled),
          audioPrefs: DFTCore.normalizeAudioPrefs(map.audioPrefs),
          clockScale: DFTCore.normalizeClockScale(map.clockScale),
          planner: DFTCore.normalizePlanner(map.planner),
          mockTests: normalizeMockTestsList(map.mockTests),
          revisionQueue: normalizeRevisionList(map.revisionQueue),
          exam: DFTCore.normalizeExam(map.exam),
          labelTargets: DFTCore.normalizeLabelTargets(map.labelTargets, validLabels),
          timerMode: DFTCore.normalizeTimerMode(map.timerMode),
          countdownMinutes: DFTCore.normalizeCountdownMinutes(map.countdownMinutes),
          sequenceSteps: DFTCore.normalizeSequenceSteps(
            map.sequenceSteps,
            validLabels,
            validLabels[0]
          ),
          lastStudyMode: DFTCore.normalizeSessionMode(map.lastStudyMode) || DFTCore.DEFAULT_STUDY_MODE,
          lastBackupAt: typeof map.lastBackupAt === "string" && map.lastBackupAt.trim().length > 0 ? map.lastBackupAt.trim() : null,
          breakSession: DFTCore.normalizeBreakSession(map.breakSession),
          sequenceRun: DFTCore.normalizeSequenceRun(map.sequenceRun),
          onboardingCompleted: DFTCore.normalizeOnboardingCompleted(map.onboardingCompleted),
          installBannerDismissed: DFTCore.normalizeInstallBannerDismissed(
            map.installBannerDismissed
          ),
          activePackId: DFTCore.normalizeActivePackId(map.activePackId),
          activePackVersion: DFTCore.normalizeActivePackVersion(map.activePackVersion),
          setupMode: DFTCore.normalizeSetupMode(map.setupMode),
          setupCompletedAt: DFTCore.normalizeSetupCompletedAt(map.setupCompletedAt),
          skippedToday: DFTCore.normalizeSkippedToday(map.skippedToday),
        };
      }
      if (backend === "memory") {
        const memLabels = DFTCore.normalizeLabels(memoryStore[DFTCore.STORAGE_KEYS.LABELS]).labels;
        const fallbackSettings = readFallbackSettings(memLabels);
        return {
          goalMinutes: DFTCore.normalizeGoalMinutes(memoryStore[DFTCore.STORAGE_KEYS.GOAL_MINUTES]).goalMinutes,
          theme: DFTCore.normalizeThemePreference(memoryStore[DFTCore.STORAGE_KEYS.THEME]),
          keepAwake: DFTCore.normalizeKeepAwake(memoryStore[DFTCore.STORAGE_KEYS.KEEP_AWAKE]),
          soundEnabled: fallbackSettings.soundEnabled,
          audioPrefs: fallbackSettings.audioPrefs,
          clockScale: fallbackSettings.clockScale,
          planner: fallbackSettings.planner,
          mockTests: fallbackSettings.mockTests,
          revisionQueue: fallbackSettings.revisionQueue,
          exam: fallbackSettings.exam,
          labelTargets: fallbackSettings.labelTargets,
          timerMode: fallbackSettings.timerMode,
          countdownMinutes: fallbackSettings.countdownMinutes,
          sequenceSteps: fallbackSettings.sequenceSteps,
          lastStudyMode: fallbackSettings.lastStudyMode,
          lastBackupAt: fallbackSettings.lastBackupAt,
          breakSession: fallbackSettings.breakSession,
          sequenceRun: fallbackSettings.sequenceRun,
          onboardingCompleted: fallbackSettings.onboardingCompleted,
          installBannerDismissed: fallbackSettings.installBannerDismissed,
          activePackId: fallbackSettings.activePackId,
          activePackVersion: fallbackSettings.activePackVersion,
          setupMode: fallbackSettings.setupMode,
          setupCompletedAt: fallbackSettings.setupCompletedAt,
          skippedToday: fallbackSettings.skippedToday,
        };
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      const data = DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      });
      const fallbackSettings = readFallbackSettings(data.labels);
      return {
        goalMinutes: data.goalMinutes,
        theme: data.theme,
        keepAwake: data.keepAwake,
        soundEnabled: fallbackSettings.soundEnabled,
        audioPrefs: fallbackSettings.audioPrefs,
        clockScale: fallbackSettings.clockScale,
        planner: fallbackSettings.planner,
        mockTests: fallbackSettings.mockTests,
        revisionQueue: fallbackSettings.revisionQueue,
        exam: fallbackSettings.exam,
        labelTargets: fallbackSettings.labelTargets,
        timerMode: fallbackSettings.timerMode,
        countdownMinutes: fallbackSettings.countdownMinutes,
        sequenceSteps: fallbackSettings.sequenceSteps,
        lastStudyMode: fallbackSettings.lastStudyMode,
        lastBackupAt: fallbackSettings.lastBackupAt,
        breakSession: fallbackSettings.breakSession,
        sequenceRun: fallbackSettings.sequenceRun,
        onboardingCompleted:
          fallbackSettings.onboardingCompleted ||
          Boolean(data.hasLegacyData) ||
          data.sessions.length > 0,
        installBannerDismissed: fallbackSettings.installBannerDismissed,
        activePackId: fallbackSettings.activePackId,
        activePackVersion: fallbackSettings.activePackVersion,
        setupMode: fallbackSettings.setupMode,
        setupCompletedAt: fallbackSettings.setupCompletedAt,
        skippedToday: fallbackSettings.skippedToday,
      };
    }

    async function saveSetting(key, value) {
      if (backend === "blocked") {
        return false;
      }
      if (key === "theme") {
        mirrorThemeToLocalStorage(localStorageObj, value);
      }

      if (backend === "indexeddb" && db) {
        const storedValue =
          key === "breakSession" ? DFTCore.normalizeBreakSession(value) : value;
        const tx = db.transaction([STORES.SETTINGS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.SETTINGS).put({ key: key, value: storedValue });
        await done;
        return true;
      }

      const keys = DFTCore.STORAGE_KEYS;
      if (key === "goalMinutes") {
        return safeWriteLocalJson(keys.GOAL_MINUTES, value);
      }
      if (key === "keepAwake") {
        return safeWriteLocalJson(keys.KEEP_AWAKE, Boolean(value));
      }
      if (key === "soundEnabled") {
        return safeWriteLocalJson(keys.SOUND_ENABLED, Boolean(value));
      }
      if (key === "clockScale") {
        return safeWriteLocalJson(keys.CLOCK_SCALE, DFTCore.normalizeClockScale(value));
      }
      if (key === "planner") {
        return safeWriteLocalJson(keys.PLANNER, DFTCore.normalizePlanner(value));
      }
      if (key === "audioPrefs") {
        return safeWriteLocalJson(keys.AUDIO_PREFS, DFTCore.normalizeAudioPrefs(value));
      }
      if (key === "mockTests") {
        return safeWriteLocalJson(keys.MOCK_TESTS, normalizeMockTestsList(value));
      }
      if (key === "revisionQueue") {
        return safeWriteLocalJson(keys.REVISION_QUEUE, normalizeRevisionList(value));
      }
      if (key === "exam") {
        const normalizedExam = DFTCore.normalizeExam(value);
        if (normalizedExam === null) {
          return safeRemoveLocal(keys.EXAM);
        }
        return safeWriteLocalJson(keys.EXAM, normalizedExam);
      }
      if (key === "labelTargets") {
        return safeWriteLocalJson(keys.LABEL_TARGETS, DFTCore.normalizeLabelTargets(value));
      }
      if (key === "timerMode") {
        return safeWriteLocalJson(keys.TIMER_MODE, DFTCore.normalizeTimerMode(value));
      }
      if (key === "countdownMinutes") {
        return safeWriteLocalJson(keys.COUNTDOWN_MINUTES, DFTCore.normalizeCountdownMinutes(value));
      }
      if (key === "sequenceSteps") {
        return safeWriteLocalJson(
          keys.SEQUENCE_STEPS,
          DFTCore.normalizeSequenceSteps(value)
        );
      }
      if (key === "lastStudyMode") {
        return safeWriteLocalJson(
          keys.LAST_STUDY_MODE,
          DFTCore.normalizeSessionMode(value) || DFTCore.DEFAULT_STUDY_MODE
        );
      }
      if (key === "lastBackupAt") {
        if (typeof value !== "string" || value.trim().length === 0) {
          return safeRemoveLocal(keys.LAST_BACKUP_AT);
        }
        return safeWriteLocalJson(keys.LAST_BACKUP_AT, value.trim());
      }
      if (key === "sequenceRun") {
        const run = DFTCore.normalizeSequenceRun(value);
        return run === null
          ? safeRemoveLocal(keys.SEQUENCE_RUN)
          : safeWriteLocalJson(keys.SEQUENCE_RUN, run);
      }
      if (key === "breakSession") {
        const normalizedBreak = DFTCore.normalizeBreakSession(value);
        if (normalizedBreak === null) {
          return safeRemoveLocal(keys.BREAK_SESSION);
        }
        return safeWriteLocalJson(keys.BREAK_SESSION, normalizedBreak);
      }
      if (key === "onboardingCompleted") {
        return safeWriteLocalJson(keys.ONBOARDING_COMPLETED, Boolean(value));
      }
      if (key === "installBannerDismissed") {
        return safeWriteLocalJson(keys.INSTALL_BANNER_DISMISSED, Boolean(value));
      }
      if (key === "activePackId") {
        const cleanPackId = DFTCore.normalizeActivePackId(value);
        return cleanPackId === null
          ? safeRemoveLocal(keys.ACTIVE_PACK_ID)
          : safeWriteLocalJson(keys.ACTIVE_PACK_ID, cleanPackId);
      }
      if (key === "activePackVersion") {
        const cleanPackVersion = DFTCore.normalizeActivePackVersion(value);
        return cleanPackVersion === null
          ? safeRemoveLocal(keys.ACTIVE_PACK_VERSION)
          : safeWriteLocalJson(keys.ACTIVE_PACK_VERSION, cleanPackVersion);
      }
      if (key === "setupMode") {
        const cleanSetupMode = DFTCore.normalizeSetupMode(value);
        return cleanSetupMode === null
          ? safeRemoveLocal(keys.SETUP_MODE)
          : safeWriteLocalJson(keys.SETUP_MODE, cleanSetupMode);
      }
      if (key === "setupCompletedAt") {
        const cleanCompletedAt = DFTCore.normalizeSetupCompletedAt(value);
        return cleanCompletedAt === null
          ? safeRemoveLocal(keys.SETUP_COMPLETED_AT)
          : safeWriteLocalJson(keys.SETUP_COMPLETED_AT, cleanCompletedAt);
      }
      if (key === "skippedToday") {
        const cleanSkipped = DFTCore.normalizeSkippedToday(value);
        return cleanSkipped === null
          ? safeRemoveLocal(keys.SKIPPED_TODAY)
          : safeWriteLocalJson(keys.SKIPPED_TODAY, cleanSkipped);
      }
      if (key === "theme") {
        return true;
      }
      return false;
    }

    async function getActiveSession() {
      if (backend === "blocked") {
        return null;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.ACTIVE_SESSION], "readonly");
        const record = await requestToPromise(
          tx.objectStore(STORES.ACTIVE_SESSION).get(ACTIVE_SESSION_RECORD_ID)
        );
        return record ? DFTCore.normalizeActiveSession(record.value) : null;
      }
      if (backend === "memory") {
        return DFTCore.normalizeActiveSession(memoryStore[DFTCore.STORAGE_KEYS.ACTIVE_SESSION]);
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      return DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      }).activeSession;
    }

    async function saveActiveSession(session) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.ACTIVE_SESSION], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.ACTIVE_SESSION).put({
          id: ACTIVE_SESSION_RECORD_ID,
          value: session,
        });
        await done;
        return true;
      }
      if (session === null) {
        return safeRemoveLocal(DFTCore.STORAGE_KEYS.ACTIVE_SESSION);
      }
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.ACTIVE_SESSION, session);
    }

    async function getTopics() {
      if (backend === "blocked") {
        return [];
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.TOPICS], "readonly");
        const raw = await requestToPromise(tx.objectStore(STORES.TOPICS).getAll());
        return DFTCore.normalizeTopics(raw, { crypto: cryptoObj });
      }
      if (backend === "memory") {
        return DFTCore.normalizeTopics(memoryStore[DFTCore.STORAGE_KEYS.TOPICS], {
          crypto: cryptoObj,
        });
      }
      return DFTCore.normalizeTopics(safeReadLocalJson(DFTCore.STORAGE_KEYS.TOPICS), {
        crypto: cryptoObj,
      });
    }

    async function saveTopic(topic) {
      if (backend === "blocked") {
        return false;
      }
      const clean = DFTCore.normalizeTopic(topic, { crypto: cryptoObj });
      if (!clean) {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.TOPICS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.TOPICS).put(clean);
        await done;
        return true;
      }
      const current = await getTopics();
      const next = current.filter(function (item) {
        return item.id !== clean.id;
      });
      next.push(clean);
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.TOPICS, next);
    }

    async function saveTopics(topics) {
      if (backend === "blocked") {
        return false;
      }
      const cleanList = DFTCore.normalizeTopics(topics, { crypto: cryptoObj });
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.TOPICS], "readwrite");
        const done = transactionToPromise(tx);
        const store = tx.objectStore(STORES.TOPICS);
        store.clear();
        for (let i = 0; i < cleanList.length; i += 1) {
          store.put(cleanList[i]);
        }
        await done;
        return true;
      }
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.TOPICS, cleanList);
    }

    async function deleteTopic(topicId) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.TOPICS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.TOPICS).delete(topicId);
        await done;
        return true;
      }
      const current = await getTopics();
      const next = current.filter(function (item) {
        return item.id !== topicId;
      });
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.TOPICS, next);
    }

    async function getWeeklyReviews() {
      if (backend === "blocked") {
        return [];
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.WEEKLY_REVIEWS], "readonly");
        const raw = await requestToPromise(tx.objectStore(STORES.WEEKLY_REVIEWS).getAll());
        return DFTCore.normalizeWeeklyReviews(raw, { crypto: cryptoObj });
      }
      if (backend === "memory") {
        return DFTCore.normalizeWeeklyReviews(
          memoryStore[DFTCore.STORAGE_KEYS.WEEKLY_REVIEWS],
          { crypto: cryptoObj }
        );
      }
      return DFTCore.normalizeWeeklyReviews(
        safeReadLocalJson(DFTCore.STORAGE_KEYS.WEEKLY_REVIEWS),
        { crypto: cryptoObj }
      );
    }

    async function saveWeeklyReview(review) {
      if (backend === "blocked") {
        return false;
      }
      const clean = DFTCore.normalizeWeeklyReview(review, { crypto: cryptoObj });
      if (!clean) {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.WEEKLY_REVIEWS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.WEEKLY_REVIEWS).put(clean);
        await done;
        return true;
      }
      const current = await getWeeklyReviews();
      const next = current.filter(function (item) {
        return item.weekStart !== clean.weekStart;
      });
      next.push(clean);
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.WEEKLY_REVIEWS, next);
    }

    async function deleteWeeklyReview(weekStart) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.WEEKLY_REVIEWS], "readwrite");
        const done = transactionToPromise(tx);
        tx.objectStore(STORES.WEEKLY_REVIEWS).delete(weekStart);
        await done;
        return true;
      }
      const current = await getWeeklyReviews();
      const next = current.filter(function (item) {
        return item.weekStart !== weekStart;
      });
      return safeWriteLocalJson(DFTCore.STORAGE_KEYS.WEEKLY_REVIEWS, next);
    }

    async function getMeta() {
      if (backend === "indexeddb" && db) {
        return readMetaMap();
      }
      return {
        schemaVersion: DFTCore.SCHEMA_VERSION,
        migratedFromLocalStorageAt: null,
      };
    }

    async function importData(payload) {
      if (backend === "blocked") {
        return false;
      }
      if (backend === "indexeddb" && db) {
        const tx = db.transaction(
          [STORES.SESSIONS, STORES.LABELS, STORES.SETTINGS, STORES.TOPICS, STORES.WEEKLY_REVIEWS],
          "readwrite"
        );
        const done = transactionToPromise(tx);

        const sessionsStore = tx.objectStore(STORES.SESSIONS);
        sessionsStore.clear();
        for (let i = 0; i < payload.sessions.length; i += 1) {
          sessionsStore.put(payload.sessions[i]);
        }

        tx.objectStore(STORES.LABELS).put({
          id: LABELS_RECORD_ID,
          items: payload.labels.slice(),
        });

        const settingsStore = tx.objectStore(STORES.SETTINGS);
        settingsStore.put({
          key: "goalMinutes",
          value: payload.goalMinutes,
        });
        settingsStore.put({
          key: "onboardingCompleted",
          value: true,
        });
        if (payload.exam !== undefined) {
          settingsStore.put({
            key: "exam",
            value: DFTCore.normalizeExam(payload.exam),
          });
        }
        if (payload.labelTargets !== undefined) {
          settingsStore.put({
            key: "labelTargets",
            value: DFTCore.normalizeLabelTargets(payload.labelTargets, payload.labels),
          });
        }
        if (payload.mockTests !== undefined) {
          settingsStore.put({
            key: "mockTests",
            value: normalizeMockTestsList(payload.mockTests),
          });
        }
        if (payload.revisionQueue !== undefined) {
          settingsStore.put({
            key: "revisionQueue",
            value: normalizeRevisionList(payload.revisionQueue),
          });
        }
        if (payload.planner !== undefined) {
          settingsStore.put({ key: "planner", value: DFTCore.normalizePlanner(payload.planner) });
        }
        if (payload.sequenceSteps !== undefined) {
          settingsStore.put({
            key: "sequenceSteps",
            value: DFTCore.normalizeSequenceSteps(
              payload.sequenceSteps,
              payload.labels,
              payload.labels[0]
            ),
          });
        }
        if (payload.timerMode !== undefined) {
          settingsStore.put({
            key: "timerMode",
            value: DFTCore.normalizeTimerMode(payload.timerMode),
          });
        }
        if (payload.countdownMinutes !== undefined) {
          settingsStore.put({
            key: "countdownMinutes",
            value: DFTCore.normalizeCountdownMinutes(payload.countdownMinutes),
          });
        }
        if (payload.lastStudyMode !== undefined) {
          settingsStore.put({
            key: "lastStudyMode",
            value: DFTCore.normalizeSessionMode(payload.lastStudyMode) || DFTCore.DEFAULT_STUDY_MODE,
          });
        }
        if (payload.audioPrefs !== undefined) {
          settingsStore.put({
            key: "audioPrefs",
            value: DFTCore.normalizeAudioPrefs(payload.audioPrefs),
          });
        }
        if (payload.soundEnabled !== undefined) {
          settingsStore.put({
            key: "soundEnabled",
            value: DFTCore.normalizeSoundEnabled(payload.soundEnabled),
          });
        }
        if (payload.keepAwake !== undefined) {
          settingsStore.put({
            key: "keepAwake",
            value: DFTCore.normalizeKeepAwake(payload.keepAwake),
          });
        }
        if (payload.theme !== undefined) {
          const normalizedTheme = DFTCore.normalizeThemePreference(payload.theme);
          settingsStore.put({
            key: "theme",
            value: normalizedTheme,
          });
          mirrorThemeToLocalStorage(localStorageObj, normalizedTheme);
        }
        if (payload.topics !== undefined) {
          const topicsStore = tx.objectStore(STORES.TOPICS);
          topicsStore.clear();
          const cleanTopics = DFTCore.normalizeTopics(payload.topics, { crypto: cryptoObj });
          for (let i = 0; i < cleanTopics.length; i += 1) {
            topicsStore.put(cleanTopics[i]);
          }
        }
        if (payload.weeklyReviews !== undefined) {
          const reviewsStore = tx.objectStore(STORES.WEEKLY_REVIEWS);
          reviewsStore.clear();
          const cleanReviews = DFTCore.normalizeWeeklyReviews(payload.weeklyReviews, {
            crypto: cryptoObj,
          });
          for (let i = 0; i < cleanReviews.length; i += 1) {
            reviewsStore.put(cleanReviews[i]);
          }
        }
        if (payload.activePackId !== undefined) {
          settingsStore.put({
            key: "activePackId",
            value: DFTCore.normalizeActivePackId(payload.activePackId),
          });
        }
        if (payload.activePackVersion !== undefined) {
          settingsStore.put({
            key: "activePackVersion",
            value: DFTCore.normalizeActivePackVersion(payload.activePackVersion),
          });
        }
        if (payload.setupMode !== undefined) {
          settingsStore.put({
            key: "setupMode",
            value: DFTCore.normalizeSetupMode(payload.setupMode),
          });
        }
        if (payload.setupCompletedAt !== undefined) {
          settingsStore.put({
            key: "setupCompletedAt",
            value: DFTCore.normalizeSetupCompletedAt(payload.setupCompletedAt),
          });
        }

        await done;
        return true;
      }

      const keys = DFTCore.STORAGE_KEYS;
      const okLabels = safeWriteLocalJson(keys.LABELS, payload.labels);
      const okGoal = safeWriteLocalJson(keys.GOAL_MINUTES, payload.goalMinutes);
      const okSessions = safeWriteLocalJson(keys.SESSIONS, payload.sessions);
      safeWriteLocalJson(keys.ONBOARDING_COMPLETED, true);
      if (payload.exam !== undefined) {
        const normalizedExam = DFTCore.normalizeExam(payload.exam);
        if (normalizedExam === null) {
          safeRemoveLocal(keys.EXAM);
        } else {
          safeWriteLocalJson(keys.EXAM, normalizedExam);
        }
      }
      if (payload.labelTargets !== undefined) {
        safeWriteLocalJson(keys.LABEL_TARGETS, DFTCore.normalizeLabelTargets(payload.labelTargets, payload.labels));
      }
      if (payload.mockTests !== undefined) {
        safeWriteLocalJson(keys.MOCK_TESTS, normalizeMockTestsList(payload.mockTests));
      }
      if (payload.revisionQueue !== undefined) {
        safeWriteLocalJson(keys.REVISION_QUEUE, normalizeRevisionList(payload.revisionQueue));
      }
      if (payload.planner !== undefined) {
        safeWriteLocalJson(keys.PLANNER, DFTCore.normalizePlanner(payload.planner));
      }
      if (payload.sequenceSteps !== undefined) {
        safeWriteLocalJson(
          keys.SEQUENCE_STEPS,
          DFTCore.normalizeSequenceSteps(payload.sequenceSteps, payload.labels, payload.labels[0])
        );
      }
      if (payload.timerMode !== undefined) {
        safeWriteLocalJson(keys.TIMER_MODE, DFTCore.normalizeTimerMode(payload.timerMode));
      }
      if (payload.countdownMinutes !== undefined) {
        safeWriteLocalJson(
          keys.COUNTDOWN_MINUTES,
          DFTCore.normalizeCountdownMinutes(payload.countdownMinutes)
        );
      }
      if (payload.lastStudyMode !== undefined) {
        safeWriteLocalJson(
          keys.LAST_STUDY_MODE,
          DFTCore.normalizeSessionMode(payload.lastStudyMode) || DFTCore.DEFAULT_STUDY_MODE
        );
      }
      if (payload.audioPrefs !== undefined) {
        safeWriteLocalJson(keys.AUDIO_PREFS, DFTCore.normalizeAudioPrefs(payload.audioPrefs));
      }
      if (payload.soundEnabled !== undefined) {
        safeWriteLocalJson(keys.SOUND_ENABLED, DFTCore.normalizeSoundEnabled(payload.soundEnabled));
      }
      if (payload.keepAwake !== undefined) {
        safeWriteLocalJson(keys.KEEP_AWAKE, DFTCore.normalizeKeepAwake(payload.keepAwake));
      }
      if (payload.theme !== undefined) {
        mirrorThemeToLocalStorage(localStorageObj, DFTCore.normalizeThemePreference(payload.theme));
      }
      if (payload.topics !== undefined) {
        safeWriteLocalJson(
          keys.TOPICS,
          DFTCore.normalizeTopics(payload.topics, { crypto: cryptoObj })
        );
      }
      if (payload.weeklyReviews !== undefined) {
        safeWriteLocalJson(
          keys.WEEKLY_REVIEWS,
          DFTCore.normalizeWeeklyReviews(payload.weeklyReviews, { crypto: cryptoObj })
        );
      }
      if (payload.activePackId !== undefined) {
        const cleanPackId = DFTCore.normalizeActivePackId(payload.activePackId);
        if (cleanPackId === null) {
          safeRemoveLocal(keys.ACTIVE_PACK_ID);
        } else {
          safeWriteLocalJson(keys.ACTIVE_PACK_ID, cleanPackId);
        }
      }
      if (payload.activePackVersion !== undefined) {
        const cleanPackVersion = DFTCore.normalizeActivePackVersion(payload.activePackVersion);
        if (cleanPackVersion === null) {
          safeRemoveLocal(keys.ACTIVE_PACK_VERSION);
        } else {
          safeWriteLocalJson(keys.ACTIVE_PACK_VERSION, cleanPackVersion);
        }
      }
      if (payload.setupMode !== undefined) {
        const cleanSetupMode = DFTCore.normalizeSetupMode(payload.setupMode);
        if (cleanSetupMode === null) {
          safeRemoveLocal(keys.SETUP_MODE);
        } else {
          safeWriteLocalJson(keys.SETUP_MODE, cleanSetupMode);
        }
      }
      if (payload.setupCompletedAt !== undefined) {
        const cleanCompletedAt = DFTCore.normalizeSetupCompletedAt(payload.setupCompletedAt);
        if (cleanCompletedAt === null) {
          safeRemoveLocal(keys.SETUP_COMPLETED_AT);
        } else {
          safeWriteLocalJson(keys.SETUP_COMPLETED_AT, cleanCompletedAt);
        }
      }
      return okLabels && okGoal && okSessions;
    }

    function getSavedTheme() {
      if (!localStorageObj || typeof localStorageObj.getItem !== "function") {
        return null;
      }
      try {
        const saved = localStorageObj.getItem(DFTCore.STORAGE_KEYS.THEME);
        return saved === "light" || saved === "dark" ? saved : null;
      } catch (error) {
        return null;
      }
    }

    function getAppInstalled() {
      if (!localStorageObj || typeof localStorageObj.getItem !== "function") {
        return false;
      }
      try {
        return localStorageObj.getItem(DFTCore.STORAGE_KEYS.APP_INSTALLED) === "1";
      } catch (error) {
        return false;
      }
    }

    function setAppInstalled(installed) {
      if (!localStorageObj || typeof localStorageObj.setItem !== "function") {
        return false;
      }
      try {
        if (installed) {
          localStorageObj.setItem(DFTCore.STORAGE_KEYS.APP_INSTALLED, "1");
        } else if (typeof localStorageObj.removeItem === "function") {
          localStorageObj.removeItem(DFTCore.STORAGE_KEYS.APP_INSTALLED);
        }
        return true;
      } catch (error) {
        return false;
      }
    }

    function getBackend() {
      return backend;
    }

    function getMode() {
      if (backend === "indexeddb") {
        return "idb";
      }
      if (backend === "blocked") {
        return "blocked";
      }
      if (backend === "localstorage") {
        return "localStorage";
      }
      return "memory";
    }

    function close() {
      if (db) {
        db.close();
        db = null;
      }
    }

    return {
      init: init,
      getBackend: getBackend,
      getMode: getMode,
      getSavedTheme: getSavedTheme,
      getAppInstalled: getAppInstalled,
      setAppInstalled: setAppInstalled,
      getSessions: getSessions,
      putSession: putSession,
      deleteSession: deleteSession,
      replaceAllSessions: replaceAllSessions,
      getLabels: getLabels,
      saveLabels: saveLabels,
      getSettings: getSettings,
      saveSetting: saveSetting,
      getActiveSession: getActiveSession,
      saveActiveSession: saveActiveSession,
      getTopics: getTopics,
      saveTopic: saveTopic,
      saveTopics: saveTopics,
      deleteTopic: deleteTopic,
      getWeeklyReviews: getWeeklyReviews,
      saveWeeklyReview: saveWeeklyReview,
      deleteWeeklyReview: deleteWeeklyReview,
      getMeta: getMeta,
      importData: importData,
      close: close,
    };
  }

  return {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    IDB_BLOCKED_CODE: IDB_BLOCKED_CODE,
    STORES: STORES,
    LABELS_RECORD_ID: LABELS_RECORD_ID,
    ACTIVE_SESSION_RECORD_ID: ACTIVE_SESSION_RECORD_ID,
    applySchemaMigrations: applySchemaMigrations,
    openDatabase: openDatabase,
    isBlockedError: isBlockedError,
    requestPersistentStorage: requestPersistentStorage,
    createStorageClient: createStorageClient,
  };
});
