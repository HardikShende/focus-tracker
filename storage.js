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
  const DB_VERSION = 1;

  const STORES = {
    SESSIONS: "sessions",
    LABELS: "labels",
    SETTINGS: "settings",
    ACTIVE_SESSION: "activeSession",
    META: "meta",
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
    // Future migrations go here: if (oldVersion < 2) { ... }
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

  function openDatabase(indexedDBFactory) {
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
        if (settled) {
          request.result.close();
          return;
        }
        settled = true;
        resolve(request.result);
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
        reject(new Error("IndexedDB open was blocked."));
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
      const rawSoundEnabled = safeReadLocalJson(DFTCore.STORAGE_KEYS.SOUND_ENABLED);
      const rawAudioPrefs = safeReadLocalJson(DFTCore.STORAGE_KEYS.AUDIO_PREFS);
      const rawMockTests = safeReadLocalJson(DFTCore.STORAGE_KEYS.MOCK_TESTS);
      const rawRevisionQueue = safeReadLocalJson(DFTCore.STORAGE_KEYS.REVISION_QUEUE);
      const rawExam = safeReadLocalJson("dft_exam");
      const rawLabelTargets = safeReadLocalJson("dft_label_targets");
      const rawTimerMode = safeReadLocalJson("dft_timer_mode", { allowRawString: true });
      const rawCountdownMinutes = safeReadLocalJson("dft_countdown_minutes");
      const rawOnboardingCompleted = safeReadLocalJson("dft_onboarding_completed");
      const rawInstallBannerDismissed = safeReadLocalJson("dft_install_banner_dismissed");
      const rawBreakSession = safeReadLocalJson("dft_break_session");
      const rawSequenceSteps = safeReadLocalJson(DFTCore.STORAGE_KEYS.SEQUENCE_STEPS);
      const rawLastStudyMode = safeReadLocalJson(DFTCore.STORAGE_KEYS.LAST_STUDY_MODE, { allowRawString: true });
      const rawLastBackupAt = safeReadLocalJson(DFTCore.STORAGE_KEYS.LAST_BACKUP_AT, { allowRawString: true });

      return {
        soundEnabled: DFTCore.normalizeSoundEnabled(rawSoundEnabled),
        audioPrefs: DFTCore.normalizeAudioPrefs(rawAudioPrefs),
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
        [STORES.SESSIONS, STORES.LABELS, STORES.SETTINGS, STORES.ACTIVE_SESSION, STORES.META],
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

      const results = await Promise.all([
        sessionsPromise,
        labelsRecordPromise,
        settingsRecordsPromise,
        activeRecordPromise,
        metaRecordsPromise,
      ]);

      const rawSessions = results[0] || [];
      const labelsRecord = results[1];
      const settingsRecords = results[2] || [];
      const activeRecord = results[3];
      const metaRecords = results[4] || [];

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

      return {
        labels: labels,
        goalMinutes: goalMinutes,
        sessions: cleanSessions,
        activeSession: activeSession,
        theme: theme,
        keepAwake: keepAwake,
        soundEnabled: soundEnabled,
        audioPrefs: audioPrefs,
        mockTests: mockTests,
        revisionQueue: revisionQueue,
        exam: exam,
        labelTargets: labelTargets,
        timerMode: timerMode,
        countdownMinutes: countdownMinutes,
        sequenceSteps: sequenceSteps,
        lastStudyMode: lastStudyMode,
        lastBackupAt: lastBackupAt,
        breakSession: breakSession,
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
        db = await openDatabase(indexedDBFactory);
        backend = "indexeddb";
      } catch (error) {
        db = null;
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
            mockTests: [],
            revisionQueue: [],
            exam: null,
            labelTargets: {},
            timerMode: "stopwatch",
            countdownMinutes: DFTCore.DEFAULT_COUNTDOWN_MINUTES,
            lastStudyMode: DFTCore.DEFAULT_STUDY_MODE,
            lastBackupAt: null,
            breakSession: null,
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
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SETTINGS], "readonly");
        const records = await requestToPromise(tx.objectStore(STORES.SETTINGS).getAll());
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
          mockTests: normalizeMockTestsList(map.mockTests),
          revisionQueue: normalizeRevisionList(map.revisionQueue),
          exam: DFTCore.normalizeExam(map.exam),
          labelTargets: DFTCore.normalizeLabelTargets(map.labelTargets),
          timerMode: DFTCore.normalizeTimerMode(map.timerMode),
          countdownMinutes: DFTCore.normalizeCountdownMinutes(map.countdownMinutes),
          sequenceSteps: DFTCore.normalizeSequenceSteps(map.sequenceSteps),
          lastStudyMode: DFTCore.normalizeSessionMode(map.lastStudyMode) || DFTCore.DEFAULT_STUDY_MODE,
          lastBackupAt: typeof map.lastBackupAt === "string" && map.lastBackupAt.trim().length > 0 ? map.lastBackupAt.trim() : null,
          breakSession: DFTCore.normalizeBreakSession(map.breakSession),
          onboardingCompleted: DFTCore.normalizeOnboardingCompleted(map.onboardingCompleted),
          installBannerDismissed: DFTCore.normalizeInstallBannerDismissed(
            map.installBannerDismissed
          ),
        };
      }
      if (backend === "memory") {
        const fallbackSettings = readFallbackSettings();
        return {
          goalMinutes: DFTCore.normalizeGoalMinutes(memoryStore[DFTCore.STORAGE_KEYS.GOAL_MINUTES]).goalMinutes,
          theme: DFTCore.normalizeThemePreference(memoryStore[DFTCore.STORAGE_KEYS.THEME]),
          keepAwake: DFTCore.normalizeKeepAwake(memoryStore[DFTCore.STORAGE_KEYS.KEEP_AWAKE]),
          soundEnabled: fallbackSettings.soundEnabled,
          audioPrefs: fallbackSettings.audioPrefs,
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
          onboardingCompleted: fallbackSettings.onboardingCompleted,
          installBannerDismissed: fallbackSettings.installBannerDismissed,
        };
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      const data = DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      });
      const fallbackSettings = readFallbackSettings();
      return {
        goalMinutes: data.goalMinutes,
        theme: data.theme,
        keepAwake: data.keepAwake,
        soundEnabled: fallbackSettings.soundEnabled,
        audioPrefs: fallbackSettings.audioPrefs,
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
        onboardingCompleted:
          fallbackSettings.onboardingCompleted ||
          Boolean(data.hasLegacyData) ||
          data.sessions.length > 0,
        installBannerDismissed: fallbackSettings.installBannerDismissed,
      };
    }

    async function saveSetting(key, value) {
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

      if (key === "goalMinutes") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.GOAL_MINUTES, value);
      }
      if (key === "keepAwake") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.KEEP_AWAKE, Boolean(value));
      }
      if (key === "soundEnabled") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.SOUND_ENABLED, Boolean(value));
      }
      if (key === "audioPrefs") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.AUDIO_PREFS, DFTCore.normalizeAudioPrefs(value));
      }
      if (key === "mockTests") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.MOCK_TESTS, normalizeMockTestsList(value));
      }
      if (key === "revisionQueue") {
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.REVISION_QUEUE, normalizeRevisionList(value));
      }
      if (key === "exam") {
        const normalizedExam = DFTCore.normalizeExam(value);
        if (normalizedExam === null) {
          return safeRemoveLocal("dft_exam");
        }
        return safeWriteLocalJson("dft_exam", normalizedExam);
      }
      if (key === "labelTargets") {
        return safeWriteLocalJson("dft_label_targets", DFTCore.normalizeLabelTargets(value));
      }
      if (key === "timerMode") {
        return safeWriteLocalJson("dft_timer_mode", DFTCore.normalizeTimerMode(value));
      }
      if (key === "countdownMinutes") {
        return safeWriteLocalJson("dft_countdown_minutes", DFTCore.normalizeCountdownMinutes(value));
      }
      if (key === "sequenceSteps") {
        return safeWriteLocalJson(
          DFTCore.STORAGE_KEYS.SEQUENCE_STEPS,
          DFTCore.normalizeSequenceSteps(value)
        );
      }
      if (key === "lastStudyMode") {
        return safeWriteLocalJson(
          DFTCore.STORAGE_KEYS.LAST_STUDY_MODE,
          DFTCore.normalizeSessionMode(value) || DFTCore.DEFAULT_STUDY_MODE
        );
      }
      if (key === "lastBackupAt") {
        if (typeof value !== "string" || value.trim().length === 0) {
          return safeRemoveLocal(DFTCore.STORAGE_KEYS.LAST_BACKUP_AT);
        }
        return safeWriteLocalJson(DFTCore.STORAGE_KEYS.LAST_BACKUP_AT, value.trim());
      }
      if (key === "breakSession") {
        const normalizedBreak = DFTCore.normalizeBreakSession(value);
        if (normalizedBreak === null) {
          return safeRemoveLocal("dft_break_session");
        }
        return safeWriteLocalJson("dft_break_session", normalizedBreak);
      }
      if (key === "onboardingCompleted") {
        return safeWriteLocalJson("dft_onboarding_completed", Boolean(value));
      }
      if (key === "installBannerDismissed") {
        return safeWriteLocalJson("dft_install_banner_dismissed", Boolean(value));
      }
      if (key === "theme") {
        return true;
      }
      return false;
    }

    async function getActiveSession() {
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.ACTIVE_SESSION], "readonly");
        const record = await requestToPromise(
          tx.objectStore(STORES.ACTIVE_SESSION).get(ACTIVE_SESSION_RECORD_ID)
        );
        return record ? DFTCore.normalizeActiveSession(record.value) : null;
      }
      const legacyRead = readLegacyLocalStorageSnapshot(localStorageObj);
      return DFTCore.migrateLegacyLocalStorageSnapshot(legacyRead.snapshot, {
        crypto: cryptoObj,
      }).activeSession;
    }

    async function saveActiveSession(session) {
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
      if (backend === "indexeddb" && db) {
        const tx = db.transaction([STORES.SESSIONS, STORES.LABELS, STORES.SETTINGS], "readwrite");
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

        await done;
        return true;
      }

      const okLabels = safeWriteLocalJson(DFTCore.STORAGE_KEYS.LABELS, payload.labels);
      const okGoal = safeWriteLocalJson(DFTCore.STORAGE_KEYS.GOAL_MINUTES, payload.goalMinutes);
      const okSessions = safeWriteLocalJson(DFTCore.STORAGE_KEYS.SESSIONS, payload.sessions);
      safeWriteLocalJson("dft_onboarding_completed", true);
      if (payload.exam !== undefined) {
        const normalizedExam = DFTCore.normalizeExam(payload.exam);
        if (normalizedExam === null) {
          safeRemoveLocal("dft_exam");
        } else {
          safeWriteLocalJson("dft_exam", normalizedExam);
        }
      }
      if (payload.labelTargets !== undefined) {
        safeWriteLocalJson("dft_label_targets", DFTCore.normalizeLabelTargets(payload.labelTargets, payload.labels));
      }
      if (payload.mockTests !== undefined) {
        safeWriteLocalJson(DFTCore.STORAGE_KEYS.MOCK_TESTS, normalizeMockTestsList(payload.mockTests));
      }
      if (payload.revisionQueue !== undefined) {
        safeWriteLocalJson(DFTCore.STORAGE_KEYS.REVISION_QUEUE, normalizeRevisionList(payload.revisionQueue));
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
      getMeta: getMeta,
      importData: importData,
      close: close,
    };
  }

  return {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    STORES: STORES,
    LABELS_RECORD_ID: LABELS_RECORD_ID,
    ACTIVE_SESSION_RECORD_ID: ACTIVE_SESSION_RECORD_ID,
    applySchemaMigrations: applySchemaMigrations,
    openDatabase: openDatabase,
    requestPersistentStorage: requestPersistentStorage,
    createStorageClient: createStorageClient,
  };
});
