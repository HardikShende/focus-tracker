import { describe, it, expect, beforeEach } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import core from "../core.js";
import storage from "../storage.js";
import examPacks from "../exam-packs.js";

function createMemoryLocalStorage(initialEntries = {}) {
  const store = new Map(Object.entries(initialEntries));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    snapshot() {
      return Object.fromEntries(store.entries());
    },
  };
}

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("Core timer logic & date formatting", () => {
  it("computes elapsed time from wall-clock timestamps across start/pause/resume", () => {
    const startMs = 1_700_000_000_000;
    const running = core.createRunningSession("Coding", startMs);
    expect(running).toEqual({
      label: "Coding",
      status: "running",
      startedAt: startMs,
      startedAtOriginal: startMs,
      elapsedBeforePauseMs: 0,
      mode: null,
    });

    expect(core.getElapsedMilliseconds(running, startMs + 12_500)).toBe(12_500);
    // Negative clock skew clamps to 0 for the current run.
    expect(core.getElapsedMilliseconds(running, startMs - 5_000)).toBe(0);

    const paused = core.pauseRunningSession(running, startMs + 15_200);
    expect(paused).toEqual({
      label: "Coding",
      status: "paused",
      startedAt: null,
      startedAtOriginal: startMs,
      elapsedBeforePauseMs: 15_200,
      mode: null,
    });
    expect(core.getElapsedMilliseconds(paused, startMs + 999_000)).toBe(15_200);

    const resumed = core.resumePausedSession(paused, startMs + 60_000);
    expect(resumed.status).toBe("running");
    expect(resumed.startedAt).toBe(startMs + 60_000);
    expect(resumed.elapsedBeforePauseMs).toBe(15_200);
    expect(core.getElapsedMilliseconds(resumed, startMs + 70_000)).toBe(25_200);
  });

  it("enforces the < 10 second discard rule on Finish", () => {
    const startMs = new Date(2026, 11, 20, 10, 0, 0, 0).getTime();
    const session = core.createRunningSession("Study", startMs);

    const nineSeconds = core.computeFinishOutcome(session, startMs + 9_999);
    expect(nineSeconds.shouldSave).toBe(false);
    expect(nineSeconds.durationSeconds).toBe(9);
    expect(nineSeconds.savedSession).toBeNull();
    expect(nineSeconds.previousActiveSession).toEqual(session);

    const tenSeconds = core.computeFinishOutcome(session, startMs + 10_000);
    expect(tenSeconds.shouldSave).toBe(true);
    expect(tenSeconds.durationSeconds).toBe(10);
    expect(tenSeconds.savedSession).not.toBeNull();
    expect(tenSeconds.savedSession.id).toBe("timed-" + startMs);
    expect(tenSeconds.savedSession.date).toBe("2026-12-20");
    expect(tenSeconds.savedSession.label).toBe("Study");
    expect(tenSeconds.savedSession.createdAt).toBe(startMs + 10_000);
    expect(tenSeconds.savedSession.mode).toBeNull();
    expect(tenSeconds.savedSession.note).toBe("");
  });

  it("formats local calendar dates without UTC drift and validates impossible dates", () => {
    const lateLocal = new Date(2026, 0, 5, 23, 55, 0, 0);
    expect(core.getLocalDateString(lateLocal)).toBe("2026-01-05");
    expect(core.isValidDateString("2026-12-20")).toBe(true);
    expect(core.isValidDateString("2026-02-30")).toBe(false);
    expect(core.isValidDateString("2026-13-01")).toBe(false);
    expect(core.isValidDateString("2026/12/20")).toBe(false);
  });

  it("calculates streaks accurately using local days", () => {
    const today = new Date(2026, 11, 20, 15, 0, 0, 0);
    const sessions = [
      { id: "1", date: "2026-12-18", label: "Coding", durationSeconds: 3600, createdAt: 1 },
      { id: "2", date: "2026-12-19", label: "Coding", durationSeconds: 3600, createdAt: 2 },
      { id: "3", date: "2026-12-20", label: "Coding", durationSeconds: 1800, createdAt: 3 },
    ];
    expect(core.calculateStreak(sessions, 60, today)).toBe(2);

    sessions.push({ id: "4", date: "2026-12-20", label: "Study", durationSeconds: 1800, createdAt: 4 });
    expect(core.calculateStreak(sessions, 60, today)).toBe(3);
  });
});

describe("UUID generation", () => {
  it("generates unique RFC4122 v4 UUIDs using crypto.randomUUID when available", () => {
    const seen = new Set();
    for (let i = 0; i < 200; i += 1) {
      const id = core.createUuid();
      expect(typeof id).toBe("string");
      expect(id.length).toBeGreaterThanOrEqual(32);
      expect(seen.has(id)).toBe(false);
      seen.add(id);
    }
  });

  it("falls back cleanly to getRandomValues and Math.random", () => {
    const noRandomUuidCrypto = {
      getRandomValues(arr) {
        for (let i = 0; i < arr.length; i += 1) {
          arr[i] = (i * 17 + 42) & 0xff;
        }
        return arr;
      },
    };
    expect(core.createUuid(noRandomUuidCrypto)).toMatch(UUID_V4_PATTERN);
    expect(core.createUuid(null)).toMatch(UUID_V4_PATTERN);
  });
});

describe("IndexedDB storage, migration, idempotency & fallback", () => {
  let idb;

  beforeEach(() => {
    idb = new IDBFactory();
  });

  it("migrates legacy localStorage data once, assigns UUIDs, leaves backup keys untouched, and is idempotent", async () => {
    const legacyActive = {
      label: "Deep Work",
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: 95_000,
    };
    const expectedMigratedActive = Object.assign({}, legacyActive, { mode: null });
    const legacySessions = [
      { date: "2026-12-19", label: "Coding", durationSeconds: 1800, createdAt: 1700000100000 },
      { id: "existing-id-1", date: "2026-12-20", label: "Study", durationSeconds: 1200 },
      { date: "bad-date", label: "Broken", durationSeconds: 60 },
    ];
    const ls = createMemoryLocalStorage({
      dft_labels: JSON.stringify(["Deep Work", "Coding", "Study"]),
      dft_goal_minutes: JSON.stringify(90),
      dft_sessions: JSON.stringify(legacySessions),
      dft_active_session: JSON.stringify(legacyActive),
      dft_theme: "light",
      dft_keep_awake: JSON.stringify(false),
    });
    const originalSnapshot = ls.snapshot();

    const fixedNow = () => new Date("2026-12-20T12:00:00.000Z");
    const client1 = storage.createStorageClient({
      indexedDB: idb,
      localStorage: ls,
      now: fixedNow,
    });

    const firstInit = await client1.init();
    expect(firstInit.backend).toBe("indexeddb");
    expect(firstInit.migrated).toBe(true);
    expect(firstInit.data.labels).toEqual(["Deep Work", "Coding", "Study"]);
    expect(firstInit.data.goalMinutes).toBe(90);
    expect(firstInit.data.theme).toBe("light");
    expect(firstInit.data.keepAwake).toBe(false);
    expect(firstInit.data.activeSession).toEqual(expectedMigratedActive);
    expect(firstInit.data.sessions).toHaveLength(2);
    expect(firstInit.data.meta.schemaVersion).toBe(core.SCHEMA_VERSION);
    expect(firstInit.data.meta.migratedFromLocalStorageAt).toBe("2026-12-20T12:00:00.000Z");

    const migratedMissingId = firstInit.data.sessions.find((s) => s.label === "Coding");
    const migratedExistingId = firstInit.data.sessions.find((s) => s.label === "Study");
    expect(migratedMissingId.id).toMatch(UUID_V4_PATTERN);
    expect(migratedMissingId.mode).toBeNull();
    expect(migratedMissingId.note).toBe("");
    expect(migratedExistingId.id).toBe("existing-id-1");
    expect(typeof migratedExistingId.createdAt).toBe("number");

    // Original localStorage keys remain intact as safety backup.
    expect(ls.snapshot()).toEqual(originalSnapshot);
    client1.close();

    // Mutate localStorage after migration and reopen IndexedDB: must NOT overwrite IDB.
    ls.setItem("dft_goal_minutes", JSON.stringify(15));
    ls.setItem("dft_labels", JSON.stringify(["Overwritten"]));
    ls.setItem("dft_sessions", JSON.stringify([]));
    ls.setItem("dft_theme", "dark");

    const client2 = storage.createStorageClient({
      indexedDB: idb,
      localStorage: ls,
      now: () => new Date("2026-12-21T12:00:00.000Z"),
    });
    const secondInit = await client2.init();
    expect(secondInit.migrated).toBe(false);
    expect(secondInit.data.goalMinutes).toBe(90);
    expect(secondInit.data.labels).toEqual(["Deep Work", "Coding", "Study"]);
    expect(secondInit.data.sessions).toHaveLength(2);
    expect(secondInit.data.theme).toBe("light");
    expect(ls.getItem("dft_theme")).toBe("light");
    expect(secondInit.data.meta.migratedFromLocalStorageAt).toBe("2026-12-20T12:00:00.000Z");
    client2.close();
  });

  it("persists CRUD operations across IndexedDB reopen", async () => {
    const ls = createMemoryLocalStorage();
    const client1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await client1.init();

    const newSession = {
      id: core.createUuid(),
      date: "2026-12-20",
      label: "Editing",
      durationSeconds: 1500,
      createdAt: 1700001000000,
      mode: "practice",
      note: "tight cut",
    };

    await client1.putSession(newSession);
    await client1.saveLabels(["Coding", "Editing", "Reading"]);
    await client1.saveSetting("goalMinutes", 120);
    await client1.saveSetting("theme", "dark");
    await client1.saveSetting("keepAwake", false);
    await client1.saveActiveSession({
      label: "Reading",
      status: "running",
      startedAt: 1700002000000,
      elapsedBeforePauseMs: 5000,
    });
    expect(ls.getItem("dft_theme")).toBe("dark");
    client1.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const loaded = await client2.init();
    expect(loaded.data.sessions).toEqual([newSession]);
    expect(loaded.data.labels).toEqual(["Coding", "Editing", "Reading"]);
    expect(loaded.data.goalMinutes).toBe(120);
    expect(loaded.data.theme).toBe("dark");
    expect(loaded.data.keepAwake).toBe(false);
    expect(loaded.data.activeSession).toEqual({
      label: "Reading",
      status: "running",
      startedAt: 1700002000000,
      elapsedBeforePauseMs: 5000,
      mode: null,
    });

    await client2.deleteSession(newSession.id);
    expect(await client2.getSessions()).toEqual([]);

    await client2.saveSetting("theme", "system");
    expect(ls.getItem("dft_theme")).toBeNull();
    client2.close();
  });

  it("falls back cleanly to localStorage when IndexedDB is unavailable or fails", async () => {
    const ls = createMemoryLocalStorage({
      dft_labels: JSON.stringify(["Coding", "Math"]),
      dft_goal_minutes: JSON.stringify(45),
      dft_sessions: JSON.stringify([
        { id: "s1", date: "2026-12-20", label: "Math", durationSeconds: 600, createdAt: 100 },
      ]),
    });

    const clientNoIdb = storage.createStorageClient({ indexedDB: null, localStorage: ls });
    const result1 = await clientNoIdb.init();
    expect(result1.backend).toBe("localstorage");
    expect(result1.data.labels).toEqual(["Coding", "Math"]);
    expect(result1.data.goalMinutes).toBe(45);
    expect(result1.data.sessions).toHaveLength(1);

    await clientNoIdb.saveSetting("goalMinutes", 75);
    expect(JSON.parse(ls.getItem("dft_goal_minutes"))).toBe(75);

    const throwingIdb = {
      open() {
        throw new Error("SecurityError: IndexedDB disabled");
      },
    };
    const clientBrokenIdb = storage.createStorageClient({ indexedDB: throwingIdb, localStorage: ls });
    const result2 = await clientBrokenIdb.init();
    expect(result2.backend).toBe("localstorage");
    expect(result2.data.goalMinutes).toBe(75);
  });

  it("handles navigator.storage.persist safely across supported, denied, throwing, and missing cases", async () => {
    expect(await storage.requestPersistentStorage({})).toBe(false);
    expect(
      await storage.requestPersistentStorage({
        storage: { persist: () => Promise.resolve(true) },
      })
    ).toBe(true);
    expect(
      await storage.requestPersistentStorage({
        storage: { persist: () => Promise.reject(new Error("Denied")) },
      })
    ).toBe(false);
    expect(
      await storage.requestPersistentStorage({
        storage: {
          persist() {
            throw new Error("Sync failure");
          },
        },
      })
    ).toBe(false);
  });
});

describe("Backup export, validation, migration & duplicate-free import", () => {
  it("exports version 4 JSON preserving existing schema shape, UUIDs, exam, labelTargets, mockTests, and revisionQueue", () => {
    const payload = core.buildBackupPayload({
      goalMinutes: 75,
      labels: ["Coding", "Study"],
      sessions: [
        { date: "2026-12-20", label: "Coding", durationSeconds: 1800, createdAt: 1700000000000 },
      ],
      exam: { name: "Finals", date: "2027-01-15" },
      labelTargets: { Coding: 300, Study: 180 },
      exportedAt: "2026-12-20T14:00:00.000Z",
    });

    expect(Object.keys(payload)).toEqual([
      "version",
      "exportedAt",
      "goalMinutes",
      "labels",
      "sessions",
      "exam",
      "labelTargets",
      "mockTests",
      "revisionQueue",
      "planner",
      "topics",
      "weeklyReviews",
      "activePackId",
      "activePackVersion",
      "setupMode",
      "setupCompletedAt",
      "sequenceSteps",
      "timerMode",
      "countdownMinutes",
      "lastStudyMode",
      "audioPrefs",
      "soundEnabled",
      "keepAwake",
      "theme",
    ]);
    expect(payload.version).toBe(5);
    expect(payload.mockTests).toEqual([]);
    expect(payload.revisionQueue).toEqual([]);
    expect(payload.topics).toEqual([]);
    expect(payload.weeklyReviews).toEqual([]);
    expect(payload.activePackId).toBeNull();
    expect(payload.activePackVersion).toBeNull();
    expect(payload.setupMode).toBeNull();
    expect(payload.setupCompletedAt).toBeNull();
    expect("skippedToday" in payload).toBe(false);
    expect(payload.timerMode).toBe("stopwatch");
    expect(payload.countdownMinutes).toBe(core.DEFAULT_COUNTDOWN_MINUTES);
    expect(payload.lastStudyMode).toBe(core.DEFAULT_STUDY_MODE);
    expect(payload.audioPrefs).toEqual(core.DEFAULT_AUDIO_PREFS);
    expect(payload.soundEnabled).toBe(true);
    expect(payload.keepAwake).toBe(true);
    expect(payload.theme).toBe("system");
    expect(payload.sequenceSteps.length).toBeGreaterThan(0);
    expect(payload.exportedAt).toBe("2026-12-20T14:00:00.000Z");
    expect(payload.goalMinutes).toBe(75);
    expect(payload.labels).toEqual(["Coding", "Study"]);
    expect(payload.exam).toEqual({ name: "Finals", date: "2027-01-15" });
    expect(payload.labelTargets).toEqual({ Coding: 300, Study: 180 });
    expect(payload.sessions[0].id).toMatch(UUID_V4_PATTERN);
    expect(payload.sessions[0].mode).toBeNull();
    expect(payload.sessions[0].note).toBe("");
  });

  it("rejects malformed or invalid backup objects", () => {
    expect(core.validateAndMigrateBackup(null).valid).toBe(false);
    expect(core.validateAndMigrateBackup([]).valid).toBe(false);
    expect(core.validateAndMigrateBackup({ goalMinutes: 0, labels: ["A"], sessions: [] }).valid).toBe(false);
    expect(core.validateAndMigrateBackup({ goalMinutes: 60, labels: [], sessions: [] }).valid).toBe(false);
    expect(core.validateAndMigrateBackup({ goalMinutes: 60, labels: ["A"], sessions: "bad" }).valid).toBe(false);
    expect(
      core.validateAndMigrateBackup({
        goalMinutes: 60,
        labels: ["A"],
        sessions: [{ date: "2026-02-30", label: "A", durationSeconds: 60 }],
      }).valid
    ).toBe(false);
    expect(
      core.validateAndMigrateBackup({
        goalMinutes: 60,
        labels: ["A"],
        sessions: [{ id: "dup", date: "2026-12-20", label: "A", durationSeconds: 60, createdAt: 1 },
                   { id: "dup", date: "2026-12-20", label: "A", durationSeconds: 60, createdAt: 2 }],
      }).valid
    ).toBe(false);
  });

  it("merges legacy backups without version or session IDs and creates 0 duplicates on re-import", () => {
    const existingState = {
      goalMinutes: 60,
      labels: ["Coding", "Study"],
      sessions: [
        {
          id: "keep-me",
          date: "2026-12-18",
          label: "Coding",
          durationSeconds: 1800,
          createdAt: 1700000000000,
          mode: null,
          note: "",
        },
      ],
    };

    const legacyBackup = {
      goalMinutes: 90,
      labels: ["Study", "Writing"],
      sessions: [
        { date: "2026-12-19", label: "Writing", durationSeconds: 2400, createdAt: 1700000500000 },
        { date: "2026-12-20", label: "Study", durationSeconds: 1200 },
      ],
    };

    const validation1 = core.validateAndMigrateBackup(legacyBackup);
    expect(validation1.valid).toBe(true);
    expect(validation1.assignedIdCount).toBe(2);

    const merge1 = core.mergeImportedBackup(existingState, validation1);
    expect(merge1.addedCount).toBe(2);
    expect(merge1.skippedDuplicateCount).toBe(0);
    expect(merge1.goalMinutes).toBe(90);
    expect(merge1.labels).toEqual(["Coding", "Study", "Writing"]);
    expect(merge1.sessions).toHaveLength(3);
    // Existing session is never wiped.
    expect(merge1.sessions.some((s) => s.id === "keep-me")).toBe(true);

    // Re-importing the exact same legacy backup produces 0 duplicates.
    const validation2 = core.validateAndMigrateBackup(legacyBackup);
    const merge2 = core.mergeImportedBackup(merge1, validation2);
    expect(merge2.addedCount).toBe(0);
    expect(merge2.skippedDuplicateCount).toBe(2);
    expect(merge2.sessions).toHaveLength(3);
  });

  it("merges new v2 backups without duplicating matching session IDs", () => {
    const existing = {
      goalMinutes: 60,
      labels: ["Coding"],
      sessions: [
        {
          id: "uuid-1",
          date: "2026-12-20",
          label: "Coding",
          durationSeconds: 1800,
          createdAt: 1700000000000,
          mode: "learn",
          note: "docs",
        },
      ],
    };

    const v2Backup = {
      version: 2,
      exportedAt: "2026-12-20T14:00:00.000Z",
      goalMinutes: 60,
      labels: ["Coding", "Practice"],
      sessions: [
        {
          id: "uuid-1",
          date: "2026-12-20",
          label: "Coding",
          durationSeconds: 1800,
          createdAt: 1700000000000,
          mode: "learn",
          note: "docs",
        },
        {
          id: "uuid-2",
          date: "2026-12-20",
          label: "Practice",
          durationSeconds: 900,
          createdAt: 1700001000000,
          mode: "practice",
          note: "drills",
        },
      ],
    };

    const validation = core.validateAndMigrateBackup(v2Backup);
    expect(validation.valid).toBe(true);
    const merged = core.mergeImportedBackup(existing, validation);
    expect(merged.addedCount).toBe(1);
    expect(merged.skippedDuplicateCount).toBe(1);
    expect(merged.sessions).toHaveLength(2);
    expect(merged.sessions[1].mode).toBe("practice");
    expect(merged.sessions[1].note).toBe("drills");
  });
});

describe("Phase 2: Exam countdown, weekly subject targets, and session modes", () => {
  it("calculates exam countdown accurately across future, today, past, and invalid states", () => {
    const refLocal = new Date(2026, 11, 20, 23, 30, 0, 0);

    const future = core.getExamCountdown({ name: "UPSC Prelims", date: "2026-12-25" }, refLocal);
    expect(future).toEqual({
      name: "UPSC Prelims",
      date: "2026-12-25",
      daysRemaining: 5,
      status: "upcoming",
      text: "UPSC Prelims · 5d",
    });

    const today = core.getExamCountdown({ name: "Mock Test", date: "2026-12-20" }, refLocal);
    expect(today.status).toBe("today");
    expect(today.daysRemaining).toBe(0);
    expect(today.text).toBe("Mock Test · Today");

    const passed = core.getExamCountdown({ name: "Midterm", date: "2026-12-18" }, refLocal);
    expect(passed.status).toBe("passed");
    expect(passed.daysRemaining).toBe(-2);
    expect(passed.text).toBe("Midterm · Passed");

    expect(core.getExamCountdown(null, refLocal)).toBeNull();
    expect(core.getExamCountdown({ name: "   ", date: "2026-12-25" }, refLocal)).toBeNull();
    expect(core.getExamCountdown({ name: "Exam", date: "2026-02-30" }, refLocal)).toBeNull();
    expect(core.normalizeExam({ name: "GATE CS", date: "" })).toEqual({ name: "GATE CS", date: "" });
    expect(core.getExamCountdown({ name: "GATE CS", date: "" }, refLocal)).toBeNull();
  });

  it("parses/formats weekly target hours and keeps labelTargets synced on delete/rename", () => {
    expect(core.parseTargetHoursToMinutes("")).toEqual({ valid: true, minutes: null });
    expect(core.parseTargetHoursToMinutes("1.5")).toEqual({ valid: true, minutes: 90 });
    expect(core.parseTargetHoursToMinutes("4")).toEqual({ valid: true, minutes: 240 });
    expect(core.parseTargetHoursToMinutes("0").valid).toBe(false);
    expect(core.parseTargetHoursToMinutes("-2").valid).toBe(false);
    expect(core.parseTargetHoursToMinutes("abc").valid).toBe(false);

    expect(core.formatTargetHours(90)).toBe("1.5");
    expect(core.formatTargetHours(240)).toBe("4");

    const targets = { Polity: 300, Economy: 180 };
    expect(core.syncLabelTargetsOnDelete(targets, "Polity")).toEqual({ Economy: 180 });
    expect(core.syncLabelTargetsOnRename(targets, "Polity", "Constitution")).toEqual({
      Constitution: 300,
      Economy: 180,
    });
  });

  it("builds 7-day subject breakdown with 0m targeted subjects first and sorted by completion %", () => {
    const windowDates = [
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
    ];
    const labels = ["Polity", "Economy", "History", "Essay", "Art"];
    const labelTargets = {
      Polity: 120, // 2h target -> 1h logged (50%)
      Economy: 120, // 2h target -> 0m logged (0%) -> should appear FIRST
      History: 60, // 1h target -> 2h logged (200%, capped 100%)
    };
    const sessions = [
      // Outside 7-day window (ignored)
      { id: "old", date: "2026-12-10", label: "Economy", durationSeconds: 7200, createdAt: 1 },
      { id: "s1", date: "2026-12-18", label: "Polity", durationSeconds: 3600, createdAt: 2 },
      { id: "s2", date: "2026-12-19", label: "History", durationSeconds: 7200, createdAt: 3 },
      { id: "s3", date: "2026-12-20", label: "Essay", durationSeconds: 1800, createdAt: 4 },
      { id: "s4", date: "2026-12-20", label: "Art", durationSeconds: 3000, createdAt: 5 },
    ];

    const breakdown = core.calculateSubjectBreakdown(sessions, labels, labelTargets, windowDates);
    expect(breakdown.map((r) => r.label)).toEqual([
      "Economy", // targeted, 0%
      "Polity", // targeted, 50%
      "History", // targeted, 200%
      "Art", // untargeted, 50m
      "Essay", // untargeted, 30m
    ]);
    expect(breakdown[0].loggedSeconds).toBe(0);
    expect(breakdown[0].progressPercent).toBe(0);
    expect(breakdown[1].progressPercent).toBe(50);
    expect(breakdown[2].progressPercent).toBe(100);
    expect(breakdown[2].isComplete).toBe(true);
    expect(breakdown[3].hasTarget).toBe(false);
  });

  it("persists session mode through start/pause/resume/finish and IndexedDB", async () => {
    const startMs = new Date(2026, 11, 20, 9, 0, 0, 0).getTime();
    const running = core.createRunningSession("Polity", startMs, "revise");
    expect(running.mode).toBe("revise");

    const paused = core.pauseRunningSession(running, startMs + 30_000);
    expect(paused.mode).toBe("revise");

    const resumed = core.resumePausedSession(paused, startMs + 40_000);
    expect(resumed.mode).toBe("revise");

    const outcome = core.computeFinishOutcome(resumed, startMs + 60_000);
    expect(outcome.shouldSave).toBe(true);
    expect(outcome.savedSession.mode).toBe("revise");
    expect(outcome.previousActiveSession.mode).toBe("revise");

    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await client.init();
    await client.saveLabels(["Coding", "Polity"]);
    await client.saveSetting("exam", { name: "Final Exam", date: "2027-02-01" });
    await client.saveSetting("labelTargets", { Polity: 240 });
    await client.saveActiveSession(paused);
    await client.putSession(outcome.savedSession);
    client.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const loaded = await client2.init();
    expect(loaded.data.exam).toEqual({ name: "Final Exam", date: "2027-02-01" });
    expect(loaded.data.labelTargets).toEqual({ Polity: 240 });
    expect(loaded.data.activeSession.mode).toBe("revise");
    expect(loaded.data.sessions[0].mode).toBe("revise");
    client2.close();
  });

  it("computes 7-day mode split percentages summing to 100, includes untagged sessions, and returns null when empty", () => {
    const windowDates = ["2026-12-19", "2026-12-20"];
    expect(core.calculateModeSplit([], windowDates)).toBeNull();

    // Only untagged sessions -> included cleanly so Study Balance equals Last 7 Days total
    const untaggedOnly = core.calculateModeSplit(
      [{ id: "1", date: "2026-12-20", label: "A", durationSeconds: 600, createdAt: 1, mode: null }],
      windowDates
    );
    expect(untaggedOnly).not.toBeNull();
    expect(untaggedOnly.totalSeconds).toBe(600);
    expect(untaggedOnly.entries.find((e) => e.mode === "untagged")).toEqual({
      mode: "untagged",
      label: "Untagged",
      seconds: 600,
      percent: 100,
    });

    // Tagged-only sessions do NOT surface an Untagged entry
    const taggedOnly = core.calculateModeSplit(
      [
        { id: "1", date: "2026-12-20", label: "A", durationSeconds: 100, createdAt: 1, mode: "learn" },
        { id: "2", date: "2026-12-20", label: "A", durationSeconds: 100, createdAt: 2, mode: "revise" },
        { id: "3", date: "2026-12-19", label: "A", durationSeconds: 100, createdAt: 3, mode: "practice" },
        // Ignored: outside window
        { id: "4", date: "2026-12-01", label: "A", durationSeconds: 9999, createdAt: 4, mode: "learn" },
      ],
      windowDates
    );
    expect(taggedOnly.totalSeconds).toBe(300);
    expect(taggedOnly.entries.map((e) => e.mode)).toEqual(["learn", "revise", "practice"]);
    expect(taggedOnly.entries.reduce((sum, e) => sum + e.percent, 0)).toBe(100);

    // Mixed tagged + legacy null/empty/undefined sessions sum exactly to Last 7 Days total
    const mixed = core.calculateModeSplit(
      [
        { id: "1", date: "2026-12-20", label: "A", durationSeconds: 100, createdAt: 1, mode: "learn" },
        { id: "2", date: "2026-12-20", label: "A", durationSeconds: 100, createdAt: 2, mode: "revise" },
        { id: "3", date: "2026-12-19", label: "A", durationSeconds: 100, createdAt: 3, mode: "practice" },
        { id: "5", date: "2026-12-20", label: "A", durationSeconds: 500, createdAt: 5, mode: null },
        { id: "6", date: "2026-12-20", label: "A", durationSeconds: 200, createdAt: 6, mode: "" },
      ],
      windowDates
    );
    expect(mixed.totalSeconds).toBe(1000);
    expect(mixed.entries.reduce((sum, e) => sum + e.seconds, 0)).toBe(1000);
    expect(mixed.entries.reduce((sum, e) => sum + e.percent, 0)).toBe(100);
    expect(mixed.entries.map((e) => e.mode)).toEqual(["learn", "revise", "practice", "untagged"]);
    expect(mixed.entries.find((e) => e.mode === "untagged").seconds).toBe(700);
  });

  it("round-trips exam, labelTargets, and mode in backups and preserves them when importing legacy backups", () => {
    const exported = core.buildBackupPayload({
      goalMinutes: 120,
      labels: ["Polity", "Economy"],
      sessions: [
        {
          id: "m1",
          date: "2026-12-20",
          label: "Polity",
          durationSeconds: 1800,
          createdAt: 1700000000000,
          mode: "learn",
          note: "",
        },
      ],
      exam: { name: "Bar Exam", date: "2027-03-10" },
      labelTargets: { Polity: 300, Economy: 180 },
      exportedAt: "2026-12-20T15:00:00.000Z",
    });

    const v3Validation = core.validateAndMigrateBackup(exported);
    expect(v3Validation.valid).toBe(true);
    expect(v3Validation.hasExam).toBe(true);
    expect(v3Validation.hasLabelTargets).toBe(true);
    const importedV3 = core.mergeImportedBackup(
      { labels: [], goalMinutes: 60, sessions: [], exam: null, labelTargets: {} },
      v3Validation
    );
    expect(importedV3.exam).toEqual({ name: "Bar Exam", date: "2027-03-10" });
    expect(importedV3.labelTargets).toEqual({ Polity: 300, Economy: 180 });
    expect(importedV3.sessions[0].mode).toBe("learn");

    // Importing an old backup without exam, labelTargets, mode, or session id must preserve existing exam/targets.
    const legacyBackup = {
      goalMinutes: 90,
      labels: ["Polity", "History"],
      sessions: [
        { date: "2026-12-19", label: "History", durationSeconds: 900, createdAt: 1700000100000 },
      ],
    };
    const legacyValidation = core.validateAndMigrateBackup(legacyBackup);
    expect(legacyValidation.valid).toBe(true);
    expect(legacyValidation.hasExam).toBe(false);
    expect(legacyValidation.hasLabelTargets).toBe(false);
    const afterLegacy = core.mergeImportedBackup(importedV3, legacyValidation);
    expect(afterLegacy.exam).toEqual({ name: "Bar Exam", date: "2027-03-10" });
    expect(afterLegacy.labelTargets).toEqual({ Polity: 300, Economy: 180 });
    expect(afterLegacy.sessions).toHaveLength(2);

    // Re-import legacy backup -> 0 duplicates
    const afterLegacyAgain = core.mergeImportedBackup(
      afterLegacy,
      core.validateAndMigrateBackup(legacyBackup)
    );
    expect(afterLegacyAgain.addedCount).toBe(0);
    expect(afterLegacyAgain.skippedDuplicateCount).toBe(1);
    expect(afterLegacyAgain.sessions).toHaveLength(2);
  });
});

describe("Exam OS upgrade: ring overtime, decimal formatting, heatmap, countdown, study log & note persistence", () => {
  it("computes daily-goal ring progress and overtime arc without resetting base ring", () => {
    const goalMs = 6 * 60 * 60 * 1000;

    const zero = core.calculateDailyGoalRingProgress(0, 0, goalMs);
    expect(zero.baseFraction).toBe(0);
    expect(zero.overtimeFraction).toBe(0);
    expect(zero.isOvertime).toBe(false);
    expect(zero.dotFraction).toBe(0);

    const half = core.calculateDailyGoalRingProgress(goalMs * 0.3, goalMs * 0.2, goalMs);
    expect(half.baseFraction).toBeCloseTo(0.5, 6);
    expect(half.overtimeFraction).toBe(0);
    expect(half.isOvertime).toBe(false);
    expect(half.dotFraction).toBeCloseTo(0.5, 6);

    const full = core.calculateDailyGoalRingProgress(goalMs, 0, goalMs);
    expect(full.baseFraction).toBe(1);
    expect(full.overtimeFraction).toBe(0);
    expect(full.isOvertime).toBe(false);
    expect(full.dotFraction).toBe(1);

    const overtime = core.calculateDailyGoalRingProgress(goalMs * 1.1, goalMs * 0.25, goalMs);
    expect(overtime.baseFraction).toBe(1);
    expect(overtime.isOvertime).toBe(true);
    expect(overtime.overtimeFraction).toBeCloseTo(0.35, 6);
    expect(overtime.dotFraction).toBeCloseTo(0.35, 6);
  });

  it("formats exact additive Xh Ym / Xm durations, ratios, session durations, clock digits, and HH:MM goals", () => {
    expect(core.fmtHours(0)).toBe("0h");
    expect(core.fmtHours(6 * 3600)).toBe("6h");
    expect(core.fmtHours(Math.round(34.3 * 3600))).toBe("34h 18m");
    expect(core.fmtHours(Math.round(4.9 * 3600))).toBe("4h 54m");
    expect(core.fmtHours(45 * 60)).toBe("45m");
    expect(core.fmtHours(65 * 60)).toBe("1h 05m");

    // Regression: 90m + 75m + 65m = 230m sums cleanly with zero rounding drift.
    const timedA = 90 * 60;
    const timedB = 75 * 60;
    const offlineC = 65 * 60;
    const total = timedA + timedB + offlineC;
    expect(core.fmtSessionDur(timedA)).toBe("1h 30m");
    expect(core.fmtSessionDur(timedB)).toBe("1h 15m");
    expect(core.fmtSessionDur(offlineC)).toBe("1h 05m");
    expect(core.fmtHours(timedA + timedB)).toBe("2h 45m");
    expect(core.fmtHours(total)).toBe("3h 50m");
    expect(core.formatTimedOfflineSplit(timedA + timedB, offlineC)).toBe(
      "2h 45m timed · 1h 05m offline"
    );
    expect(core.fmtRatio(total, 6 * 3600)).toBe("3h 50m / 6h");

    expect(core.fmtRatio(Math.round(3.7 * 3600), 6 * 3600)).toBe("3h 42m / 6h");
    expect(core.fmtRatio(Math.round(1.8 * 3600), 10 * 3600)).toBe("1h 48m / 10h");
    expect(core.fmtRatio(0, 6 * 3600)).toBe("0 / 6h");

    expect(core.fmtSessionDur(45)).toBe("45s");
    expect(core.fmtSessionDur(55 * 60)).toBe("55m");
    expect(core.fmtSessionDur(60 * 60)).toBe("1h");
    expect(core.fmtSessionDur(90 * 60)).toBe("1h 30m");

    expect(core.formatClockDisplay(0)).toEqual({ text: "00:00", isLong: false });
    expect(core.formatClockDisplay(59 * 60 * 1000)).toEqual({ text: "59:00", isLong: false });
    expect(core.formatClockDisplay(60 * 60 * 1000)).toEqual({ text: "01:00:00", isLong: true });

    expect(core.minutesToHoursMinutes(360)).toEqual({ hours: 6, minutes: 0 });
    expect(core.minutesToHoursMinutes(145)).toEqual({ hours: 2, minutes: 25 });
    expect(core.hoursMinutesToMinutes("06", "00")).toEqual({ valid: true, totalMinutes: 360 });
    expect(core.hoursMinutesToMinutes("01", "30")).toEqual({ valid: true, totalMinutes: 90 });
    expect(core.hoursMinutesToMinutes("00", "00").valid).toBe(false);
    expect(core.hoursMinutesToMinutes("17", "00").valid).toBe(false);
    expect(core.hoursMinutesToMinutes("01", "60").valid).toBe(false);
  });

  it("buckets goal-ring dot matrix into 5 goal-relative levels and builds a 20-week grid from real sessions", () => {
    // Default goalMinutes = 360 (6h): 0 -> 0, <3h (<50%) -> 1, 3h..<6h (50-99%) -> 2, 6h..<7.8h (100-129%) -> 3, >=7.8h (>=130%) -> 4
    expect(core.getHeatmapLevel(0)).toBe(0);
    expect(core.getHeatmapLevel(1.5 * 3600)).toBe(1);
    expect(core.getHeatmapLevel(3 * 3600 - 1)).toBe(1);
    expect(core.getHeatmapLevel(3 * 3600)).toBe(2);
    expect(core.getHeatmapLevel(5 * 3600)).toBe(2);
    expect(core.getHeatmapLevel(6 * 3600 - 1)).toBe(2);
    expect(core.getHeatmapLevel(6 * 3600)).toBe(3);
    expect(core.getHeatmapLevel(7.5 * 3600)).toBe(3);
    expect(core.getHeatmapLevel(7.8 * 3600)).toBe(4);
    expect(core.getHeatmapLevel(9 * 3600)).toBe(4);

    // Custom daily goal (240m = 4h): 0m -> 0, 1h -> 1, 2h -> 2, 4h -> 3, 5h 12m (312m = 130%) -> 4
    expect(core.getHeatmapLevel(0, 240)).toBe(0);
    expect(core.getHeatmapLevel(60 * 60, 240)).toBe(1);
    expect(core.getHeatmapLevel(120 * 60, 240)).toBe(2);
    expect(core.getHeatmapLevel(240 * 60, 240)).toBe(3);
    expect(core.getHeatmapLevel(311 * 60, 240)).toBe(3);
    expect(core.getHeatmapLevel(312 * 60, 240)).toBe(4);

    const refDate = new Date(2026, 11, 20, 12, 0, 0, 0);
    const sessions = [
      { id: "h1", date: "2026-12-18", label: "Polity", durationSeconds: 5 * 3600, createdAt: 1 },
      { id: "h2", date: "2026-12-19", label: "Economy", durationSeconds: 8 * 3600, createdAt: 2 },
      { id: "h3", date: "2026-12-20", label: "Polity", durationSeconds: 1.5 * 3600, createdAt: 3 },
    ];
    const grid = core.buildHeatmapGrid(sessions, refDate, 20, 360);
    expect(grid.weeks).toHaveLength(20);
    expect(grid.totalDays).toBe(140);

    const flat = grid.weeks.flat();
    expect(flat.find((c) => c.date === "2026-12-18").level).toBe(2);
    expect(flat.find((c) => c.date === "2026-12-18").readout).toBe("18 Dec, 5h");
    expect(flat.find((c) => c.date === "2026-12-19").level).toBe(4);
    expect(flat.find((c) => c.date === "2026-12-20").level).toBe(1);
    expect(flat.find((c) => c.date === "2026-12-20").isToday).toBe(true);
    expect(flat.find((c) => c.date === "2026-12-17").level).toBe(0);

    // Same 5h session hits Goal (level 3) when daily goal is 240m (4h)
    const customGoalGrid = core.buildHeatmapGrid(sessions, refDate, 20, 240);
    expect(customGoalGrid.weeks.flat().find((c) => c.date === "2026-12-18").level).toBe(3);
  });

  it("groups study log by date, filters by subject, and persists session notes", async () => {
    const refDate = new Date(2026, 11, 20, 15, 0, 0, 0);
    const startMs = refDate.getTime() - 120_000;
    const running = core.createRunningSession("Polity", startMs, "learn", {
      note: "Fundamental Rights",
    });
    const paused = core.pauseRunningSession(running, startMs + 60_000);
    expect(paused.note).toBe("Fundamental Rights");
    const resumed = core.resumePausedSession(paused, startMs + 70_000);
    const outcome = core.computeFinishOutcome(resumed, startMs + 100_000);
    expect(outcome.shouldSave).toBe(true);
    expect(outcome.savedSession.note).toBe("Fundamental Rights");

    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await client.init();
    await client.putSession(outcome.savedSession);
    client.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const loaded = await client2.init();
    expect(loaded.data.sessions[0].note).toBe("Fundamental Rights");
    client2.close();

    const sessions = [
      { id: "a", date: "2026-12-20", label: "Polity", durationSeconds: 3600, createdAt: 30, note: "Laxmikanth ch 3" },
      { id: "b", date: "2026-12-19", label: "Economy", durationSeconds: 1800, createdAt: 20, note: "Inflation" },
      { id: "c", date: "2026-12-18", label: "Polity", durationSeconds: 5400, createdAt: 10, note: "PYQs" },
    ];

    const allGrouped = core.groupSessionsForLog(sessions, { subject: "all", referenceDate: refDate });
    expect(allGrouped.totalMatchingCount).toBe(3);
    expect(allGrouped.groups.map((g) => g.headerLabel)).toEqual(["Today", "Yesterday", "Fri, 18 Dec"]);

    const polityOnly = core.groupSessionsForLog(sessions, { subject: "Polity", referenceDate: refDate });
    expect(polityOnly.totalMatchingCount).toBe(2);
    expect(polityOnly.groups.map((g) => g.date)).toEqual(["2026-12-20", "2026-12-18"]);
  });

  it("computes Study Block countdown elapsed, remaining, completion, and cap-to-target duration", () => {
    const startMs = new Date(2026, 11, 20, 10, 0, 0, 0).getTime();
    const targetMs = 25 * 60 * 1000;
    const running = core.createRunningSession("CSAT", startMs, "practice", {
      timerMode: "countdown",
      targetDurationMs: targetMs,
      note: "RC drills",
    });

    const mid = core.getCountdownState(running, startMs + 10 * 60 * 1000);
    expect(mid.elapsedMs).toBe(10 * 60 * 1000);
    expect(mid.remainingMs).toBe(15 * 60 * 1000);
    expect(mid.progressFraction).toBeCloseTo(0.4, 6);
    expect(mid.isComplete).toBe(false);

    const over = core.getCountdownState(running, startMs + 30 * 60 * 1000);
    expect(over.remainingMs).toBe(0);
    expect(over.progressFraction).toBe(1);
    expect(over.isComplete).toBe(true);

    const finished = core.computeFinishOutcome(running, startMs + 30 * 60 * 1000);
    expect(finished.shouldSave).toBe(true);
    expect(finished.durationSeconds).toBe(25 * 60);
    expect(finished.savedSession.note).toBe("RC drills");
  });

  it("round-trips session notes in JSON backups and keeps legacy imports duplicate-free", () => {
    const exported = core.buildBackupPayload({
      goalMinutes: 360,
      labels: ["Polity", "Economy"],
      sessions: [
        {
          id: "n1",
          date: "2026-12-20",
          label: "Polity",
          durationSeconds: 3600,
          createdAt: 1700000000000,
          mode: "revise",
          note: "Revised Articles 12-35",
        },
      ],
      exam: { name: "UPSC Prelims", date: "2027-05-11" },
      labelTargets: { Polity: 600 },
      exportedAt: "2026-12-20T15:00:00.000Z",
    });

    const v = core.validateAndMigrateBackup(exported);
    expect(v.valid).toBe(true);
    const merged = core.mergeImportedBackup(
      { labels: [], goalMinutes: 60, sessions: [], exam: null, labelTargets: {} },
      v
    );
    expect(merged.sessions[0].note).toBe("Revised Articles 12-35");

    const legacy = {
      goalMinutes: 120,
      labels: ["Study"],
      sessions: [{ date: "2026-12-17", label: "Study", durationSeconds: 2700, createdAt: 1700000005000 }],
    };
    const once = core.mergeImportedBackup(merged, core.validateAndMigrateBackup(legacy));
    const twice = core.mergeImportedBackup(once, core.validateAndMigrateBackup(legacy));
    expect(once.addedCount).toBe(1);
    expect(twice.addedCount).toBe(0);
    expect(twice.skippedDuplicateCount).toBe(1);
    expect(twice.sessions).toHaveLength(2);
  });

  it("calculates best streak and flags neglected targeted subjects below 40%", () => {
    const sessions = [
      { id: "1", date: "2026-12-10", label: "Polity", durationSeconds: 3600, createdAt: 1 },
      { id: "2", date: "2026-12-11", label: "Polity", durationSeconds: 3600, createdAt: 2 },
      { id: "3", date: "2026-12-12", label: "Polity", durationSeconds: 3600, createdAt: 3 },
      { id: "4", date: "2026-12-20", label: "Polity", durationSeconds: 3600, createdAt: 4 },
    ];
    expect(core.calculateBestStreak(sessions, 60)).toBe(3);

    const breakdown = core.calculateSubjectBreakdown(
      sessions,
      ["Polity", "Economy"],
      { Polity: 120, Economy: 300 },
      ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"]
    );
    expect(breakdown[0].label).toBe("Economy");
    expect(breakdown[0].isBehind).toBe(true);
    expect(breakdown[1].label).toBe("Polity");
    expect(breakdown[1].isBehind).toBe(false);
  });
});

describe("Onboarding, General default labels & Study Block custom duration", () => {
  it("uses ['General'] and the system theme as fresh-install defaults and never seeds generic Coding/Study/Editing/Other", async () => {
    expect(core.DEFAULT_LABELS).toEqual(["General"]);
    expect(core.normalizeLabels(null).labels).toEqual(["General"]);
    expect(core.normalizeLabels([]).labels).toEqual(["General"]);
    expect(core.normalizeThemePreference(null)).toBe("system");
    expect(core.normalizeThemePreference(undefined)).toBe("system");
    expect(core.normalizeThemePreference("invalid")).toBe("system");
    expect(core.normalizeThemePreference("light")).toBe("light");
    expect(core.normalizeThemePreference("dark")).toBe("dark");
    expect(core.normalizeThemePreference("system")).toBe("system");

    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const res = await client.init();
    expect(res.data.labels).toEqual(["General"]);
    expect(res.data.theme).toBe("system");
    expect(res.data.onboardingCompleted).toBe(false);
    expect(res.data.installBannerDismissed).toBe(false);
    expect(res.data.hasLegacyData).toBe(false);
    expect(
      core.shouldShowOnboarding({
        onboardingCompleted: res.data.onboardingCompleted,
        sessions: res.data.sessions,
        hasLegacyData: res.data.hasLegacyData,
      })
    ).toBe(false);
    client.close();
  });

  it("gates onboarding off unconditionally while preserving legacy migration & import compatibility", async () => {
    expect(core.shouldShowOnboarding({ onboardingCompleted: true, sessions: [], hasLegacyData: false })).toBe(false);
    expect(core.shouldShowOnboarding({ onboardingCompleted: false, sessions: [{ id: "1" }], hasLegacyData: false })).toBe(false);
    expect(core.shouldShowOnboarding({ onboardingCompleted: false, sessions: [], hasLegacyData: true })).toBe(false);
    expect(core.shouldShowOnboarding({ onboardingCompleted: false, sessions: [], hasLegacyData: false })).toBe(false);

    // Legacy localStorage migration marks onboardingCompleted = true and preserves legacy labels
    const idbLegacy = new IDBFactory();
    const lsLegacy = createMemoryLocalStorage({
      dft_labels: JSON.stringify(["Polity", "Economy"]),
    });
    const clientLegacy = storage.createStorageClient({ indexedDB: idbLegacy, localStorage: lsLegacy });
    const migrated = await clientLegacy.init();
    expect(migrated.data.labels).toEqual(["Polity", "Economy"]);
    expect(migrated.data.onboardingCompleted).toBe(true);
    expect(migrated.data.hasLegacyData).toBe(true);
    clientLegacy.close();

    // Backup import on a fresh DB automatically marks onboardingCompleted = true
    const idbFresh = new IDBFactory();
    const lsFresh = createMemoryLocalStorage();
    const clientFresh = storage.createStorageClient({ indexedDB: idbFresh, localStorage: lsFresh });
    await clientFresh.init();
    await clientFresh.importData({
      labels: ["Physics", "Math"],
      goalMinutes: 240,
      sessions: [],
      exam: null,
      labelTargets: {},
    });
    const afterImport = await clientFresh.getSettings();
    expect(afterImport.onboardingCompleted).toBe(true);
    clientFresh.close();
  });

  it("validates custom Study Block duration updates (1..240 minutes)", () => {
    expect(core.normalizeStudyBlockMinutes("1")).toEqual({ valid: true, minutes: 1 });
    expect(core.normalizeStudyBlockMinutes("45")).toEqual({ valid: true, minutes: 45 });
    expect(core.normalizeStudyBlockMinutes("240")).toEqual({ valid: true, minutes: 240 });
    expect(core.normalizeStudyBlockMinutes("0").valid).toBe(false);
    expect(core.normalizeStudyBlockMinutes("241").valid).toBe(false);
    expect(core.normalizeStudyBlockMinutes("45.5").valid).toBe(false);
    expect(core.normalizeStudyBlockMinutes("").valid).toBe(false);
    expect(core.normalizeStudyBlockMinutes("abc").valid).toBe(false);
  });

  it("keeps onboarding and Settings install card disabled while gating deferred install banner on sessions, install mode, and dismissal", () => {
    // Zero onboarding wizard (locked product decision)
    expect(core.getOnboardingStepCount(true)).toBe(0);
    expect(core.getOnboardingStepCount(false)).toBe(0);

    // 0 sessions -> banner strictly hidden even with deferred prompt or iOS Safari
    expect(
      core.shouldShowInstallBanner({
        sessionCount: 0,
        isInstalled: false,
        bannerDismissed: false,
      })
    ).toBe(false);
    expect(
      core.getInstallUiState({
        isInstalled: false,
        sessionCount: 0,
        bannerDismissed: false,
        hasDeferredPrompt: true,
        installDismissed: false,
        isIosSafari: false,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: false,
      installBannerMode: "hidden",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });

    // >= 1 session in Chromium with beforeinstallprompt -> banner shown in prompt mode (Settings card never shown)
    expect(
      core.shouldShowInstallBanner({
        sessionCount: 1,
        isInstalled: false,
        bannerDismissed: false,
      })
    ).toBe(true);
    expect(
      core.getInstallUiState({
        isInstalled: false,
        sessionCount: 1,
        bannerDismissed: false,
        hasDeferredPrompt: true,
        installDismissed: false,
        isIosSafari: false,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: true,
      installBannerMode: "prompt",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });

    // >= 1 session on iOS Safari -> banner shown in ios guide mode
    expect(
      core.getInstallUiState({
        isInstalled: false,
        sessionCount: 2,
        bannerDismissed: false,
        hasDeferredPrompt: false,
        installDismissed: false,
        isIosSafari: true,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: true,
      installBannerMode: "ios",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });

    // >= 1 session on browser without beforeinstallprompt -> banner shown in manual guide mode
    expect(
      core.getInstallUiState({
        isInstalled: false,
        sessions: [{ id: "s1" }],
        bannerDismissed: false,
        hasDeferredPrompt: false,
        installDismissed: false,
        isIosSafari: false,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: true,
      installBannerMode: "manual",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });

    // Dismissed banner -> hidden, Settings install card remains disabled
    expect(
      core.getInstallUiState({
        isInstalled: false,
        sessionCount: 3,
        bannerDismissed: true,
        hasDeferredPrompt: true,
        installDismissed: false,
        isIosSafari: false,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: false,
      installBannerMode: "hidden",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });

    // Installed / standalone -> both banner and Settings install section completely hidden
    expect(
      core.getInstallUiState({
        isInstalled: true,
        sessionCount: 10,
        bannerDismissed: false,
        hasDeferredPrompt: true,
        installDismissed: false,
        isIosSafari: false,
        iosHintDismissed: false,
      })
    ).toEqual({
      showOnboardingInstallStep: false,
      onboardingStepCount: 0,
      showInstallBanner: false,
      installBannerMode: "hidden",
      showSettingsSection: false,
      showSettingsPromptRow: false,
      showSettingsIosRow: false,
      showSettingsManualRow: false,
    });
  });

  it("persists installBannerDismissed through storage client in IndexedDB and localStorage fallback", async () => {
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const initial = await client1.init();
    expect(initial.data.installBannerDismissed).toBe(false);

    await client1.saveSetting("installBannerDismissed", true);
    client1.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const reloaded = await client2.init();
    expect(reloaded.data.installBannerDismissed).toBe(true);
    expect((await client2.getSettings()).installBannerDismissed).toBe(true);
    client2.close();

    const fallbackLs = createMemoryLocalStorage();
    const fallback1 = storage.createStorageClient({ indexedDB: null, localStorage: fallbackLs });
    expect((await fallback1.init()).data.installBannerDismissed).toBe(false);
    await fallback1.saveSetting("installBannerDismissed", true);
    expect(fallbackLs.getItem("dft_install_banner_dismissed")).toBe("true");
    expect((await fallback1.getSettings()).installBannerDismissed).toBe(true);
  });

  it("detects install platform accurately for iOS (incl. iPadOS desktop UA), Android, and Desktop", () => {
    expect(
      core.detectInstallPlatform(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
        5
      )
    ).toBe("ios");
    expect(
      core.detectInstallPlatform(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
        5
      )
    ).toBe("ios");
    expect(
      core.detectInstallPlatform(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
        0
      )
    ).toBe("desktop");
    expect(
      core.detectInstallPlatform(
        "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/128.0.0.0 Mobile Safari/537.36",
        5
      )
    ).toBe("android");
    expect(
      core.detectInstallPlatform(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36",
        0
      )
    ).toBe("desktop");
    expect(core.detectInstallPlatform("", 0)).toBe("desktop");
  });
});

describe("Block Complete, Break Countdown & Completion Sound", () => {
  it("recommends break minutes based on Study Block duration", () => {
    expect(core.getRecommendedBreakMinutes(25)).toBe(5);
    expect(core.getRecommendedBreakMinutes(30)).toBe(5);
    expect(core.getRecommendedBreakMinutes(50)).toBe(10);
    expect(core.getRecommendedBreakMinutes(60)).toBe(10);
    expect(core.getRecommendedBreakMinutes(90)).toBe(15);
    expect(core.getRecommendedBreakMinutes(180)).toBe(15);
  });

  it("tracks timestamp-based break countdown without mutating study session totals", () => {
    const startMs = 1_700_000_000_000;
    const targetDurationMs = 10 * 60 * 1000;
    const breakSession = {
      durationMinutes: 10,
      targetDurationMs,
      breakEndsAt: startMs + targetDurationMs,
    };
    const sessions = [
      { id: "s1", date: "2026-12-20", label: "Polity", durationSeconds: 3000, createdAt: startMs },
    ];
    const totalBefore = core.calculateTotalSeconds(sessions);

    const mid = core.getBreakCountdownState(breakSession, startMs + 4 * 60 * 1000);
    expect(mid.remainingMs).toBe(6 * 60 * 1000);
    expect(mid.elapsedMs).toBe(4 * 60 * 1000);
    expect(mid.progressFraction).toBeCloseTo(0.4, 6);
    expect(mid.isComplete).toBe(false);

    const done = core.getBreakCountdownState(breakSession, startMs + 12 * 60 * 1000);
    expect(done.remainingMs).toBe(0);
    expect(done.progressFraction).toBe(1);
    expect(done.isComplete).toBe(true);

    // Study session list and totals remain completely untouched.
    expect(sessions).toHaveLength(1);
    expect(core.calculateTotalSeconds(sessions)).toBe(totalBefore);
  });

  it("defaults soundEnabled to true and persists toggle state across IndexedDB reopen", async () => {
    expect(core.normalizeSoundEnabled(undefined)).toBe(true);
    expect(core.normalizeSoundEnabled(null)).toBe(true);
    expect(core.normalizeSoundEnabled(true)).toBe(true);
    expect(core.normalizeSoundEnabled(false)).toBe(false);

    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const initial = await client1.init();
    expect(initial.data.soundEnabled).toBe(true);

    await client1.saveSetting("soundEnabled", false);
    client1.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const reloaded = await client2.init();
    expect(reloaded.data.soundEnabled).toBe(false);
    client2.close();
  });
});

describe("v2-redesign fixes: presets, fallback parity, startedAtOriginal, midnight rollover & break persistence", () => {
  it("includes GATE CS preset alongside UPSC, JEE, NEET, CAT, and USMLE with reconciled targets and no fabricated dates", () => {
    const ids = core.EXAM_PRESETS.map((p) => p.id);
    expect(ids).toEqual(expect.arrayContaining(["upsc", "jee", "neet", "cat", "usmle", "gate"]));

    for (const preset of core.EXAM_PRESETS) {
      expect(preset.daysAhead).toBeUndefined();
      const targetSum = preset.subjects.reduce((sum, subject) => {
        expect(preset.labelTargets[subject]).toBeGreaterThan(0);
        return sum + preset.labelTargets[subject];
      }, 0);
      expect(targetSum).toBe(preset.goalMinutes * 7);
    }

    const gate = core.EXAM_PRESETS.find((p) => p.id === "gate");
    expect(gate.shortName).toBe("GATE");
    expect(gate.name).toBe("GATE CS");
    expect(gate.goalMinutes).toBe(360);
    expect(gate.subjects.length).toBeGreaterThanOrEqual(6);

    const freshPlan = core.planExamPresetSwitch(
      { exam: null, labels: ["General"], labelTargets: {}, goalMinutes: 60, sessions: [] },
      { name: gate.name, goalMinutes: gate.goalMinutes, subjects: gate.subjects, labelTargets: gate.labelTargets }
    );
    expect(freshPlan.exam).toEqual({ name: "GATE CS", date: "" });

    const preservedDatePlan = core.planExamPresetSwitch(
      {
        exam: { name: "UPSC Prelims", date: "2027-02-07" },
        labels: ["Polity"],
        labelTargets: { Polity: 600 },
        goalMinutes: 480,
        sessions: [],
      },
      { name: gate.name, goalMinutes: gate.goalMinutes, subjects: gate.subjects, labelTargets: gate.labelTargets }
    );
    expect(preservedDatePlan.exam).toEqual({ name: "GATE CS", date: "2027-02-07" });
  });

  it("replaces labels and labelTargets on preset switch without stacking and preserves history", () => {
    const upsc = core.EXAM_PRESETS.find((p) => p.id === "upsc");
    const gate = core.EXAM_PRESETS.find((p) => p.id === "gate");

    const existingSessions = [
      { id: "s-pol", date: "2026-12-20", label: "Polity", durationSeconds: 3600, createdAt: 100 },
      { id: "s-eco", date: "2026-12-20", label: "Economy", durationSeconds: 1800, createdAt: 200 },
      { id: "s-math", date: "2026-12-20", label: "math", durationSeconds: 900, createdAt: 300 },
    ];
    const sessionsSnapshot = JSON.parse(JSON.stringify(existingSessions));

    const plan = core.planExamPresetSwitch(
      {
        labels: upsc.subjects.slice(),
        labelTargets: Object.assign({}, upsc.labelTargets),
        goalMinutes: upsc.goalMinutes,
        sessions: existingSessions,
      },
      {
        name: gate.name,
        date: core.getPresetExamDate(gate.daysAhead, new Date(2026, 11, 23, 12, 0, 0, 0)),
        goalMinutes: gate.goalMinutes,
        subjects: gate.subjects,
        labelTargets: gate.labelTargets,
      }
    );

    expect(plan).not.toBeNull();
    expect(plan.exam.name).toBe("GATE CS");
    expect(plan.labels).toEqual(gate.subjects);
    expect(plan.labels).not.toContain("Polity");
    expect(plan.labels).not.toContain("Economy");
    expect(plan.labelTargets).toEqual(gate.labelTargets);
    expect(plan.labelTargets.Polity).toBeUndefined();
    expect(plan.goalMinutes).toBe(gate.goalMinutes);
    // "math" matches "Math" case-insensitively, so only Polity & Economy are unmatched.
    expect(plan.unmatchedSessionSubjects).toEqual(["Polity", "Economy"]);
    // Past sessions remain completely untouched.
    expect(existingSessions).toEqual(sessionsSnapshot);

    // Custom preset without explicit labelTargets replaces labels and drops removed targets.
    const customPlan = core.planExamPresetSwitch(
      {
        labels: ["Polity", "Economy"],
        labelTargets: { Polity: 300, Economy: 180 },
        goalMinutes: 240,
        sessions: existingSessions,
      },
      {
        name: "My Exam",
        date: "2027-04-01",
        goalMinutes: 300,
        subjects: ["Polity", "DBMS"],
      }
    );
    expect(customPlan.labels).toEqual(["Polity", "DBMS"]);
    expect(customPlan.labelTargets).toEqual({ Polity: 300 });
    expect(customPlan.unmatchedSessionSubjects).toEqual(["Economy", "math"]);
    expect(core.getUnmatchedSessionSubjects(existingSessions, ["Polity", "Economy", "Math"])).toEqual([]);
  });

  it("restores and normalizes all settings in localStorage fallback for both init() and getSettings()", async () => {
    const futureBreak = {
      durationMinutes: 10,
      targetDurationMs: 10 * 60 * 1000,
      breakEndsAt: 1_800_000_600_000,
    };
    const ls = createMemoryLocalStorage({
      dft_labels: JSON.stringify(["DBMS", "OS"]),
      dft_goal_minutes: JSON.stringify(180),
      dft_theme: "dark",
      dft_keep_awake: JSON.stringify(false),
      dft_sound_enabled: JSON.stringify(false),
      dft_exam: JSON.stringify({ name: "GATE CS", date: "2027-05-22" }),
      dft_label_targets: JSON.stringify({ DBMS: 240, OS: 300, Ghost: 120 }),
      dft_timer_mode: JSON.stringify("countdown"),
      dft_countdown_minutes: JSON.stringify(90),
      dft_onboarding_completed: JSON.stringify(true),
      dft_break_session: JSON.stringify(futureBreak),
    });

    const client1 = storage.createStorageClient({ indexedDB: null, localStorage: ls });
    const initRes = await client1.init();
    expect(initRes.backend).toBe("localstorage");
    expect(initRes.data.soundEnabled).toBe(false);
    expect(initRes.data.exam).toEqual({ name: "GATE CS", date: "2027-05-22" });
    expect(initRes.data.labelTargets).toEqual({ DBMS: 240, OS: 300 });
    expect(initRes.data.timerMode).toBe("countdown");
    expect(initRes.data.countdownMinutes).toBe(90);
    expect(initRes.data.onboardingCompleted).toBe(true);
    expect(initRes.data.breakSession).toEqual(futureBreak);

    const settings1 = await client1.getSettings();
    expect(settings1.goalMinutes).toBe(180);
    expect(settings1.theme).toBe("dark");
    expect(settings1.keepAwake).toBe(false);
    expect(settings1.soundEnabled).toBe(false);
    expect(settings1.exam).toEqual({ name: "GATE CS", date: "2027-05-22" });
    expect(settings1.labelTargets).toEqual({ DBMS: 240, OS: 300 });
    expect(settings1.timerMode).toBe("countdown");
    expect(settings1.countdownMinutes).toBe(90);
    expect(settings1.onboardingCompleted).toBe(true);
    expect(settings1.breakSession).toEqual(futureBreak);

    // Mutate via saveSetting in fallback mode and verify reopen reads updated values.
    await client1.saveSetting("soundEnabled", true);
    await client1.saveSetting("exam", { name: "UPSC", date: "2027-06-01" });
    await client1.saveSetting("labelTargets", { DBMS: 360 });
    await client1.saveSetting("timerMode", "stopwatch");
    await client1.saveSetting("countdownMinutes", 25);
    await client1.saveSetting("breakSession", null);

    const client2 = storage.createStorageClient({ indexedDB: null, localStorage: ls });
    const reloaded = await client2.init();
    expect(reloaded.data.soundEnabled).toBe(true);
    expect(reloaded.data.exam).toEqual({ name: "UPSC", date: "2027-06-01" });
    expect(reloaded.data.labelTargets).toEqual({ DBMS: 360 });
    expect(reloaded.data.timerMode).toBe("stopwatch");
    expect(reloaded.data.countdownMinutes).toBe(25);
    expect(reloaded.data.breakSession).toBeNull();

    // Corrupted / invalid fallback values normalize safely to defaults.
    const badLs = createMemoryLocalStorage({
      dft_sound_enabled: "{bad",
      dft_exam: JSON.stringify({ name: "", date: "2027-02-30" }),
      dft_label_targets: "nope",
      dft_timer_mode: JSON.stringify("invalid"),
      dft_countdown_minutes: JSON.stringify(9999),
      dft_break_session: JSON.stringify({ targetDurationMs: -1, breakEndsAt: 0 }),
    });
    const badClient = storage.createStorageClient({ indexedDB: null, localStorage: badLs });
    const badInit = await badClient.init();
    expect(badInit.data.soundEnabled).toBe(true);
    expect(badInit.data.exam).toBeNull();
    expect(badInit.data.labelTargets).toEqual({});
    expect(badInit.data.timerMode).toBe("stopwatch");
    expect(badInit.data.countdownMinutes).toBe(core.DEFAULT_COUNTDOWN_MINUTES);
    expect(badInit.data.breakSession).toBeNull();
  });

  it("preserves startedAtOriginal across pause/resume, IDB reopen, backups, and legacy records", async () => {
    const t0 = new Date(2026, 11, 20, 9, 0, 0, 0).getTime();
    const run1 = core.createRunningSession("DBMS", t0, "learn");
    expect(run1.startedAtOriginal).toBe(t0);

    const pause1 = core.pauseRunningSession(run1, t0 + 60_000);
    expect(pause1.startedAtOriginal).toBe(t0);

    // Simulate a 10-minute break before resuming.
    const run2 = core.resumePausedSession(pause1, t0 + 600_000);
    expect(run2.startedAt).toBe(t0 + 600_000);
    expect(run2.startedAtOriginal).toBe(t0);

    const pause2 = core.pauseRunningSession(run2, t0 + 660_000);
    expect(pause2.startedAtOriginal).toBe(t0);

    const run3 = core.resumePausedSession(pause2, t0 + 1_200_000);
    expect(run3.startedAtOriginal).toBe(t0);

    const outcome = core.computeFinishOutcome(run3, t0 + 1_260_000);
    expect(outcome.shouldSave).toBe(true);
    expect(outcome.durationSeconds).toBe(180);
    expect(outcome.savedSession.startedAtOriginal).toBe(t0);
    expect(outcome.previousActiveSession.startedAtOriginal).toBe(t0);

    // Persists through IndexedDB reopen for both activeSession and saved sessions.
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await client1.init();
    await client1.saveActiveSession(pause2);
    await client1.putSession(outcome.savedSession);
    client1.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const reloaded = await client2.init();
    expect(reloaded.data.activeSession.startedAtOriginal).toBe(t0);
    expect(reloaded.data.sessions[0].startedAtOriginal).toBe(t0);
    client2.close();

    // Round-trips through JSON backup export/import.
    const backup = core.buildBackupPayload({
      goalMinutes: 60,
      labels: ["DBMS"],
      sessions: [outcome.savedSession],
      exportedAt: "2026-12-20T10:00:00.000Z",
    });
    const validation = core.validateAndMigrateBackup(backup);
    expect(validation.valid).toBe(true);
    expect(validation.data.sessions[0].startedAtOriginal).toBe(t0);

    // Legacy active sessions & records without startedAtOriginal stay valid without fabricating one.
    const legacyActive = core.normalizeActiveSession({
      label: "Legacy",
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: 5000,
    });
    expect(legacyActive.startedAtOriginal).toBeUndefined();
    const legacyRecord = core.normalizeSessionRecord({
      id: "leg-1",
      date: "2026-12-20",
      label: "Legacy",
      durationSeconds: 300,
      createdAt: t0 + 300_000,
    });
    expect(legacyRecord.valid).toBe(true);
    expect(legacyRecord.session.startedAtOriginal).toBeUndefined();
  });

  it("attributes sessions crossing midnight to their local start date and computes next midnight delay", () => {
    const startMs = new Date(2026, 11, 20, 23, 45, 0, 0).getTime();
    const finishMs = new Date(2026, 11, 21, 0, 15, 0, 0).getTime();

    const running = core.createRunningSession("OS", startMs, "practice");
    const outcome = core.computeFinishOutcome(running, finishMs);
    expect(outcome.shouldSave).toBe(true);
    expect(outcome.durationSeconds).toBe(1800);
    expect(outcome.savedSession.date).toBe("2026-12-20");
    expect(outcome.savedSession.startedAtOriginal).toBe(startMs);
    expect(outcome.savedSession.createdAt).toBe(finishMs);

    // Paused before midnight, resumed and finished after midnight -> still attributed to start date.
    const paused = core.pauseRunningSession(running, new Date(2026, 11, 20, 23, 55, 0, 0).getTime());
    const resumed = core.resumePausedSession(paused, new Date(2026, 11, 21, 0, 5, 0, 0).getTime());
    const overnightPaused = core.computeFinishOutcome(
      resumed,
      new Date(2026, 11, 21, 0, 25, 0, 0).getTime()
    );
    expect(overnightPaused.savedSession.date).toBe("2026-12-20");
    expect(overnightPaused.savedSession.startedAtOriginal).toBe(startMs);
    expect(overnightPaused.durationSeconds).toBe(1800);

    // Legacy running session lacking startedAtOriginal also resolves to start date.
    const legacyRunning = {
      label: "OS",
      status: "running",
      startedAt: new Date(2026, 11, 21, 0, 0, 0, 0).getTime(),
      elapsedBeforePauseMs: 15 * 60 * 1000,
      mode: null,
    };
    const legacyOutcome = core.computeFinishOutcome(legacyRunning, finishMs);
    expect(legacyOutcome.savedSession.date).toBe("2026-12-20");

    // Next local midnight helper returns exact ms remaining.
    const lateEvening = new Date(2026, 11, 20, 23, 59, 30, 0);
    expect(core.getMsUntilNextLocalMidnight(lateEvening)).toBe(30_000);
    const exactMidnight = new Date(2026, 11, 21, 0, 0, 0, 0);
    expect(core.getMsUntilNextLocalMidnight(exactMidnight)).toBe(24 * 60 * 60 * 1000);
  });

  it("normalizes and persists breakSession across IndexedDB reopen", async () => {
    expect(core.normalizeBreakSession(null)).toBeNull();
    expect(core.normalizeBreakSession({ targetDurationMs: 0, breakEndsAt: 1000 })).toBeNull();
    expect(
      core.normalizeBreakSession({ durationMinutes: 10, targetDurationMs: 600_000, breakEndsAt: 999_000 })
    ).toEqual({ durationMinutes: 10, targetDurationMs: 600_000, breakEndsAt: 999_000 });

    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const client1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await client1.init();

    const activeBreak = { durationMinutes: 5, targetDurationMs: 300_000, breakEndsAt: 1_800_000_300_000 };
    await client1.saveSetting("breakSession", activeBreak);
    client1.close();

    const client2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const loaded = await client2.init();
    expect(loaded.data.breakSession).toEqual(activeBreak);

    await client2.saveSetting("breakSession", null);
    const settings = await client2.getSettings();
    expect(settings.breakSession).toBeNull();
    client2.close();
  });

  it("maps subject names deterministically to 8 muted archival inks and formats readable dates", () => {
    expect(core.SUBJECT_INKS).toHaveLength(8);
    const ids = new Set(core.SUBJECT_INKS.map((ink) => ink.id));
    expect(ids.size).toBe(8);
    for (const ink of core.SUBJECT_INKS) {
      expect(ink.dark).toMatch(/^#[0-9a-f]{6}$/i);
      expect(ink.light).toMatch(/^#[0-9a-f]{6}$/i);
      expect(ink.name.length).toBeGreaterThan(0);
    }

    const dbmsA = core.getSubjectInk("DBMS");
    const dbmsB = core.getSubjectInk("  dbms ");
    expect(dbmsA).toEqual(dbmsB);
    expect(ids.has(dbmsA.id)).toBe(true);
    expect(ids.has(core.getSubjectInk("").id)).toBe(true);
    expect(ids.has(core.getSubjectInk(null).id)).toBe(true);

    // Distinct names distribute across the archival palette.
    const seen = new Set(
      ["Algorithms & DS", "Operating Systems", "DBMS", "Computer Networks", "Polity", "Economy", "Physics", "Biology", "History", "VARC"].map(
        (name) => core.getSubjectInk(name).id
      )
    );
    expect(seen.size).toBeGreaterThanOrEqual(4);

    // Readable dates format day-first without locale drift.
    expect(core.formatReadableDate("2027-05-14")).toBe("14 May 2027");
    expect(core.formatReadableDate("2026-01-05")).toBe("5 Jan 2026");
    expect(core.formatReadableDate("2026-02-30")).toBe("");
    expect(core.formatReadableDate("")).toBe("");
  });
});

describe("Stage 4B: distinct active inks, Day-1 behind suppression, Exam Pace & manual sessions", () => {
  it("assigns distinct SUBJECT_INKS across every active exam preset without collisions", () => {
    for (const preset of core.EXAM_PRESETS) {
      const inkMap = core.getActiveSubjectInkMap(preset.subjects);
      const assignedIds = preset.subjects.map((subject) => core.getSubjectInk(subject, preset.subjects).id);
      expect(new Set(assignedIds).size).toBe(preset.subjects.length);
      expect(Object.keys(inkMap)).toHaveLength(preset.subjects.length);
    }

    // Case-insensitive lookup returns the active slot, while archived labels fall back to deterministic hash.
    const upsc = core.EXAM_PRESETS.find((p) => p.id === "upsc").subjects;
    expect(core.getSubjectInk("  polity ", upsc)).toEqual(core.getSubjectInk("Polity", upsc));
    expect(core.getSubjectInk("Archived Subject", upsc)).toEqual(core.getSubjectInk("Archived Subject"));

    // Deterministic subject colors stay identical regardless of list order or prepending/removing "General".
    const gate = core.EXAM_PRESETS.find((p) => p.id === "gate").subjects;
    const withGeneral = ["General", ...gate];
    const withoutDbms = gate.filter((s) => s !== "DBMS");
    expect(core.getSubjectInk("DBMS", gate).id).toBe("ochre");
    expect(core.getSubjectInk("DBMS", withGeneral).id).toBe("ochre");
    expect(core.getSubjectInk("DBMS", [])).toEqual(core.getSubjectInk("DBMS", withGeneral));
    for (const subject of gate) {
      expect(core.getSubjectInk(subject, withGeneral)).toEqual(core.getSubjectInk(subject, gate));
    }
    for (const subject of withoutDbms) {
      expect(core.getSubjectInk(subject, withoutDbms)).toEqual(core.getSubjectInk(subject, gate));
    }
    expect(core.getSubjectInk("CustomTopic", ["General", "CustomTopic"])).toEqual(
      core.getSubjectInk("CustomTopic", ["CustomTopic"])
    );
  });

  it("suppresses isBehind badges when total 7-day logged time is 0 or during the first week (<3 days and <7d elapsed)", () => {
    const windowDates = [
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
      "2026-12-20",
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
    ];
    const refDate = new Date(2026, 11, 23, 12, 0, 0, 0);

    const zeroWeek = core.calculateSubjectBreakdown(
      [{ id: "old", date: "2026-12-01", label: "Polity", durationSeconds: 3600, createdAt: 1 }],
      ["Polity", "Economy"],
      { Polity: 600, Economy: 480 },
      windowDates,
      refDate
    );
    expect(zeroWeek.every((row) => row.isBehind === false)).toBe(true);

    // Day 1: 1 active day, 0 days elapsed -> neutral progress bars only.
    const dayOne = core.calculateSubjectBreakdown(
      [{ id: "d1", date: "2026-12-23", label: "Polity", durationSeconds: 3600, createdAt: 2 }],
      ["Polity", "Economy"],
      { Polity: 600, Economy: 480 },
      windowDates,
      refDate
    );
    expect(dayOne.every((row) => row.isBehind === false)).toBe(true);

    // Day 2: 2 active days, 1 day elapsed -> still suppressed.
    const dayTwo = core.calculateSubjectBreakdown(
      [
        { id: "d1", date: "2026-12-22", label: "Polity", durationSeconds: 3600, createdAt: 1 },
        { id: "d2", date: "2026-12-23", label: "Polity", durationSeconds: 3600, createdAt: 2 },
      ],
      ["Polity", "Economy"],
      { Polity: 600, Economy: 480 },
      windowDates,
      refDate
    );
    expect(dayTwo.every((row) => row.isBehind === false)).toBe(true);

    // 3 distinct active days -> unlocked.
    const threeDays = core.calculateSubjectBreakdown(
      [
        { id: "d1", date: "2026-12-21", label: "Polity", durationSeconds: 3600, createdAt: 1 },
        { id: "d2", date: "2026-12-22", label: "Polity", durationSeconds: 3600, createdAt: 2 },
        { id: "d3", date: "2026-12-23", label: "Polity", durationSeconds: 3600, createdAt: 3 },
      ],
      ["Polity", "Economy"],
      { Polity: 600, Economy: 480 },
      windowDates,
      refDate
    );
    expect(threeDays.find((row) => row.label === "Economy").isBehind).toBe(true);

    // 7+ days since first logged session (with only 2 total sessions) -> unlocked.
    const weekElapsed = core.calculateSubjectBreakdown(
      [
        { id: "old", date: "2026-12-16", label: "Polity", durationSeconds: 3600, createdAt: 1 },
        { id: "now", date: "2026-12-23", label: "Polity", durationSeconds: 3600, createdAt: 2 },
      ],
      ["Polity", "Economy"],
      { Polity: 600, Economy: 480 },
      windowDates,
      refDate
    );
    expect(weekElapsed.find((row) => row.label === "Economy").isBehind).toBe(true);
  });

  it("gates Exam Pace until >= 3 active days and >= 1.0h, then projects unambiguous study hours", () => {
    const refDate = new Date(2026, 11, 23, 12, 0, 0, 0);
    const exam = { name: "UPSC Prelims", date: core.getPresetExamDate(142, refDate) };
    const gateExam = { name: "GATE CS", date: core.getPresetExamDate(150, refDate) };

    // Day 1 with 0.3h -> gated (never "At 0h/day pace: ~5h").
    const dayOneGated = core.calculateExamPaceProjection(
      [{ id: "g1", date: "2026-12-23", label: "Math", durationSeconds: 1080, createdAt: 1 }],
      gateExam,
      refDate
    );
    expect(dayOneGated).not.toBeNull();
    expect(dayOneGated.gated).toBe(true);
    expect(dayOneGated.text).toBe("Log 3 active days to project total study hours before GATE CS");

    // 2 active days with 4h total -> still gated.
    const twoDaysGated = core.calculateExamPaceProjection(
      [
        { id: "g1", date: "2026-12-22", label: "Math", durationSeconds: 7200, createdAt: 1 },
        { id: "g2", date: "2026-12-23", label: "DBMS", durationSeconds: 7200, createdAt: 2 },
      ],
      gateExam,
      refDate
    );
    expect(twoDaysGated.gated).toBe(true);

    // 3 active days with 0.75h (< 1.0h) -> still gated.
    const underOneHourGated = core.calculateExamPaceProjection(
      [
        { id: "g1", date: "2026-12-21", label: "Math", durationSeconds: 900, createdAt: 1 },
        { id: "g2", date: "2026-12-22", label: "DBMS", durationSeconds: 900, createdAt: 2 },
        { id: "g3", date: "2026-12-23", label: "OS", durationSeconds: 900, createdAt: 3 },
      ],
      gateExam,
      refDate
    );
    expect(underOneHourGated.gated).toBe(true);
    expect(underOneHourGated.text).toContain("at least 1h");

    // Established user: 4.2h/day over full 7-day rolling window = 29.4h total = 105,840s -> 4.2 * 142 = 596.4 -> ~596 study hours
    const sessions = [
      { id: "p0", date: "2026-12-17", label: "History", durationSeconds: 10_000, createdAt: 1 },
      { id: "p1", date: "2026-12-20", label: "Polity", durationSeconds: 40_000, createdAt: 2 },
      { id: "p2", date: "2026-12-23", label: "Economy", durationSeconds: 55_840, createdAt: 3 },
      // Ignored: outside 7-day window
      { id: "old", date: "2026-12-10", label: "History", durationSeconds: 36_000, createdAt: 0 },
    ];

    const projection = core.calculateExamPaceProjection(sessions, exam, refDate);
    expect(projection).not.toBeNull();
    expect(projection.gated).toBe(false);
    expect(projection.daysRemaining).toBe(142);
    expect(projection.paceLabel).toBe("4h 12m/day");
    expect(projection.projectedHours).toBe(596);
    expect(projection.text).toBe("At 4h 12m/day avg: ~596 study hours before UPSC Prelims");

    // New user on Day 3 logging 2h/day across 3 consecutive days -> elapsed window is 3 days (not diluted by 7).
    const dayThreePace = core.calculateExamPaceProjection(
      [
        { id: "n1", date: "2026-12-21", label: "Math", durationSeconds: 7200, createdAt: 1 },
        { id: "n2", date: "2026-12-22", label: "DBMS", durationSeconds: 7200, createdAt: 2 },
        { id: "n3", date: "2026-12-23", label: "OS", durationSeconds: 7200, createdAt: 3 },
      ],
      gateExam,
      refDate
    );
    expect(dayThreePace.gated).toBe(false);
    expect(dayThreePace.elapsedWindowDays).toBe(3);
    expect(dayThreePace.paceLabel).toBe("2h/day");
    expect(dayThreePace.projectedHours).toBe(300);
    expect(dayThreePace.text).toBe("At 2h/day avg: ~300 study hours before GATE CS");

    // Minimal unlocked pace (1.0h across 7 days) never rounds down to 0h/day.
    const minPace = core.calculateExamPaceProjection(
      [
        { id: "m0", date: "2026-12-17", label: "Math", durationSeconds: 1200, createdAt: 1 },
        { id: "m1", date: "2026-12-20", label: "DBMS", durationSeconds: 1200, createdAt: 2 },
        { id: "m2", date: "2026-12-23", label: "OS", durationSeconds: 1200, createdAt: 3 },
      ],
      gateExam,
      refDate
    );
    expect(minPace.gated).toBe(false);
    expect(minPace.paceLabel).toBe("8m/day");

    expect(core.calculateExamPaceProjection([], exam, refDate)).toBeNull();
    expect(core.calculateExamPaceProjection(sessions, null, refDate)).toBeNull();
    expect(core.calculateExamPaceProjection(sessions, { name: "GATE CS", date: "" }, refDate)).toBeNull();
    expect(core.calculateExamPaceProjection(sessions, { name: "Today Exam", date: "2026-12-23" }, refDate)).toBeNull();
    expect(core.calculateExamPaceProjection(sessions, { name: "Past Exam", date: "2026-12-20" }, refDate)).toBeNull();
  });

  it("computes Daily Average using elapsed days since first session with exact Xh Ym / Xm format and <1m fallback", () => {
    const refDate = new Date(2026, 11, 23, 12, 0, 0, 0);

    // No sessions -> 0h
    expect(core.calculateDailyAverage([], refDate, 7).label).toBe("0h");

    // Day 1: 15 minutes (900s) -> elapsedWindowDays = 1 -> "15m" (matches Last 7 Days)
    const dayOneFifteen = core.calculateDailyAverage(
      [{ id: "d15", date: "2026-12-23", label: "Math", durationSeconds: 900, createdAt: 1 }],
      refDate,
      7
    );
    expect(dayOneFifteen.elapsedWindowDays).toBe(1);
    expect(dayOneFifteen.label).toBe("15m");
    expect(dayOneFifteen.label).toBe(core.fmtHours(900));

    // Day 1: 20 minutes (1200s) -> elapsedWindowDays = 1 -> "20m"
    const dayOneAvg = core.calculateDailyAverage(
      [{ id: "d1", date: "2026-12-23", label: "Math", durationSeconds: 1200, createdAt: 1 }],
      refDate,
      7
    );
    expect(dayOneAvg.elapsedWindowDays).toBe(1);
    expect(dayOneAvg.label).toBe("20m");

    // Tiny non-zero session (2 minutes = 120s) on Day 1 -> "2m"
    const tinyDayOne = core.calculateDailyAverage(
      [{ id: "t1", date: "2026-12-23", label: "Math", durationSeconds: 120, createdAt: 1 }],
      refDate,
      7
    );
    expect(tinyDayOne.elapsedWindowDays).toBe(1);
    expect(tinyDayOne.label).toBe("2m");

    // Tiny non-zero average (< 60s/day) in a 7+ day window -> "<1m"
    const tinyWeek = core.calculateDailyAverage(
      [
        { id: "old", date: "2026-12-10", label: "Math", durationSeconds: 600, createdAt: 1 },
        { id: "now", date: "2026-12-23", label: "Math", durationSeconds: 300, createdAt: 2 },
      ],
      refDate,
      7
    );
    expect(tinyWeek.elapsedWindowDays).toBe(7);
    expect(tinyWeek.label).toBe("<1m");

    // 7+ days elapsed -> full 7-day average (105,840s / 7 = 4h 12m)
    const fullWeek = core.calculateDailyAverage(
      [
        { id: "w0", date: "2026-12-10", label: "History", durationSeconds: 36_000, createdAt: 0 },
        { id: "w1", date: "2026-12-17", label: "History", durationSeconds: 10_000, createdAt: 1 },
        { id: "w2", date: "2026-12-20", label: "Polity", durationSeconds: 40_000, createdAt: 2 },
        { id: "w3", date: "2026-12-23", label: "Economy", durationSeconds: 55_840, createdAt: 3 },
      ],
      refDate,
      7
    );
    expect(fullWeek.elapsedWindowDays).toBe(7);
    expect(fullWeek.label).toBe("4h 12m");

    // Exact 6h 12m/day average -> "6h 12m"
    const sixTwelveAvg = core.calculateDailyAverage(
      [{ id: "s6", date: "2026-12-23", label: "Polity", durationSeconds: 6 * 3600 + 12 * 60, createdAt: 1 }],
      refDate,
      7
    );
    expect(sixTwelveAvg.label).toBe("6h 12m");
  });

  it("validates, creates, and edits manual sessions while preserving immutable fields", () => {
    expect(core.validateManualSessionInput({ label: "", date: "2026-12-23", durationMinutes: 45 }).valid).toBe(false);
    expect(core.validateManualSessionInput({ label: "Polity", date: "2026-02-30", durationMinutes: 45 }).valid).toBe(false);
    expect(core.validateManualSessionInput({ label: "Polity", date: "2026-12-23", durationMinutes: 0 }).valid).toBe(false);
    expect(core.validateManualSessionInput({ label: "Polity", date: "2026-12-23", durationMinutes: 961 }).valid).toBe(false);
    expect(core.validateManualSessionInput({ label: "Polity", date: "2026-12-23", durationMinutes: "45.5" }).valid).toBe(false);

    const created = core.createManualSessionRecord(
      {
        label: "  Polity ",
        date: "2026-12-22",
        durationMinutes: "90",
        mode: "revise",
        note: "  Articles 12-35  ",
      },
      { nowMs: 1_700_000_500_000 }
    );
    expect(created.valid).toBe(true);
    expect(created.session.id).toMatch(UUID_V4_PATTERN);
    expect(created.session.label).toBe("Polity");
    expect(created.session.date).toBe("2026-12-22");
    expect(created.session.durationSeconds).toBe(5400);
    expect(created.session.mode).toBe("revise");
    expect(created.session.note).toBe("Articles 12-35");
    expect(created.session.createdAt).toBe(1_700_000_500_000);

    const existing = Object.assign({}, created.session, { startedAtOriginal: 1_700_000_000_000 });
    const edited = core.updateSessionRecord(existing, {
      label: "Economy",
      durationMinutes: 60,
      mode: "practice",
      note: "PYQ drills",
    });
    expect(edited.valid).toBe(true);
    expect(edited.session.id).toBe(existing.id);
    expect(edited.session.createdAt).toBe(existing.createdAt);
    expect(edited.session.startedAtOriginal).toBe(1_700_000_000_000);
    expect(edited.session.date).toBe("2026-12-22");
    expect(edited.session.label).toBe("Economy");
    expect(edited.session.durationSeconds).toBe(3600);
    expect(edited.session.mode).toBe("practice");
    expect(edited.session.note).toBe("PYQ drills");

    expect(core.updateSessionRecord(existing, { durationMinutes: 0 }).valid).toBe(false);
    expect(core.updateSessionRecord(null, { durationMinutes: 30 }).valid).toBe(false);
  });
});

describe("Pass 1: Timed vs Offline separation, unified heatmap constant, rename validation & storage helpers", () => {
  it("tags manual sessions as offline and preserves source through edit and v3 backup round-trip", () => {
    const created = core.createManualSessionRecord(
      { label: "Polity", date: "2026-12-23", durationMinutes: 60, note: "Notebook notes" },
      { nowMs: 1_700_000_000_000 }
    );
    expect(created.valid).toBe(true);
    expect(created.session.source).toBe("offline");
    expect(core.isOfflineSession(created.session)).toBe(true);

    const edited = core.updateSessionRecord(created.session, { durationMinutes: 90 });
    expect(edited.valid).toBe(true);
    expect(edited.session.source).toBe("offline");
    expect(core.isOfflineSession(edited.session)).toBe(true);

    const timed = {
      id: "timed-1",
      date: "2026-12-23",
      label: "Economy",
      durationSeconds: 3600,
      createdAt: 1_700_000_100_000,
    };
    expect(core.isOfflineSession(timed)).toBe(false);
    expect(core.isOfflineSession({ source: "manual" })).toBe(true);
    expect(core.isOfflineSession({ manual: true })).toBe(true);

    const backup = core.buildBackupPayload({
      goalMinutes: 120,
      labels: ["Polity", "Economy"],
      sessions: [edited.session, timed],
    });
    expect(backup.version).toBe(5);
    const validated = core.validateAndMigrateBackup(backup);
    expect(validated.valid).toBe(true);
    expect(validated.data.sessions.find((s) => s.id === edited.session.id).source).toBe("offline");
    expect(validated.data.sessions.find((s) => s.id === "timed-1").source).toBeUndefined();
  });

  it("computes and formats Timed vs Offline split", () => {
    const sessions = [
      { id: "s1", date: "2026-12-23", label: "Polity", durationSeconds: 4 * 3600, createdAt: 1 },
      { id: "s2", date: "2026-12-23", label: "Polity", durationSeconds: 2 * 3600, createdAt: 2, source: "offline" },
      { id: "s3", date: "2026-12-10", label: "History", durationSeconds: 3 * 3600, createdAt: 3, source: "offline" },
    ];

    const todaySplit = core.calculateTimedOfflineSplit(sessions, ["2026-12-23"]);
    expect(todaySplit).toEqual({
      totalSeconds: 6 * 3600,
      timedSeconds: 4 * 3600,
      offlineSeconds: 2 * 3600,
      hasOffline: true,
    });
    expect(core.formatTimedOfflineSplit(todaySplit.timedSeconds, todaySplit.offlineSeconds)).toBe(
      "4h timed · 2h offline"
    );
    expect(core.formatTimedOfflineSplit(4 * 3600, 0)).toBe("");
  });

  it("defaults heatmap to 30 weeks for recent logs and expands up to 38 weeks for older history", () => {
    const refDate = new Date(2026, 11, 23, 12, 0, 0, 0);
    expect(core.HEATMAP_DEFAULT_WEEKS).toBe(30);
    expect(core.HEATMAP_WEEKS).toBe(38);

    // Empty history -> 30 weeks
    const emptyGrid = core.buildHeatmapGrid([], refDate);
    expect(emptyGrid.weeks).toHaveLength(30);
    expect(emptyGrid.totalDays).toBe(210);

    // Recent session (within 30 weeks) -> stays at 30 weeks
    const recentGrid = core.buildHeatmapGrid(
      [{ id: "r1", date: "2026-07-01", label: "DBMS", durationSeconds: 3600, createdAt: 1 }],
      refDate
    );
    expect(recentGrid.weeks).toHaveLength(30);

    // Older session (~33 weeks back) -> expands automatically past 30 weeks
    const olderGrid = core.buildHeatmapGrid(
      [{ id: "o1", date: "2026-05-05", label: "DBMS", durationSeconds: 3600, createdAt: 1 }],
      refDate
    );
    expect(olderGrid.weeks.length).toBeGreaterThan(30);
    expect(olderGrid.weeks.length).toBeLessThanOrEqual(38);
    expect(olderGrid.weeks.flat().some((c) => c.date === "2026-05-05" && c.seconds === 3600)).toBe(true);

    // Very old session (> 1 year back) -> capped at 38 weeks
    const veryOldGrid = core.buildHeatmapGrid(
      [{ id: "v1", date: "2025-01-01", label: "DBMS", durationSeconds: 3600, createdAt: 1 }],
      refDate
    );
    expect(veryOldGrid.weeks).toHaveLength(38);
    expect(veryOldGrid.totalDays).toBe(266);
  });

  it("validates inline subject rename cleanly including case-only rename and duplicate rejection", () => {
    const labels = ["Polity", "Economy", "History"];
    expect(core.validateLabelRename(labels, "Polity", "   ").valid).toBe(false);
    expect(core.validateLabelRename(labels, "Polity", "a".repeat(41)).valid).toBe(false);
    expect(core.validateLabelRename(labels, "Polity", "economy").valid).toBe(false);
    expect(core.validateLabelRename(labels, "Polity", "Polity")).toEqual({
      valid: true,
      unchanged: true,
      name: "Polity",
    });
    expect(core.validateLabelRename(labels, "Polity", "polity")).toEqual({
      valid: true,
      unchanged: false,
      name: "polity",
    });
    expect(core.validateLabelRename(labels, "Polity", "  Constitution  ")).toEqual({
      valid: true,
      unchanged: false,
      name: "Constitution",
    });
  });

  it("routes saved theme and app-installed flags through storage client", async () => {
    const ls = createMemoryLocalStorage();
    const client = storage.createStorageClient({ indexedDB: null, localStorage: ls });
    expect(client.getSavedTheme()).toBeNull();
    expect(client.getAppInstalled()).toBe(false);

    await client.saveSetting("theme", "dark");
    expect(client.getSavedTheme()).toBe("dark");
    await client.saveSetting("theme", "system");
    expect(client.getSavedTheme()).toBeNull();

    expect(client.setAppInstalled(true)).toBe(true);
    expect(client.getAppInstalled()).toBe(true);
    expect(client.setAppInstalled(false)).toBe(true);
    expect(client.getAppInstalled()).toBe(false);
  });
});

describe("Pass 2: Mock tests, Revision queue, CSV export, audio prefs & v3->v4 backup compatibility", () => {
  it("validates, sorts, and calculates stats for mock tests including cutoff and trend delta", () => {
    expect(core.validateMockTestInput({ title: "", date: "2026-12-23", score: 50, maxScore: 100 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-02-30", score: 50, maxScore: 100 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-23", score: 110, maxScore: 100 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-23", score: 50, maxScore: 0 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-23", score: 50, maxScore: 100, accuracy: 120 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-23", score: 50, maxScore: 100, cutoff: 120 }).valid).toBe(false);

    expect(core.getMockTestStats([]).count).toBe(0);

    const m1 = core.createMockTestRecord(
      { title: "Full Mock 1", date: "2026-12-10", score: 100, maxScore: 200, accuracy: 72, cutoff: 90 },
      { nowMs: 1000 }
    );
    const m2 = core.createMockTestRecord(
      { title: "Full Mock 2", date: "2026-12-17", score: 130, maxScore: 200, accuracy: 81.5, cutoff: 95 },
      { nowMs: 2000 }
    );
    const m3 = core.createMockTestRecord(
      { title: "Full Mock 3", date: "2026-12-23", score: 124, maxScore: 200, cutoff: 100, note: "Time pressure in CSAT" },
      { nowMs: 3000 }
    );
    expect(m1.valid && m2.valid && m3.valid).toBe(true);

    const sortedDesc = core.sortMockTests([m1.mockTest, m3.mockTest, m2.mockTest], "desc");
    expect(sortedDesc.map((m) => m.title)).toEqual(["Full Mock 3", "Full Mock 2", "Full Mock 1"]);

    const stats = core.getMockTestStats([m3.mockTest, m1.mockTest, m2.mockTest]);
    expect(stats.count).toBe(3);
    expect(stats.latest.title).toBe("Full Mock 3");
    expect(stats.latest.percent).toBe(62);
    expect(stats.bestPercent).toBe(65);
    expect(stats.avgPercent).toBe(59);
    expect(stats.trendDelta).toBe(-3);
    expect(stats.latestCutoffPercent).toBe(50);
  });

  it("handles revision queue due, overdue, upcoming, completion, snooze, and active session linking", () => {
    const refDate = new Date(2026, 11, 23, 12, 0, 0, 0);

    const overdue = core.createRevisionItem(
      { subject: "Polity", topic: "Writs", dueDate: "2026-12-21", intervalDays: 3 },
      { referenceDate: refDate, nowMs: 1 }
    );
    const dueToday = core.createRevisionItem(
      { subject: "Economy", topic: "", dueDate: "2026-12-23" },
      { referenceDate: refDate, nowMs: 2 }
    );
    const scheduled = core.createRevisionItem(
      { subject: "History", topic: "1857 Revolt", intervalDays: 7, createdFromSessionId: "sess-1" },
      { referenceDate: refDate, nowMs: 3 }
    );
    expect(dueToday.item.topic).toBe("Economy");
    expect(scheduled.item.dueDate).toBe("2026-12-30");
    expect(scheduled.item.createdFromSessionId).toBe("sess-1");

    const doneItem = core.completeRevisionItem(
      Object.assign({}, overdue.item, { id: "rev-done" }),
      5000
    );
    const queue = [scheduled.item, dueToday.item, overdue.item, doneItem];

    const due = core.getDueRevisions(queue, refDate);
    expect(due).toHaveLength(2);
    expect(due[0].topic).toBe("Writs");
    expect(due[0].isOverdue).toBe(true);
    expect(due[0].daysOverdue).toBe(2);
    expect(due[1].topic).toBe("Economy");
    expect(due[1].isOverdue).toBe(false);

    const upcoming = core.getUpcomingRevisions(queue, refDate);
    expect(upcoming).toHaveLength(1);
    expect(upcoming[0].topic).toBe("1857 Revolt");

    const snoozed = core.snoozeRevisionItem(overdue.item, 3, refDate);
    expect(snoozed.dueDate).toBe("2026-12-26");
    expect(snoozed.completedAt).toBeNull();

    const running = core.createRunningSession("Polity", 1000, "revise", {
      note: "Writs",
      revisionId: overdue.item.id,
    });
    const paused = core.pauseRunningSession(running, 5000);
    const normalized = core.normalizeActiveSession(paused);
    expect(normalized.revisionId).toBe(overdue.item.id);
    const resumed = core.resumePausedSession(normalized, 6000);
    expect(resumed.revisionId).toBe(overdue.item.id);
    const outcome = core.computeFinishOutcome(resumed, 30000);
    expect(outcome.previousActiveSession.revisionId).toBe(overdue.item.id);
  });

  it("exports RFC-4180 CSV with proper escaping and formula-injection neutralization", () => {
    const startDate = new Date(2026, 11, 23, 9, 5, 0, 0);
    const sessions = [
      {
        id: "c1",
        date: "2026-12-23",
        label: "Polity",
        mode: "revise",
        durationSeconds: 2700,
        startedAtOriginal: startDate.getTime(),
        createdAt: startDate.getTime() + 2700_000,
        note: 'Chapters "1, 2"\nReview',
      },
      {
        id: "c2",
        date: "2026-12-23",
        label: "=SUM(A1)",
        mode: "practice",
        source: "offline",
        durationSeconds: 1800,
        createdAt: startDate.getTime() + 5000_000,
        note: "+cmd|'/C calc'!A0",
        confidence: "moderate",
      },
      {
        id: "c3",
        date: "2026-12-23",
        label: "@math",
        durationSeconds: 900,
        source: "offline",
        createdAt: startDate.getTime() + 6000_000,
        note: "-negative note",
      },
    ];

    const csv = core.sessionsToCsv(sessions);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("date,start_time,end_time,subject,mode,source,duration_minutes,note,Clarity");
    expect(csv).toContain('2026-12-23,09:05,09:50,Polity,revise,timed,45,"Chapters ""1, 2""\nReview",');
    expect(csv).toContain("2026-12-23,,,\'=SUM(A1),practice,offline,30,'+cmd|'/C calc'!A0,Partial");
    expect(csv).toContain("2026-12-23,,,'@math,,offline,15,'-negative note,");
  });

  it("imports v3 backups without mockTests/revisionQueue while preserving local Pass 2 data and merges v4 backups duplicate-free", () => {
    const existingMock = core.createMockTestRecord(
      { title: "Local Mock", date: "2026-12-20", score: 80, maxScore: 100 },
      { nowMs: 100 }
    ).mockTest;
    const existingRev = core.createRevisionItem(
      { subject: "Polity", topic: "Local Topic", dueDate: "2026-12-25" },
      { nowMs: 200 }
    ).item;

    // v3 backup lacking mockTests & revisionQueue
    const v3Backup = {
      version: 3,
      exportedAt: "2026-12-22T10:00:00.000Z",
      goalMinutes: 180,
      labels: ["Polity"],
      sessions: [
        { id: "old-1", date: "2026-12-21", label: "Polity", durationSeconds: 3600, createdAt: 1 },
      ],
      exam: null,
      labelTargets: {},
    };
    const v3Validation = core.validateAndMigrateBackup(v3Backup);
    expect(v3Validation.valid).toBe(true);
    expect(v3Validation.hasMockTests).toBe(false);
    expect(v3Validation.hasRevisionQueue).toBe(false);

    const mergedFromV3 = core.mergeImportedBackup(
      {
        goalMinutes: 120,
        labels: ["Polity"],
        sessions: [],
        exam: null,
        labelTargets: {},
        mockTests: [existingMock],
        revisionQueue: [existingRev],
      },
      v3Validation
    );
    expect(mergedFromV3.sessions).toHaveLength(1);
    expect(mergedFromV3.mockTests).toEqual([existingMock]);
    expect(mergedFromV3.revisionQueue).toEqual([existingRev]);

    // v4 backup round-trip and duplicate-free merge
    const incomingMock = core.createMockTestRecord(
      { title: "Remote Mock", date: "2026-12-22", score: 150, maxScore: 200 },
      { nowMs: 300 }
    ).mockTest;
    const v4Payload = core.buildBackupPayload({
      goalMinutes: 180,
      labels: ["Polity"],
      sessions: mergedFromV3.sessions,
      mockTests: [existingMock, incomingMock],
      revisionQueue: [existingRev],
    });
    expect(v4Payload.version).toBe(5);

    const v4Validation = core.validateAndMigrateBackup(v4Payload);
    expect(v4Validation.valid).toBe(true);
    const mergedFromV4 = core.mergeImportedBackup(mergedFromV3, v4Validation);
    expect(mergedFromV4.mockTests).toHaveLength(2);
    expect(mergedFromV4.addedMocksCount).toBe(1);
    expect(mergedFromV4.revisionQueue).toHaveLength(1);
    expect(mergedFromV4.addedRevisionsCount).toBe(0);
  });

  it("normalizes audio prefs and persists mockTests, revisionQueue, and audioPrefs across IndexedDB reopen and fallback", async () => {
    expect(core.normalizeAudioPrefs(null)).toEqual({ mode: "off", volume: 0.45, autoPause: true });
    expect(core.normalizeAudioPrefs({ mode: "rain", volume: 0.72, autoPause: false })).toEqual({
      mode: "rain",
      volume: 0.72,
      autoPause: false,
    });
    expect(core.normalizeAudioPrefs({ mode: "invalid", volume: 9, autoPause: "yes" })).toEqual({
      mode: "off",
      volume: 0.45,
      autoPause: true,
    });

    const mock = core.createMockTestRecord(
      { title: "Persisted Mock", date: "2026-12-23", score: 90, maxScore: 100 },
      { nowMs: 100 }
    ).mockTest;
    const rev = core.createRevisionItem(
      { subject: "Economy", topic: "Inflation", dueDate: "2026-12-24" },
      { nowMs: 200 }
    ).item;

    // IndexedDB persistence
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const c1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await c1.init();
    await c1.saveSetting("audioPrefs", { mode: "brown", volume: 0.6, autoPause: false });
    const planner = core.normalizePlanner({ items: [{ date: "2026-12-24", subject: "Economy" }] });
    await c1.saveSetting("planner", planner);
    await c1.saveSetting("mockTests", [mock]);
    await c1.saveSetting("revisionQueue", [rev]);
    c1.close();

    const c2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const hydrated = await c2.init();
    expect(hydrated.data.audioPrefs).toEqual({ mode: "brown", volume: 0.6, autoPause: false });
    expect(hydrated.data.mockTests).toEqual([mock]);
    expect(hydrated.data.planner).toEqual(planner);
    expect(hydrated.data.revisionQueue).toEqual([rev]);
    const idbSettings = await c2.getSettings();
    expect(idbSettings.audioPrefs).toEqual({ mode: "brown", volume: 0.6, autoPause: false });
    expect(idbSettings.mockTests).toEqual([mock]);
    expect(idbSettings.planner).toEqual(planner);
    expect(idbSettings.revisionQueue).toEqual([rev]);
    c2.close();

    // localStorage fallback persistence
    const fbLs = createMemoryLocalStorage();
    const fb1 = storage.createStorageClient({ indexedDB: null, localStorage: fbLs });
    await fb1.init();
    await fb1.saveSetting("audioPrefs", { mode: "library", volume: 0.3, autoPause: true });
    await fb1.saveSetting("planner", planner);
    await fb1.saveSetting("mockTests", [mock]);
    await fb1.saveSetting("revisionQueue", [rev]);

    const fb2 = storage.createStorageClient({ indexedDB: null, localStorage: fbLs });
    const fbHydrated = await fb2.init();
    expect(fbHydrated.data.audioPrefs).toEqual({ mode: "library", volume: 0.3, autoPause: true });
    expect(fbHydrated.data.mockTests).toEqual([mock]);
    expect(fbHydrated.data.planner).toEqual(planner);
    expect(fbHydrated.data.revisionQueue).toEqual([rev]);
    const fbSettings = await fb2.getSettings();
    expect(fbSettings.audioPrefs).toEqual({ mode: "library", volume: 0.3, autoPause: true });
    expect(fbSettings.mockTests).toEqual([mock]);
    expect(fbSettings.planner).toEqual(planner);
    expect(fbSettings.revisionQueue).toEqual([rev]);
  });
});

describe("Pass 3: Cross-tab sync guards", () => {
  it("never clobbers a running or paused active timer when syncing from another tab", () => {
    const localRunning = core.createRunningSession("Polity", 1000, "learn");
    const localPaused = core.pauseRunningSession(localRunning, 5000);
    const remoteRunning = core.createRunningSession("Economy", 9000, "revise");

    // Local running/paused must win over remote running or null.
    expect(core.resolveCrossTabActiveSession(localRunning, remoteRunning)).toBe(localRunning);
    expect(core.resolveCrossTabActiveSession(localRunning, null)).toBe(localRunning);
    expect(core.resolveCrossTabActiveSession(localPaused, remoteRunning)).toBe(localPaused);
    expect(core.resolveCrossTabActiveSession(localPaused, null)).toBe(localPaused);

    // Local idle accepts normalized remote session (or null).
    expect(core.resolveCrossTabActiveSession(null, remoteRunning)).toEqual({
      label: "Economy",
      status: "running",
      startedAt: 9000,
      startedAtOriginal: 9000,
      elapsedBeforePauseMs: 0,
      mode: "revise",
    });
    expect(core.resolveCrossTabActiveSession(null, { invalid: true })).toBeNull();
  });

  it("ignores malformed or self-originated BroadcastChannel sync messages", () => {
    expect(core.isCrossTabSyncMessage(null, "tab-a")).toBe(false);
    expect(core.isCrossTabSyncMessage({ type: "other", sourceId: "tab-b" }, "tab-a")).toBe(false);
    expect(core.isCrossTabSyncMessage({ type: "sync", sourceId: "" }, "tab-a")).toBe(false);
    expect(core.isCrossTabSyncMessage({ type: "sync", sourceId: "tab-a" }, "tab-a")).toBe(false);
    expect(core.isCrossTabSyncMessage({ type: "sync", sourceId: "tab-b" }, "tab-a")).toBe(true);
  });
});

describe("Final polish: immutable timed sessions and Study Log date filter/pagination", () => {
  it("rejects edits on timed sessions completely to preserve verified focus proof", () => {
    const timed = {
      id: "timed-lock-1",
      date: "2026-12-20",
      label: "DBMS",
      durationSeconds: 45,
      createdAt: 1_700_000_045_000,
      startedAtOriginal: 1_700_000_000_000,
      mode: "learn",
      note: "ER diagrams",
    };

    const edited = core.updateSessionRecord(timed, {
      label: "Operating Systems",
      mode: "revise",
      note: "Paging notes",
      durationMinutes: 120,
      date: "2026-12-25",
    });
    expect(edited.valid).toBe(false);
    expect(edited.error).toBe("Timed sessions cannot be edited.");
    expect(core.isOfflineSession(timed)).toBe(false);
  });

  it("still updates durationSeconds and date normally when editing offline sessions", () => {
    const offline = core.createManualSessionRecord(
      {
        label: "Math",
        date: "2026-12-19",
        durationMinutes: 45,
        mode: "practice",
        note: "Calculus",
      },
      { nowMs: 1_700_000_100_000 }
    ).session;

    const edited = core.updateSessionRecord(offline, {
      label: "Aptitude",
      date: "2026-12-21",
      durationMinutes: 90,
      mode: "revise",
      note: "Probability",
    });
    expect(edited.valid).toBe(true);
    expect(edited.session.label).toBe("Aptitude");
    expect(edited.session.date).toBe("2026-12-21");
    expect(edited.session.durationSeconds).toBe(5400);
    expect(edited.session.mode).toBe("revise");
    expect(edited.session.note).toBe("Probability");
    expect(edited.session.source).toBe("offline");
  });

  it("filters Study Log by exact date (combined with subject) and paginates newest-first with remainingCount", () => {
    const refDate = new Date(2026, 11, 24, 12, 0, 0, 0);
    const sessions = [];
    // Create 22 sessions across several dates (newest = s22 on 2026-12-24)
    for (let i = 1; i <= 22; i += 1) {
      const day = i <= 8 ? "2026-12-22" : i <= 15 ? "2026-12-23" : "2026-12-24";
      sessions.push({
        id: "s" + i,
        date: day,
        label: i % 2 === 0 ? "DBMS" : "Math",
        durationSeconds: 1800,
        createdAt: i * 1000,
      });
    }

    // Default page cap of 15 sessions
    const page1 = core.groupSessionsForLog(sessions, {
      subject: "all",
      limit: 15,
      referenceDate: refDate,
    });
    expect(page1.totalMatchingCount).toBe(22);
    expect(page1.visibleCount).toBe(15);
    expect(page1.remainingCount).toBe(7);
    expect(page1.groups[0].date).toBe("2026-12-24");
    expect(page1.groups[0].sessions[0].id).toBe("s22");

    // Expand by +20 (limit = 35)
    const page2 = core.groupSessionsForLog(sessions, {
      subject: "all",
      limit: 35,
      referenceDate: refDate,
    });
    expect(page2.visibleCount).toBe(22);
    expect(page2.remainingCount).toBe(0);

    // Date filter alone
    const dec23 = core.groupSessionsForLog(sessions, {
      subject: "all",
      date: "2026-12-23",
      limit: 15,
      referenceDate: refDate,
    });
    expect(dec23.totalMatchingCount).toBe(7);
    expect(dec23.visibleCount).toBe(7);
    expect(dec23.remainingCount).toBe(0);
    expect(dec23.groups).toHaveLength(1);
    expect(dec23.groups[0].date).toBe("2026-12-23");

    // Date + subject filter combined
    const dec23Dbms = core.groupSessionsForLog(sessions, {
      subject: "DBMS",
      date: "2026-12-23",
      limit: 15,
      referenceDate: refDate,
    });
    expect(dec23Dbms.totalMatchingCount).toBe(3); // s10, s12, s14
    expect(dec23Dbms.groups[0].sessions.map((s) => s.id)).toEqual(["s14", "s12", "s10"]);

    // Date with no sessions
    const emptyDate = core.groupSessionsForLog(sessions, {
      subject: "all",
      date: "2026-12-10",
      limit: 15,
      referenceDate: refDate,
    });
    expect(emptyDate.totalMatchingCount).toBe(0);
    expect(emptyDate.visibleCount).toBe(0);
    expect(emptyDate.remainingCount).toBe(0);
    expect(emptyDate.groups).toEqual([]);
  });
});

describe("Sequence mode: presets, normalization, reordering & transitions", () => {
  it("normalizes sequence timer mode and builds expected preset step patterns", () => {
    expect(core.normalizeTimerMode("sequence")).toBe("sequence");

    const p25 = core.buildSequencePreset("25-5-4", "DBMS");
    expect(p25).toHaveLength(7);
    expect(p25.filter((s) => s.type === "study")).toHaveLength(4);
    expect(p25.filter((s) => s.type === "break")).toHaveLength(3);
    expect(p25[0]).toMatchObject({ type: "study", minutes: 25, label: "DBMS" });
    expect(p25[1]).toMatchObject({ type: "break", minutes: 5 });

    const p50 = core.buildSequencePreset("50-10-2", "OS");
    expect(p50).toHaveLength(3);
    expect(p50.map((s) => [s.type, s.minutes])).toEqual([
      ["study", 50],
      ["break", 10],
      ["study", 50],
    ]);

    const p90 = core.buildSequencePreset("90-15-2", "Math");
    expect(p90).toHaveLength(3);
    expect(p90.map((s) => [s.type, s.minutes])).toEqual([
      ["study", 90],
      ["break", 15],
      ["study", 90],
    ]);
  });

  it("normalizes invalid step durations and falls back deleted labels safely", () => {
    const normalized = core.normalizeSequenceSteps(
      [
        { id: "a", type: "study", minutes: 0, label: "DeletedSubject" },
        { id: "b", type: "break", minutes: 999 },
        { id: "c", type: "study", minutes: 45, label: "math" },
      ],
      ["Math", "OS"],
      "OS"
    );
    expect(normalized).toEqual([
      { id: "a", type: "study", minutes: 1, label: "OS" },
      { id: "b", type: "break", minutes: 240 },
      { id: "c", type: "study", minutes: 45, label: "Math" },
    ]);

    // Empty or corrupt input falls back to default 50/10 x 2
    const fallback = core.normalizeSequenceSteps([], ["General"], "General");
    expect(fallback).toHaveLength(3);
    expect(fallback[0]).toMatchObject({ type: "study", minutes: 50, label: "General" });
  });

  it("reorders steps immutably and generates clear step summary labels", () => {
    const steps = core.buildSequencePreset("50-10-2", "Polity");
    const moved = core.reorderSequenceSteps(steps, 2, 0);
    expect(moved[0].id).toBe(steps[2].id);
    expect(steps[0].type).toBe("study"); // original unchanged

    const s1 = core.getSequenceStepSummary(steps, 0);
    expect(s1.indicatorText).toBe("Step 1 of 3 · Next: 10m Break");
    expect(s1.isLastStep).toBe(false);

    const s2 = core.getSequenceStepSummary(steps, 1);
    expect(s2.indicatorText).toBe("Step 2 of 3 · Next: 50m Polity");

    const s3 = core.getSequenceStepSummary(steps, 2);
    expect(s3.indicatorText).toBe("Step 3 of 3 · Final step");
    expect(s3.isLastStep).toBe(true);
  });

  it("advances cleanly through study -> break -> study -> done", () => {
    const steps = [
      { id: "s1", type: "study", minutes: 25, label: "Math" },
      { id: "b1", type: "break", minutes: 5 },
      { id: "s2", type: "study", minutes: 50, label: "DBMS" },
    ];
    let run = { steps, currentIndex: 0 };

    const t1 = core.advanceSequenceRun(run);
    expect(t1.done).toBe(false);
    expect(t1.nextStep).toEqual(steps[1]);
    expect(t1.nextRun.currentIndex).toBe(1);

    const t2 = core.advanceSequenceRun(t1.nextRun);
    expect(t2.done).toBe(false);
    expect(t2.nextStep).toEqual(steps[2]);
    expect(t2.nextRun.currentIndex).toBe(2);

    const t3 = core.advanceSequenceRun(t2.nextRun);
    expect(t3.done).toBe(true);
    expect(t3.nextRun).toBeNull();
    expect(t3.nextStep).toBeNull();
  });

  it("persists sequenceSteps across storage reopen and localStorage fallback", async () => {
    const steps = [
      { id: "s1", type: "study", minutes: 30, label: "DBMS" },
      { id: "b1", type: "break", minutes: 10 },
      { id: "s2", type: "study", minutes: 45, label: "OS" },
    ];
    const fakeLocalStorage = createMemoryLocalStorage();

    const idbFactory = new IDBFactory();
    const client = storage.createStorageClient({
      indexedDB: idbFactory,
      localStorage: fakeLocalStorage,
    });
    await client.init();
    await client.saveSetting("labels", ["DBMS", "OS"]);
    await client.saveSetting("timerMode", "sequence");
    await client.saveSetting("sequenceSteps", steps);
    await client.saveLabels(["DBMS", "OS"]);
    client.close();

    const reopened = storage.createStorageClient({
      indexedDB: idbFactory,
      localStorage: fakeLocalStorage,
    });
    const hydrated = await reopened.init();
    expect(hydrated.data.timerMode).toBe("sequence");
    expect(hydrated.data.sequenceSteps).toEqual(steps);
    reopened.close();

    // localStorage fallback parity
    const fallbackClient = storage.createStorageClient({
      indexedDB: null,
      localStorage: fakeLocalStorage,
    });
    await fallbackClient.init();
    await fallbackClient.saveLabels(["DBMS", "OS"]);
    await fallbackClient.saveSetting("timerMode", "sequence");
    await fallbackClient.saveSetting("sequenceSteps", steps);
    const fbSettings = await fallbackClient.getSettings();
    expect(fbSettings.timerMode).toBe("sequence");
    expect(fbSettings.sequenceSteps).toEqual(steps);
    fallbackClient.close();
  });
});

describe("3-tier storage fallback & hard max limits", () => {
  it("falls back cleanly to in-memory mode when both IndexedDB and localStorage throw SecurityError", async () => {
    const securityError = () => {
      const err = new Error("The operation is insecure.");
      err.name = "SecurityError";
      throw err;
    };
    const blockedIdb = { open: securityError };
    const blockedLs = {
      getItem: securityError,
      setItem: securityError,
      removeItem: securityError,
      key: securityError,
      get length() {
        securityError();
      },
    };

    const client = storage.createStorageClient({
      indexedDB: blockedIdb,
      localStorage: blockedLs,
    });
    const res = await client.init();
    expect(res.backend).toBe("memory");
    expect(client.getMode()).toBe("memory");
    expect(res.warnings[0]).toMatch(/storage is blocked/i);

    await client.saveLabels(["Math", "OS"]);
    await client.saveSetting("goalMinutes", 120);
    await client.saveSetting("soundEnabled", false);
    const session = {
      id: "mem-s1",
      date: "2026-12-24",
      label: "Math",
      durationSeconds: 1800,
      createdAt: 1000,
    };
    await client.putSession(session);
    const settings = await client.getSettings();
    const sessions = await client.getSessions();
    expect(settings.goalMinutes).toBe(120);
    expect(settings.soundEnabled).toBe(false);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].id).toBe("mem-s1");
    await client.deleteSession("mem-s1");
    expect(await client.getSessions()).toHaveLength(0);
    client.close();
  });

  it("enforces hard max limits across subjects, exam, notes, goals, targets, durations, mocks & revisions", () => {
    // Subject limits: 1-40 chars, max 20 subjects
    const manyLabels = Array.from({ length: 25 }, (_, i) => "Sub" + (i + 1));
    manyLabels.push("X".repeat(41));
    const normLabels = core.normalizeLabels(manyLabels);
    expect(normLabels.labels).toHaveLength(20);
    expect(normLabels.skippedInvalid).toBe(true);

    // Exam limits: name <= 50 chars, date 2020-2040
    const longExam = core.normalizeExam({ name: "E".repeat(65), date: "2027-05-01" });
    expect(longExam.name).toHaveLength(50);
    expect(core.normalizeExam({ name: "GATE", date: "2019-12-31" })).toBeNull();
    expect(core.normalizeExam({ name: "GATE", date: "2041-01-01" })).toBeNull();
    expect(core.isValidExamDate("2020-01-01")).toBe(true);
    expect(core.isValidExamDate("2040-12-31")).toBe(true);

    // Session note max 140 chars
    expect(core.normalizeSessionNote("n".repeat(200))).toHaveLength(140);

    // Revision topic max 140 chars
    const rev = core.createRevisionItem({ subject: "Math", topic: "T".repeat(200) });
    expect(rev.valid).toBe(true);
    expect(rev.item.topic).toHaveLength(140);

    // Daily goal: 15m to 16h (960m)
    expect(core.hoursMinutesToMinutes(0, 14).valid).toBe(false);
    expect(core.hoursMinutesToMinutes(0, 15)).toEqual({ valid: true, totalMinutes: 15 });
    expect(core.hoursMinutesToMinutes(16, 0)).toEqual({ valid: true, totalMinutes: 960 });
    expect(core.hoursMinutesToMinutes(16, 1).valid).toBe(false);
    expect(core.normalizeGoalMinutes(10).resetToDefault).toBe(true);
    expect(core.normalizeGoalMinutes(961).resetToDefault).toBe(true);
    expect(core.normalizeGoalMinutes(15)).toEqual({ goalMinutes: 15, resetToDefault: false });
    expect(core.normalizeGoalMinutes(960)).toEqual({ goalMinutes: 960, resetToDefault: false });

    // Weekly subject target: 1-100h
    expect(core.parseTargetHoursToMinutes("0.5").valid).toBe(false);
    expect(core.parseTargetHoursToMinutes("1")).toEqual({ valid: true, minutes: 60 });
    expect(core.parseTargetHoursToMinutes("100")).toEqual({ valid: true, minutes: 6000 });
    expect(core.parseTargetHoursToMinutes("101").valid).toBe(false);

    // Offline session duration: 1m to 16h (960m)
    expect(core.validateManualSessionInput({ label: "Math", date: "2026-12-24", durationMinutes: 0 }).valid).toBe(false);
    expect(core.validateManualSessionInput({ label: "Math", date: "2026-12-24", durationMinutes: 960 }).valid).toBe(true);
    expect(core.validateManualSessionInput({ label: "Math", date: "2026-12-24", durationMinutes: 961 }).valid).toBe(false);

    // Countdown & Sequence max 240m, max 24 steps
    expect(core.normalizeCountdownMinutes(240)).toBe(240);
    expect(core.normalizeCountdownMinutes(241)).toBe(50);
    const tooManySteps = Array.from({ length: 30 }, (_, i) => ({ id: "s" + i, type: "study", minutes: 300, label: "Math" }));
    const clampedSteps = core.normalizeSequenceSteps(tooManySteps, ["Math"], "Math");
    expect(clampedSteps).toHaveLength(24);
    expect(clampedSteps[0].minutes).toBe(240);

    // Mock scores & notes (80 title, 240 note)
    expect(core.validateMockTestInput({ title: "T".repeat(81), date: "2026-12-24", score: 10, maxScore: 100 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-24", score: 101, maxScore: 100 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-24", score: 50, maxScore: 100, accuracy: 101 }).valid).toBe(false);
    expect(core.validateMockTestInput({ title: "Mock 1", date: "2026-12-24", score: 50, maxScore: 100, cutoff: 101 }).valid).toBe(false);
    const okMock = core.validateMockTestInput({ title: "Mock 1", date: "2026-12-24", score: 80, maxScore: 100, note: "M".repeat(300) });
    expect(okMock.valid).toBe(true);
    expect(okMock.value.note).toHaveLength(240);

    // Sequence totals summary
    const totals = core.getSequenceRunTotals(core.buildSequencePreset("50-10-2", "Math"));
    expect(totals.text).toBe("Total: 1h 40m study · 10m break");
  });
});

describe("v3-local stabilization: streak >=15m rule, rename cascade, full CRUD & prefs", () => {
  it("qualifies streak days at >=15m and keeps yesterday's streak live with atRiskToday until midnight", () => {
    expect(core.STREAK_MIN_MINUTES).toBe(15);
    const today = new Date(2026, 11, 24, 15, 0, 0, 0);

    // 3h 50m today (less than a 6h daily goal) still qualifies as day 1 of a streak
    const onlyToday = [
      { id: "t1", date: "2026-12-24", label: "DBMS", durationSeconds: 230 * 60, createdAt: 1 },
    ];
    const infoToday = core.getStreakInfo(onlyToday, { referenceDate: today });
    expect(infoToday.streak).toBe(1);
    expect(infoToday.bestStreak).toBe(1);
    expect(infoToday.qualifiedToday).toBe(true);
    expect(infoToday.atRiskToday).toBe(false);

    // Yesterday + day before qualified, today empty -> streak stays 2 with atRiskToday: true
    const yesterdayQualified = [
      { id: "y1", date: "2026-12-22", label: "DBMS", durationSeconds: 15 * 60, createdAt: 1 },
      { id: "y2", date: "2026-12-23", label: "OS", durationSeconds: 20 * 60, createdAt: 2 },
    ];
    const infoAtRisk = core.getStreakInfo(yesterdayQualified, { referenceDate: today });
    expect(infoAtRisk.streak).toBe(2);
    expect(infoAtRisk.bestStreak).toBe(2);
    expect(infoAtRisk.qualifiedToday).toBe(false);
    expect(infoAtRisk.atRiskToday).toBe(true);

    // Today has 14m59s -> still atRiskToday until reaching 15m
    const almostToday = yesterdayQualified.concat([
      { id: "t0", date: "2026-12-24", label: "Math", durationSeconds: 15 * 60 - 1, createdAt: 3 },
    ]);
    expect(core.getStreakInfo(almostToday, { referenceDate: today }).atRiskToday).toBe(true);

    // Today reaches 15m -> streak advances to 3 and atRiskToday clears
    const qualifiedToday = yesterdayQualified.concat([
      { id: "t1", date: "2026-12-24", label: "Math", durationSeconds: 15 * 60, createdAt: 4 },
    ]);
    const infoSafe = core.getStreakInfo(qualifiedToday, { referenceDate: today });
    expect(infoSafe.streak).toBe(3);
    expect(infoSafe.atRiskToday).toBe(false);

    // Neither yesterday nor today qualified -> 0d and atRiskToday: false
    const stale = [
      { id: "old", date: "2026-12-21", label: "Math", durationSeconds: 3600, createdAt: 1 },
    ];
    const infoStale = core.getStreakInfo(stale, { referenceDate: today });
    expect(infoStale.streak).toBe(0);
    expect(infoStale.bestStreak).toBe(1);
    expect(infoStale.atRiskToday).toBe(false);
  });

  it("cascades subject renames across sessions, targets, revisions, sequence steps, and active session", () => {
    const state = {
      labels: ["Polity", "Economy"],
      labelTargets: { Polity: 600, Economy: 300 },
      sessions: [
        { id: "s1", date: "2026-12-20", label: "Polity", durationSeconds: 3600, createdAt: 1, mode: "learn", note: "Rights" },
        { id: "s2", date: "2026-12-21", label: "Economy", durationSeconds: 1800, createdAt: 2, mode: "revise", note: "RBI" },
      ],
      revisionQueue: [
        { id: "r1", subject: "Polity", topic: "Writs", dueDate: "2026-12-25", intervalDays: 3, createdFromSessionId: "s1", completedAt: null, createdAt: 1 },
        { id: "r2", subject: "Economy", topic: "GDP", dueDate: "2026-12-25", intervalDays: 3, createdFromSessionId: null, completedAt: null, createdAt: 2 },
      ],
      sequenceSteps: [
        { id: "q1", type: "study", minutes: 50, label: "Polity" },
        { id: "q2", type: "break", minutes: 10 },
        { id: "q3", type: "study", minutes: 50, label: "Economy" },
      ],
      activeSession: { label: "Polity", status: "paused", startedAt: null, elapsedBeforePauseMs: 5000, mode: "learn" },
      blockComplete: { label: "Polity", sessionId: "s1" },
    };

    const res = core.renameSubjectAcrossState(state, "Polity", "Indian Polity");
    expect(res.valid).toBe(true);
    expect(res.unchanged).toBe(false);
    expect(res.labels).toEqual(["Indian Polity", "Economy"]);
    expect(res.labelTargets).toEqual({ "Indian Polity": 600, Economy: 300 });
    expect(res.sessions.map((s) => s.label)).toEqual(["Indian Polity", "Economy"]);
    expect(res.sessions[0].id).toBe("s1");
    expect(res.revisionQueue.map((r) => r.subject)).toEqual(["Indian Polity", "Economy"]);
    expect(res.sequenceSteps[0].label).toBe("Indian Polity");
    expect(res.sequenceSteps[2].label).toBe("Economy");
    expect(res.activeSession.label).toBe("Indian Polity");
    expect(res.blockComplete.label).toBe("Indian Polity");
    expect(res.changedSessions).toBe(1);
    expect(res.changedRevisions).toBe(1);
    expect(res.changedSequenceSteps).toBe(1);
    expect(res.activeSessionChanged).toBe(true);
  });

  it("formats compact mobile chart hours, enforces timed/offline edit immutability, supports mock updates, and persists lastStudyMode/lastBackupAt", async () => {
    expect(core.fmtCompactHours(0)).toBe("0h");
    expect(core.fmtCompactHours(45 * 60)).toBe("45m");
    expect(core.fmtCompactHours(6 * 3600)).toBe("6h");
    expect(core.fmtCompactHours(6 * 3600 + 45 * 60)).toBe("6h45");
    expect(core.fmtCompactHours(10 * 3600 + 30 * 60)).toBe("10h30");

    // Timed sessions are completely immutable and cannot be edited (delete only)
    const timedStart = new Date(2026, 11, 20, 9, 0, 0, 0).getTime();
    const timed = {
      id: "timed-lock-2",
      date: "2026-12-20",
      label: "DBMS",
      durationSeconds: 3600,
      createdAt: 1_700_000_000_000,
      startedAtOriginal: timedStart,
      mode: "learn",
      note: "SQL",
    };
    const timedEdited = core.updateSessionRecord(timed, {
      label: "OS",
      date: "2026-12-21",
      startTime: "14:30",
      durationMinutes: 90,
      source: "offline",
      mode: "practice",
      note: "Scheduling",
    });
    expect(timedEdited.valid).toBe(false);
    expect(timedEdited.error).toBe("Timed sessions cannot be edited.");
    expect(core.isOfflineSession(timed)).toBe(false);

    // Offline sessions allow full edit (subject, date, startTime, duration, mode, note)
    // and can never be converted to a timed session
    const offline = core.createManualSessionRecord(
      { label: "DBMS", date: "2026-12-20", durationMinutes: 45, mode: "learn", note: "ER" },
      { nowMs: 1_700_000_100_000 }
    ).session;
    const offlineEdited = core.updateSessionRecord(offline, {
      label: "OS",
      date: "2026-12-21",
      startTime: "14:30",
      durationMinutes: 90,
      source: "timed",
      mode: "practice",
      note: "Scheduling",
    });
    expect(offlineEdited.valid).toBe(true);
    expect(offlineEdited.session.label).toBe("OS");
    expect(offlineEdited.session.date).toBe("2026-12-21");
    expect(offlineEdited.session.durationSeconds).toBe(5400);
    expect(offlineEdited.session.source).toBe("offline");
    expect(core.isOfflineSession(offlineEdited.session)).toBe(true);
    expect(offlineEdited.session.mode).toBe("practice");
    expect(offlineEdited.session.note).toBe("Scheduling");
    expect(new Date(offlineEdited.session.startedAtOriginal).getHours()).toBe(14);
    expect(new Date(offlineEdited.session.startedAtOriginal).getMinutes()).toBe(30);

    // Mock test update preserves id and createdAt
    const mock = core.createMockTestRecord(
      { title: "Mock 1", date: "2026-12-20", score: 100, maxScore: 200 },
      { nowMs: 12345 }
    ).mockTest;
    const updatedMock = core.updateMockTestRecord(mock, {
      title: "Mock 1 (Revised)",
      date: "2026-12-21",
      score: 120,
      maxScore: 200,
      cutoff: 95,
      accuracy: 80,
      note: "Better pacing",
    });
    expect(updatedMock.valid).toBe(true);
    expect(updatedMock.mockTest.id).toBe(mock.id);
    expect(updatedMock.mockTest.createdAt).toBe(12345);
    expect(updatedMock.mockTest.score).toBe(120);
    expect(updatedMock.mockTest.cutoff).toBe(95);

    // Persist lastStudyMode and lastBackupAt in both IndexedDB and localStorage fallback
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const c1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const init1 = await c1.init();
    expect(init1.data.lastStudyMode).toBe("learn");
    expect(init1.data.lastBackupAt).toBeNull();
    await c1.saveSetting("lastStudyMode", "practice");
    await c1.saveSetting("lastBackupAt", "2026-12-24T12:00:00.000Z");
    c1.close();

    const c2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const init2 = await c2.init();
    expect(init2.data.lastStudyMode).toBe("practice");
    expect(init2.data.lastBackupAt).toBe("2026-12-24T12:00:00.000Z");
    c2.close();

    const fbLs = createMemoryLocalStorage();
    const fb1 = storage.createStorageClient({ indexedDB: null, localStorage: fbLs });
    await fb1.init();
    await fb1.saveSetting("lastStudyMode", "revise");
    await fb1.saveSetting("lastBackupAt", "2026-12-24T15:30:00.000Z");
    const fbSettings = await fb1.getSettings();
    expect(fbSettings.lastStudyMode).toBe("revise");
    expect(fbSettings.lastBackupAt).toBe("2026-12-24T15:30:00.000Z");
  });
});

describe("Pass 1: Exam-Aware Priority Engine (getRecommendedPlan & buildAutoSequence)", () => {
  const fixedNow = new Date(2026, 11, 24, 14, 0, 0, 0); // 2026-12-24 local

  it("returns null on cold start when there are 0 sessions, 0 due revisions, and 0 targets", () => {
    const plan = core.getRecommendedPlan(
      {
        labels: ["General"],
        sessions: [],
        revisionQueue: [],
        labelTargets: {},
        goalMinutes: 60,
        lastStudyMode: "learn",
      },
      fixedNow
    );
    expect(plan).toBeNull();
    expect(
      core.buildAutoSequence(
        {
          labels: ["General"],
          sessions: [],
          revisionQueue: [],
          labelTargets: {},
          goalMinutes: 60,
        },
        fixedNow
      )
    ).toBeNull();
  });

  it("prioritizes oldest overdue revision over due-today revision and weekly target deficits", () => {
    const state = {
      labels: ["Polity", "Economy", "History"],
      labelTargets: { Polity: 600, Economy: 600 },
      sessions: [],
      revisionQueue: [
        {
          id: "rev-today",
          subject: "Economy",
          topic: "Monetary Policy",
          dueDate: "2026-12-24",
          intervalDays: 1,
          completedAt: null,
          createdAt: 200,
        },
        {
          id: "rev-old",
          subject: "Polity",
          topic: "Fundamental Rights",
          dueDate: "2026-12-21",
          intervalDays: 3,
          completedAt: null,
          createdAt: 100,
        },
        {
          id: "rev-done",
          subject: "History",
          topic: "Completed Topic",
          dueDate: "2026-12-20",
          intervalDays: 1,
          completedAt: 123456,
          createdAt: 50,
        },
      ],
      goalMinutes: 120,
    };

    const overduePlan = core.getRecommendedPlan(state, fixedNow);
    expect(overduePlan).toEqual({
      kind: "revision",
      label: "Polity",
      mode: "revise",
      durationMinutes: 25,
      note: "Fundamental Rights",
      reason: "3d overdue",
      revisionId: "rev-old",
    });

    // Once overdue revision is completed, due-today revision still beats weekly deficit
    state.revisionQueue[1].completedAt = fixedNow.getTime();
    const dueTodayPlan = core.getRecommendedPlan(state, fixedNow);
    expect(dueTodayPlan).toEqual({
      kind: "revision",
      label: "Economy",
      mode: "revise",
      durationMinutes: 25,
      note: "Monetary Policy",
      reason: "Due today",
      revisionId: "rev-today",
    });
  });

  it("picks largest weekly target deficit, formats remaining duration, and selects Study Balance gap mode", () => {
    // 2h 18m left on DBMS (target 180m = 10800s, logged 42m = 2520s -> 138m left)
    // 30m left on OS (target 60m = 3600s, logged 30m = 1800s -> 30m left)
    const baseState = {
      labels: ["DBMS", "OS"],
      labelTargets: { DBMS: 180, OS: 60 },
      revisionQueue: [],
      goalMinutes: 120,
      sessions: [
        { id: "s1", date: "2026-12-23", label: "DBMS", durationSeconds: 42 * 60, mode: "learn", createdAt: 1 },
        { id: "s2", date: "2026-12-23", label: "OS", durationSeconds: 30 * 60, mode: "learn", createdAt: 2 },
      ],
    };

    // revise share = 0 < 0.20 -> "revise"
    const reviseGap = core.getRecommendedPlan(baseState, fixedNow);
    expect(reviseGap).toEqual({
      kind: "target",
      label: "DBMS",
      mode: "revise",
      durationMinutes: 50,
      note: "",
      reason: "2h 18m left",
      revisionId: null,
    });

    // revise share = 0.25 >= 0.20, practice share = 0 < 0.30 -> "practice"
    const practiceState = Object.assign({}, baseState, {
      sessions: [
        { id: "s1", date: "2026-12-23", label: "DBMS", durationSeconds: 42 * 60, mode: "learn", createdAt: 1 },
        { id: "s2", date: "2026-12-23", label: "OS", durationSeconds: 30 * 60, mode: "revise", createdAt: 2 },
      ],
    });
    const practiceGap = core.getRecommendedPlan(practiceState, fixedNow);
    expect(practiceGap.mode).toBe("practice");
    expect(practiceGap.durationMinutes).toBe(50);
    expect(practiceGap.reason).toBe("2h 18m left");

    // revise >= 0.20 and practice >= 0.30 -> "learn", and deficit < 45m -> 25m
    const learnShortState = {
      labels: ["OS"],
      labelTargets: { OS: 100 },
      revisionQueue: [],
      goalMinutes: 120,
      sessions: [
        { id: "s1", date: "2026-12-23", label: "OS", durationSeconds: 20 * 60, mode: "revise", createdAt: 1 },
        { id: "s2", date: "2026-12-23", label: "OS", durationSeconds: 30 * 60, mode: "practice", createdAt: 2 },
        { id: "s3", date: "2026-12-23", label: "OS", durationSeconds: 20 * 60, mode: "learn", createdAt: 3 },
      ],
    };
    const learnShort = core.getRecommendedPlan(learnShortState, fixedNow);
    expect(learnShort).toEqual({
      kind: "target",
      label: "OS",
      mode: "learn",
      durationMinutes: 25,
      note: "",
      reason: "30m left",
      revisionId: null,
    });
  });

  it("falls back to least-recently studied subject when daily goal is unmet and targets are met or unset", () => {
    const state = {
      labels: ["Physics", "Chemistry", "Math"],
      labelTargets: { Physics: 60 },
      revisionQueue: [],
      goalMinutes: 120,
      lastStudyMode: "practice",
      sessions: [
        { id: "s1", date: "2026-12-24", label: "Physics", durationSeconds: 60 * 60, mode: "learn", createdAt: 300 },
        { id: "s2", date: "2026-12-22", label: "Chemistry", durationSeconds: 30 * 60, mode: "learn", createdAt: 200 },
        { id: "s3", date: "2026-12-20", label: "Math", durationSeconds: 30 * 60, mode: "learn", createdAt: 100 },
      ],
    };

    const plan = core.getRecommendedPlan(state, fixedNow);
    expect(plan).toEqual({
      kind: "daily",
      label: "Math",
      mode: "practice",
      durationMinutes: 50,
      note: "",
      reason: "Least studied recently",
      revisionId: null,
    });

    // When daily goal is already met, returns null
    const metState = Object.assign({}, state, {
      goalMinutes: 60,
    });
    expect(core.getRecommendedPlan(metState, fixedNow)).toBeNull();

    // Never-studied subject beats studied subjects
    const withNever = Object.assign({}, state, {
      labels: ["Physics", "Chemistry", "Math", "Biology"],
    });
    expect(core.getRecommendedPlan(withNever, fixedNow).label).toBe("Biology");
  });

  it("builds a 2-to-3 block auto-sequence with revision first, distinct target deficits, and no trailing break", () => {
    const state = {
      labels: ["Polity", "Economy", "History", "CSAT"],
      labelTargets: { Polity: 300, Economy: 420, History: 360, CSAT: 120 },
      sessions: [
        { id: "s1", date: "2026-12-23", label: "Polity", durationSeconds: 60 * 60, mode: "learn", createdAt: 10 },
      ],
      revisionQueue: [
        {
          id: "rev-1",
          subject: "Polity",
          topic: "Writs",
          dueDate: "2026-12-23",
          intervalDays: 1,
          completedAt: null,
          createdAt: 1,
        },
      ],
    };

    const autoSeq = core.buildAutoSequence(state, fixedNow);
    expect(autoSeq).not.toBeNull();
    expect(autoSeq.mode).toBe("revise");
    expect(autoSeq.summary).toBe("Planned 3 blocks from overdue revision & weekly targets");
    expect(autoSeq.steps.length).toBe(5);
    expect(autoSeq.steps[0]).toMatchObject({ type: "study", label: "Polity", minutes: 25, note: "Writs" });
    expect(autoSeq.steps[1]).toMatchObject({ type: "break", minutes: 5 });
    expect(autoSeq.steps[2]).toMatchObject({ type: "study", label: "Economy", minutes: 50 });
    expect(autoSeq.steps[3]).toMatchObject({ type: "break", minutes: 10 });
    expect(autoSeq.steps[4]).toMatchObject({ type: "study", label: "History", minutes: 50 });
    expect(autoSeq.steps[autoSeq.steps.length - 1].type).toBe("study");

    // normalizeSequenceSteps preserves optional note on study steps and omits empty notes
    const normalized = core.normalizeSequenceSteps(autoSeq.steps, state.labels, "Polity");
    expect(normalized[0].note).toBe("Writs");
    expect(normalized[2].note).toBeUndefined();

    // Revision only + multiple labels fills up to 2 blocks with least-recently studied subject
    const revOnlySeq = core.buildAutoSequence(
      {
        labels: ["OS", "DBMS"],
        labelTargets: {},
        sessions: [
          { id: "s1", date: "2026-12-23", label: "OS", durationSeconds: 1800, mode: "learn", createdAt: 10 },
        ],
        revisionQueue: [
          {
            id: "rev-2",
            subject: "OS",
            topic: "Deadlocks",
            dueDate: "2026-12-24",
            intervalDays: 1,
            completedAt: null,
            createdAt: 1,
          },
        ],
      },
      fixedNow
    );
    expect(revOnlySeq.steps.length).toBe(3);
    expect(revOnlySeq.steps[0]).toMatchObject({ type: "study", label: "OS", minutes: 25, note: "Deadlocks" });
    expect(revOnlySeq.steps[1]).toMatchObject({ type: "break", minutes: 5 });
    expect(revOnlySeq.steps[2]).toMatchObject({ type: "study", label: "DBMS", minutes: 50 });
    expect(revOnlySeq.summary).toBe("Planned 2 blocks from due revision & recent history");

    // Single target deficit + extra label fills up to 2 blocks with 10m break
    const singleTargetSeq = core.buildAutoSequence(
      {
        labels: ["DBMS", "CN"],
        labelTargets: { DBMS: 120 },
        sessions: [],
        revisionQueue: [],
      },
      fixedNow
    );
    expect(singleTargetSeq.steps.length).toBe(3);
    expect(singleTargetSeq.steps[0]).toMatchObject({ type: "study", label: "DBMS", minutes: 50 });
    expect(singleTargetSeq.steps[1]).toMatchObject({ type: "break", minutes: 10 });
    expect(singleTargetSeq.steps[2]).toMatchObject({ type: "study", label: "CN", minutes: 50 });
    expect(singleTargetSeq.summary).toBe("Planned 2 blocks from weekly targets & recent history");
  });

  it("supports excludeRevisions on getRecommendedPlan", () => {
    const state = {
      labels: ["Operating Systems", "Algorithms & DS"],
      labelTargets: { "Operating Systems": 300, "Algorithms & DS": 420 },
      sessions: [
        { id: "s1", date: "2026-12-23", label: "Operating Systems", durationSeconds: 60 * 60, mode: "learn", createdAt: 10 },
      ],
      revisionQueue: [
        {
          id: "rev-due",
          subject: "Operating Systems",
          topic: "Deadlocks",
          dueDate: "2026-12-23",
          intervalDays: 1,
          completedAt: null,
          createdAt: 1,
        },
      ],
      goalMinutes: 120,
    };

    // Default still prioritizes overdue revision
    expect(core.getRecommendedPlan(state, fixedNow).kind).toBe("revision");

    // excludeRevisions skips Priority 1 and returns largest weekly deficit instead
    const deficitPlan = core.getRecommendedPlan(state, fixedNow, { excludeRevisions: true });
    expect(deficitPlan).toEqual({
      kind: "target",
      label: "Algorithms & DS",
      mode: "revise",
      durationMinutes: 50,
      note: "",
      reason: "7h left",
      revisionId: null,
    });
  });
});

describe("DB upgrade safety, storage fixes & backup completeness", () => {
  it("closes IndexedDB on versionchange, blocks split-brain fallback writes, and notifies callback", async () => {
    const idb = new IDBFactory();
    const versionChangeMessages = [];
    const client = storage.createStorageClient({
      indexedDB: idb,
      localStorage: createMemoryLocalStorage(),
      onVersionChange: (msg) => versionChangeMessages.push(msg),
    });

    const initRes = await client.init();
    expect(initRes.backend).toBe("indexeddb");

    // Capture the underlying DB connection via a second open using a higher version?
    // Simulate directly via storage.openDatabase so we can trigger onversionchange deterministically.
    const opened = await storage.openDatabase(idb, {
      onVersionChange: (msg) => versionChangeMessages.push(msg),
    });
    let closed = false;
    const origClose = opened.close.bind(opened);
    opened.close = () => {
      closed = true;
      origClose();
    };
    opened.onversionchange();
    expect(closed).toBe(true);
    expect(versionChangeMessages.length).toBe(1);
    expect(versionChangeMessages[0]).toMatch(/Reload/i);
    client.close();
  });

  it("sets backend to blocked when openDatabase hits onversionchange inside createStorageClient", async () => {
    let capturedDb = null;
    const fakeStore = {
      getAll: () => {
        const req = { result: [], onsuccess: null, onerror: null };
        queueMicrotask(() => req.onsuccess && req.onsuccess());
        return req;
      },
      get: () => {
        const req = { result: undefined, onsuccess: null, onerror: null };
        queueMicrotask(() => req.onsuccess && req.onsuccess());
        return req;
      },
      put: () => {},
    };
    const fakeTx = {
      objectStore: () => fakeStore,
      oncomplete: null,
      onerror: null,
      onabort: null,
    };
    const fakeIdb = {
      open: () => {
        const req = {
          result: null,
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
          onblocked: null,
        };
        capturedDb = {
          closed: false,
          onversionchange: null,
          objectStoreNames: { contains: () => true },
          close() {
            this.closed = true;
          },
          transaction: () => {
            queueMicrotask(() => fakeTx.oncomplete && fakeTx.oncomplete());
            return fakeTx;
          },
        };
        req.result = capturedDb;
        queueMicrotask(() => req.onsuccess && req.onsuccess());
        return req;
      },
    };
    const ls = createMemoryLocalStorage();
    const notices = [];
    const client = storage.createStorageClient({
      indexedDB: fakeIdb,
      localStorage: ls,
      onVersionChange: (msg) => notices.push(msg),
    });

    const initRes = await client.init();
    expect(initRes.backend).toBe("indexeddb");
    expect(typeof capturedDb.onversionchange).toBe("function");

    capturedDb.onversionchange();
    expect(capturedDb.closed).toBe(true);
    expect(notices).toHaveLength(1);
    expect(client.getBackend()).toBe("blocked");
    expect(client.getMode()).toBe("blocked");

    // Subsequent writes must NOT silently fall back to localStorage.
    const saved = await client.putSession({
      id: "should-not-write",
      date: "2026-12-25",
      label: "Math",
      durationSeconds: 600,
      createdAt: 1,
    });
    expect(saved).toBe(false);
    expect(ls.getItem(core.STORAGE_KEYS.SESSIONS)).toBeNull();
  });

  it("surfaces a blocked error on onblocked instead of falling back to localStorage or memory", async () => {
    const ls = createMemoryLocalStorage();
    ls.setItem(core.STORAGE_KEYS.SESSIONS, JSON.stringify([]));
    const blockedNotices = [];
    const blockedIdb = {
      open: () => {
        const req = {
          onsuccess: null,
          onerror: null,
          onupgradeneeded: null,
          onblocked: null,
        };
        queueMicrotask(() => req.onblocked && req.onblocked());
        return req;
      },
    };

    const client = storage.createStorageClient({
      indexedDB: blockedIdb,
      localStorage: ls,
      onBlocked: (msg) => blockedNotices.push(msg),
    });

    const res = await client.init();
    expect(res.backend).toBe("blocked");
    expect(res.blocked).toBe(true);
    expect(client.getMode()).toBe("blocked");
    expect(blockedNotices).toHaveLength(1);
    expect(res.warnings[0]).toMatch(/Close other Paperlamp tabs and reload/i);

    // Must refuse writes rather than splitting data into localStorage.
    expect(await client.saveLabels(["Nope"])).toBe(false);
    expect(ls.getItem(core.STORAGE_KEYS.LABELS)).toBeNull();
    expect(await client.saveSetting("goalMinutes", 180)).toBe(false);
    expect(ls.getItem(core.STORAGE_KEYS.GOAL_MINUTES)).toBeNull();
    expect(await client.importData({ labels: ["Nope"], goalMinutes: 60, sessions: [] })).toBe(false);
    expect(await client.saveActiveSession({ label: "Math", status: "paused", startedAt: null, elapsedBeforePauseMs: 5000 })).toBe(false);
    expect(await client.getActiveSession()).toBeNull();
  });

  it("reads activeSession from memoryStore in memory backend and passes validLabels in getSettings()", async () => {
    const securityError = () => {
      const err = new Error("Blocked");
      err.name = "SecurityError";
      throw err;
    };
    const blockedIdb = { open: securityError };
    const blockedLs = {
      getItem: securityError,
      setItem: securityError,
      removeItem: securityError,
      key: securityError,
      get length() {
        securityError();
      },
    };

    const memClient = storage.createStorageClient({
      indexedDB: blockedIdb,
      localStorage: blockedLs,
    });
    const memInit = await memClient.init();
    expect(memInit.backend).toBe("memory");

    const active = {
      label: "Physics",
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: 12000,
      mode: "learn",
    };
    await memClient.saveLabels(["Physics"]);
    await memClient.saveActiveSession(active);
    await memClient.saveSetting("labelTargets", { Physics: 300, Orphan: 180 });
    await memClient.saveSetting("sequenceSteps", [
      { id: "s1", type: "study", minutes: 30, label: "Orphan" },
    ]);

    expect(await memClient.getActiveSession()).toEqual(active);
    const memSettings = await memClient.getSettings();
    expect(memSettings.labelTargets).toEqual({ Physics: 300 });
    expect(memSettings.sequenceSteps[0].label).toBe("Physics");

    // Same validLabels guarantee in IndexedDB getSettings()
    const idb = new IDBFactory();
    const idbClient = storage.createStorageClient({
      indexedDB: idb,
      localStorage: createMemoryLocalStorage(),
    });
    const idbInit = await idbClient.init();
    expect(idbInit.migrated).toBe(true);
    expect(Array.isArray(idbInit.data.sequenceSteps)).toBe(true);
    expect(idbInit.data.sequenceSteps.length).toBeGreaterThan(0);

    await idbClient.saveLabels(["Polity"]);
    await idbClient.saveSetting("labelTargets", { Polity: 240, Removed: 120 });
    await idbClient.saveSetting("sequenceSteps", [
      { id: "s2", type: "study", minutes: 45, label: "Removed" },
    ]);
    const idbSettings = await idbClient.getSettings();
    expect(idbSettings.labelTargets).toEqual({ Polity: 240 });
    expect(idbSettings.sequenceSteps[0].label).toBe("Polity");
    idbClient.close();
  });

  it("enforces goalMinutes 15..960 validation alignment in validateAndMigrateBackup()", () => {
    const makeBackup = (goalMinutes) => ({
      version: 4,
      goalMinutes,
      labels: ["Math"],
      sessions: [],
    });

    expect(core.validateAndMigrateBackup(makeBackup(1)).valid).toBe(false);
    expect(core.validateAndMigrateBackup(makeBackup(14)).valid).toBe(false);
    expect(core.validateAndMigrateBackup(makeBackup(961)).valid).toBe(false);
    expect(core.validateAndMigrateBackup(makeBackup(15)).valid).toBe(true);
    expect(core.validateAndMigrateBackup(makeBackup(960)).valid).toBe(true);
  });

  it("round-trips newly included settings in v4 backups and preserves local settings on older v4 imports", async () => {
    const customSteps = [
      { id: "seq-1", type: "study", minutes: 40, label: "Algorithms" },
      { id: "seq-2", type: "break", minutes: 8 },
      { id: "seq-3", type: "study", minutes: 35, label: "DBMS" },
    ];
    const exported = core.buildBackupPayload({
      goalMinutes: 240,
      labels: ["Algorithms", "DBMS"],
      sessions: [
        { id: "b-1", date: "2026-12-24", label: "Algorithms", durationSeconds: 2400, createdAt: 100 },
      ],
      sequenceSteps: customSteps,
      timerMode: "sequence",
      countdownMinutes: 90,
      lastStudyMode: "practice",
      audioPrefs: { mode: "rain", volume: 0.7, autoPause: false },
      soundEnabled: false,
      keepAwake: false,
      theme: "light",
      exportedAt: "2026-12-25T10:00:00.000Z",
    });

    expect(exported.version).toBe(5);
    const validation = core.validateAndMigrateBackup(exported);
    expect(validation.valid).toBe(true);
    expect(validation.hasSequenceSteps).toBe(true);
    expect(validation.hasTimerMode).toBe(true);
    expect(validation.hasCountdownMinutes).toBe(true);
    expect(validation.hasLastStudyMode).toBe(true);
    expect(validation.hasAudioPrefs).toBe(true);
    expect(validation.hasSoundEnabled).toBe(true);
    expect(validation.hasKeepAwake).toBe(true);
    expect(validation.hasTheme).toBe(true);

    const merged = core.mergeImportedBackup(
      { labels: ["General"], goalMinutes: 60, sessions: [] },
      validation
    );
    expect(merged.sequenceSteps).toEqual(customSteps);
    expect(merged.timerMode).toBe("sequence");
    expect(merged.countdownMinutes).toBe(90);
    expect(merged.lastStudyMode).toBe("practice");
    expect(merged.audioPrefs).toEqual({ mode: "rain", volume: 0.7, autoPause: false });
    expect(merged.soundEnabled).toBe(false);
    expect(merged.keepAwake).toBe(false);
    expect(merged.theme).toBe("light");

    // Persist through IndexedDB importData() and verify reopen
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const c1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await c1.init();
    await c1.importData(merged);
    c1.close();

    const c2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const reopened = await c2.init();
    expect(reopened.data.sequenceSteps).toEqual(customSteps);
    expect(reopened.data.timerMode).toBe("sequence");
    expect(reopened.data.countdownMinutes).toBe(90);
    expect(reopened.data.lastStudyMode).toBe("practice");
    expect(reopened.data.audioPrefs).toEqual({ mode: "rain", volume: 0.7, autoPause: false });
    expect(reopened.data.soundEnabled).toBe(false);
    expect(reopened.data.keepAwake).toBe(false);
    expect(reopened.data.theme).toBe("light");
    expect(ls.getItem(core.STORAGE_KEYS.THEME)).toBe("light");
    c2.close();

    // Importing an older v4 backup that omits all 8 fields preserves current local settings
    const olderV4 = {
      version: 4,
      exportedAt: "2026-12-20T09:00:00.000Z",
      goalMinutes: 180,
      labels: ["Algorithms"],
      sessions: [
        { id: "old-s1", date: "2026-12-19", label: "Algorithms", durationSeconds: 1800, createdAt: 50 },
      ],
      exam: null,
      labelTargets: {},
      mockTests: [],
      revisionQueue: [],
    };
    const oldValidation = core.validateAndMigrateBackup(olderV4);
    expect(oldValidation.valid).toBe(true);
    expect(oldValidation.hasSequenceSteps).toBe(false);
    expect(oldValidation.hasTimerMode).toBe(false);
    expect(oldValidation.hasAudioPrefs).toBe(false);
    expect(oldValidation.hasTheme).toBe(false);

    const preserved = core.mergeImportedBackup(reopened.data, oldValidation);
    expect(preserved.sessions).toHaveLength(2);
    expect(preserved.sequenceSteps).toEqual(customSteps);
    expect(preserved.timerMode).toBe("sequence");
    expect(preserved.countdownMinutes).toBe(90);
    expect(preserved.lastStudyMode).toBe("practice");
    expect(preserved.audioPrefs).toEqual({ mode: "rain", volume: 0.7, autoPause: false });
    expect(preserved.soundEnabled).toBe(false);
    expect(preserved.keepAwake).toBe(false);
    expect(preserved.theme).toBe("light");
  });

  it("preserves a session written to storage after initial load when merging backup import against fresh storage", async () => {
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();
    const tab1 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const tab2 = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    await tab1.init();
    await tab2.init();

    const initialSession = {
      id: "tab1-initial",
      date: "2026-12-24",
      label: "Math",
      durationSeconds: 1800,
      createdAt: 100,
    };
    await tab1.saveLabels(["Math"]);
    await tab1.putSession(initialSession);

    // Tab 2 saves a newer session AFTER Tab 1 loaded initial state.
    const concurrentSession = {
      id: "tab2-concurrent",
      date: "2026-12-25",
      label: "Math",
      durationSeconds: 2400,
      createdAt: 200,
    };
    await tab2.putSession(concurrentSession);

    const incomingBackup = core.validateAndMigrateBackup({
      version: 4,
      goalMinutes: 120,
      labels: ["Math", "OS"],
      sessions: [
        { id: "backup-s1", date: "2026-12-23", label: "OS", durationSeconds: 3000, createdAt: 50 },
      ],
    });
    expect(incomingBackup.valid).toBe(true);

    // Re-read fresh storage state right before merging (matching app.js onConfirm).
    const freshSessions = await tab1.getSessions();
    const freshLabels = await tab1.getLabels();
    const freshSettings = await tab1.getSettings();
    const merged = core.mergeImportedBackup(
      {
        sessions: freshSessions,
        labels: freshLabels,
        ...freshSettings,
      },
      incomingBackup
    );
    await tab1.importData(merged);

    const finalSessions = await tab1.getSessions();
    const ids = finalSessions.map((s) => s.id).sort();
    expect(ids).toEqual(["backup-s1", "tab1-initial", "tab2-concurrent"]);
    tab1.close();
    tab2.close();
  });
});

describe("Release 1 data layer: IDB v1 -> v2 upgrade, topics, weeklyReviews, session fields & v5 backup", () => {
  it("exposes DB_VERSION 2, SCHEMA_VERSION 2, and BACKUP_VERSION 5", () => {
    expect(storage.DB_VERSION).toBe(2);
    expect(core.SCHEMA_VERSION).toBe(2);
    expect(core.BACKUP_VERSION).toBe(5);
  });

  it("upgrades an existing v1 IndexedDB database to v2 without losing any v1 data", async () => {
    const idb = new IDBFactory();
    const ls = createMemoryLocalStorage();

    const v1Session = {
      id: "v1-sess-1",
      date: "2026-12-20",
      label: "Operating Systems",
      durationSeconds: 3600,
      createdAt: 1_700_000_000_000,
      mode: "learn",
      note: "Processes",
    };
    const v1Mock = core.createMockTestRecord(
      { title: "GATE Mock 0", date: "2026-12-19", score: 62, maxScore: 100 },
      { nowMs: 1_700_000_001_000 }
    ).mockTest;
    const v1Rev = core.createRevisionItem(
      { subject: "Operating Systems", topic: "Deadlocks", dueDate: "2026-12-26" },
      { nowMs: 1_700_000_002_000 }
    ).item;
    const v1Active = {
      label: "Operating Systems",
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: 90_000,
      mode: "revise",
    };

    // Seed an authentic v1 database manually before running v2 storageClient.init().
    await new Promise((resolve, reject) => {
      const req = idb.open("dft_db", 1);
      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        const sessionsStore = db.createObjectStore("sessions", { keyPath: "id" });
        sessionsStore.createIndex("by_date", "date", { unique: false });
        db.createObjectStore("labels", { keyPath: "id" });
        db.createObjectStore("settings", { keyPath: "key" });
        db.createObjectStore("activeSession", { keyPath: "id" });
        db.createObjectStore("meta", { keyPath: "key" });
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(
          ["sessions", "labels", "settings", "activeSession", "meta"],
          "readwrite"
        );
        tx.objectStore("sessions").put(v1Session);
        tx.objectStore("labels").put({ id: "list", items: ["Operating Systems", "DBMS"] });
        const settingsStore = tx.objectStore("settings");
        settingsStore.put({ key: "goalMinutes", value: 240 });
        settingsStore.put({ key: "theme", value: "light" });
        settingsStore.put({ key: "exam", value: { name: "GATE CS", date: "2027-02-06" } });
        settingsStore.put({ key: "labelTargets", value: { "Operating Systems": 300 } });
        settingsStore.put({ key: "mockTests", value: [v1Mock] });
        settingsStore.put({ key: "revisionQueue", value: [v1Rev] });
        tx.objectStore("activeSession").put({ id: "current", value: v1Active });
        const metaStore = tx.objectStore("meta");
        metaStore.put({ key: "schemaVersion", value: 1 });
        metaStore.put({ key: "migratedFromLocalStorageAt", value: "2026-12-01T00:00:00.000Z" });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    const client = storage.createStorageClient({ indexedDB: idb, localStorage: ls });
    const res = await client.init();
    expect(res.backend).toBe("indexeddb");
    expect(res.migrated).toBe(false);
    expect(res.data.meta.schemaVersion).toBe(2);
    expect(res.data.labels).toEqual(["Operating Systems", "DBMS"]);
    expect(res.data.goalMinutes).toBe(240);
    expect(res.data.theme).toBe("light");
    expect(res.data.exam).toEqual({ name: "GATE CS", date: "2027-02-06" });
    expect(res.data.labelTargets).toEqual({ "Operating Systems": 300 });
    expect(res.data.mockTests).toEqual([v1Mock]);
    expect(res.data.revisionQueue).toEqual([v1Rev]);
    expect(res.data.activeSession).toEqual(v1Active);
    expect(res.data.sessions).toHaveLength(1);
    expect(res.data.sessions[0].id).toBe("v1-sess-1");
    expect(res.data.sessions[0].note).toBe("Processes");
    expect(res.data.topics).toEqual([]);
    expect(res.data.weeklyReviews).toEqual([]);

    // Confirm new v2 stores work immediately after upgrade.
    const topic = core.normalizeTopic(
      {
        id: "t-os-1",
        subject: "Operating Systems",
        name: "Scheduling Algorithms",
        status: "covered",
        weightage: 5,
        order: 0,
      },
      1_700_000_010_000
    );
    expect(await client.saveTopic(topic)).toBe(true);
    expect(await client.getTopics()).toEqual([topic]);

    const review = core.normalizeWeeklyReview(
      {
        weekStart: "2026-12-21",
        plannedItems: [
          {
            id: "pi-1",
            subject: "Operating Systems",
            topicId: "t-os-1",
            title: "Finish scheduling PYQs",
            targetMinutes: 120,
            status: "planned",
          },
        ],
        reflectionNote: "Good focus early in the week.",
      },
      1_700_000_020_000
    );
    expect(await client.saveWeeklyReview(review)).toBe(true);
    expect(await client.getWeeklyReviews()).toEqual([review]);
    client.close();
  });

  it("supports topics and weeklyReviews CRUD across IndexedDB, localStorage, memory, and blocked modes", async () => {
    const sampleTopic = core.normalizeTopic(
      {
        id: "topic-1",
        subject: "DBMS",
        name: "Normalization",
        status: "proficient",
        weightage: 4,
        order: 2,
        hidden: false,
        packTopicKey: "gate-dbms-norm",
        lastRevisedAt: 1_700_000_050_000,
        lastConfidence: "high",
      },
      1_700_000_000_000
    );
    const sampleReview = core.normalizeWeeklyReview(
      {
        weekStart: "2026-12-14",
        plannedItems: [
          {
            id: "plan-1",
            subject: "DBMS",
            topicId: "topic-1",
            title: "Revise BCNF",
            targetMinutes: 90,
            status: "done",
          },
        ],
        reflectionNote: "Solid week",
        completedAt: 1_700_000_060_000,
      },
      1_700_000_000_000
    );

    const runCrudAssertions = async (client) => {
      expect(await client.getTopics()).toEqual([]);
      expect(await client.saveTopic(sampleTopic)).toBe(true);
      expect(await client.getTopics()).toEqual([sampleTopic]);
      expect(await client.saveTopics([sampleTopic, { id: "topic-2", subject: "OS", name: "Paging" }])).toBe(true);
      expect((await client.getTopics()).length).toBe(2);
      expect(await client.deleteTopic("topic-2")).toBe(true);
      expect((await client.getTopics()).map((t) => t.id)).toEqual(["topic-1"]);

      expect(await client.getWeeklyReviews()).toEqual([]);
      expect(await client.saveWeeklyReview(sampleReview)).toBe(true);
      expect(await client.getWeeklyReviews()).toEqual([sampleReview]);
      expect(await client.deleteWeeklyReview("2026-12-14")).toBe(true);
      expect(await client.getWeeklyReviews()).toEqual([]);

      expect(await client.saveSetting("activePackId", "gate-cs")).toBe(true);
      expect(await client.saveSetting("activePackVersion", 2)).toBe(true);
      expect(await client.saveSetting("setupMode", "pack")).toBe(true);
      expect(await client.saveSetting("setupCompletedAt", "2026-12-25T10:00:00.000Z")).toBe(true);
      expect(await client.saveSetting("skippedToday", { date: "2026-12-25", topicIds: ["topic-1", "topic-1"] })).toBe(true);
      const settings = await client.getSettings();
      expect(settings.activePackId).toBe("gate-cs");
      expect(settings.activePackVersion).toBe(2);
      expect(settings.setupMode).toBe("pack");
      expect(settings.setupCompletedAt).toBe("2026-12-25T10:00:00.000Z");
      expect(settings.skippedToday).toEqual({ date: "2026-12-25", topicIds: ["topic-1"] });
    };

    // IndexedDB
    const idbClient = storage.createStorageClient({
      indexedDB: new IDBFactory(),
      localStorage: createMemoryLocalStorage(),
    });
    await idbClient.init();
    await runCrudAssertions(idbClient);
    idbClient.close();

    // localStorage fallback
    const lsClient = storage.createStorageClient({
      indexedDB: null,
      localStorage: createMemoryLocalStorage(),
    });
    expect((await lsClient.init()).backend).toBe("localstorage");
    await runCrudAssertions(lsClient);

    // memory fallback
    const securityError = () => {
      const err = new Error("Blocked");
      err.name = "SecurityError";
      throw err;
    };
    const memClient = storage.createStorageClient({
      indexedDB: { open: securityError },
      localStorage: {
        getItem: securityError,
        setItem: securityError,
        removeItem: securityError,
        key: securityError,
        get length() {
          securityError();
        },
      },
    });
    expect((await memClient.init()).backend).toBe("memory");
    await runCrudAssertions(memClient);

    // blocked mode
    const blockedClient = storage.createStorageClient({
      indexedDB: {
        open: () => {
          const req = { onsuccess: null, onerror: null, onupgradeneeded: null, onblocked: null };
          queueMicrotask(() => req.onblocked && req.onblocked());
          return req;
        },
      },
      localStorage: createMemoryLocalStorage(),
    });
    expect((await blockedClient.init()).backend).toBe("blocked");
    expect(await blockedClient.getTopics()).toEqual([]);
    expect(await blockedClient.saveTopic(sampleTopic)).toBe(false);
    expect(await blockedClient.saveTopics([sampleTopic])).toBe(false);
    expect(await blockedClient.deleteTopic("topic-1")).toBe(false);
    expect(await blockedClient.getWeeklyReviews()).toEqual([]);
    expect(await blockedClient.saveWeeklyReview(sampleReview)).toBe(false);
    expect(await blockedClient.deleteWeeklyReview("2026-12-14")).toBe(false);
  });

  it("preserves optional confidence and topicId on sessions without breaking legacy records or fingerprints", () => {
    const legacy = {
      id: "legacy-1",
      date: "2026-12-20",
      label: "Math",
      durationSeconds: 1800,
      createdAt: 1000,
    };
    const normLegacy = core.normalizeSessionRecord(legacy);
    expect(normLegacy.valid).toBe(true);
    expect(normLegacy.session.confidence).toBeUndefined();
    expect(normLegacy.session.topicId).toBeUndefined();

    const withExtras = {
      ...legacy,
      id: "ext-1",
      confidence: "moderate",
      topicId: "t-calc-1",
    };
    const normExtras = core.normalizeSessionRecord(withExtras);
    expect(normExtras.valid).toBe(true);
    expect(normExtras.session.confidence).toBe("moderate");
    expect(normExtras.session.topicId).toBe("t-calc-1");
    expect(normExtras.fingerprint).toBe(normLegacy.fingerprint);

    const invalidConf = core.normalizeSessionRecord({
      ...legacy,
      confidence: "super-high",
      topicId: "   ",
    });
    expect(invalidConf.valid).toBe(true);
    expect(invalidConf.session.confidence).toBeUndefined();
    expect(invalidConf.session.topicId).toBeUndefined();
  });

  it("imports v4 backups without wiping local v5 data and resolves v5 merge conflicts by updatedAt", () => {
    const localTopicOlder = core.normalizeTopic(
      { id: "t-1", subject: "Polity", name: "Writs", status: "not_covered", updatedAt: 100 },
      100
    );
    const localTopicNewer = core.normalizeTopic(
      { id: "t-2", subject: "Polity", name: "DPSP", status: "proficient", updatedAt: 500 },
      500
    );
    const localOnlyTopic = core.normalizeTopic(
      { id: "t-local", subject: "Economy", name: "Inflation", status: "covered", updatedAt: 200 },
      200
    );
    const localWeekOlder = core.normalizeWeeklyReview(
      { weekStart: "2026-12-14", reflectionNote: "Old note", updatedAt: 100 },
      100
    );
    const localWeekTie = core.normalizeWeeklyReview(
      { weekStart: "2026-12-21", reflectionNote: "Local wins tie", updatedAt: 300 },
      300
    );

    const currentState = {
      goalMinutes: 180,
      labels: ["Polity", "Economy"],
      sessions: [],
      topics: [localTopicOlder, localTopicNewer, localOnlyTopic],
      weeklyReviews: [localWeekOlder, localWeekTie],
      activePackId: "upsc-prelims",
      activePackVersion: 1,
      setupMode: "pack",
      setupCompletedAt: "2026-12-10T08:00:00.000Z",
    };

    // 1. Importing a v4 backup lacking v5 fields preserves all local v5 data.
    const v4Backup = {
      version: 4,
      exportedAt: "2026-12-24T00:00:00.000Z",
      goalMinutes: 120,
      labels: ["Polity"],
      sessions: [{ id: "s-v4", date: "2026-12-22", label: "Polity", durationSeconds: 1800, createdAt: 1 }],
      exam: null,
      labelTargets: {},
      mockTests: [],
      revisionQueue: [],
    };
    const v4Val = core.validateAndMigrateBackup(v4Backup);
    expect(v4Val.valid).toBe(true);
    expect(v4Val.hasTopics).toBe(false);
    expect(v4Val.hasWeeklyReviews).toBe(false);
    expect(v4Val.hasActivePackId).toBe(false);
    expect(v4Val.hasSetupMode).toBe(false);

    const afterV4 = core.mergeImportedBackup(currentState, v4Val);
    expect(afterV4.topics).toEqual(currentState.topics);
    expect(afterV4.weeklyReviews).toEqual(currentState.weeklyReviews);
    expect(afterV4.activePackId).toBe("upsc-prelims");
    expect(afterV4.activePackVersion).toBe(1);
    expect(afterV4.setupMode).toBe("pack");
    expect(afterV4.setupCompletedAt).toBe("2026-12-10T08:00:00.000Z");

    // 2. Full v5 export -> import round-trip with updatedAt conflict resolution.
    const v5Export = core.buildBackupPayload({
      goalMinutes: 240,
      labels: ["Polity", "History"],
      sessions: [
        {
          id: "s-v5",
          date: "2026-12-25",
          label: "Polity",
          durationSeconds: 2700,
          createdAt: 10,
          confidence: "high",
          topicId: "t-1",
        },
      ],
      topics: [
        core.normalizeTopic({ id: "t-1", subject: "Polity", name: "Writs", status: "covered", updatedAt: 400 }, 400),
        core.normalizeTopic({ id: "t-2", subject: "Polity", name: "DPSP", status: "not_covered", updatedAt: 200 }, 200),
        core.normalizeTopic({ id: "t-remote", subject: "History", name: "Modern", status: "covered", updatedAt: 300 }, 300),
      ],
      weeklyReviews: [
        core.normalizeWeeklyReview({ weekStart: "2026-12-14", reflectionNote: "Newer remote note", updatedAt: 500 }, 500),
        core.normalizeWeeklyReview({ weekStart: "2026-12-21", reflectionNote: "Remote loses tie", updatedAt: 300 }, 300),
        core.normalizeWeeklyReview({ weekStart: "2026-12-07", reflectionNote: "Remote only week", updatedAt: 150 }, 150),
      ],
      activePackId: "gate-cs",
      activePackVersion: 3,
      setupMode: "custom",
      setupCompletedAt: "2026-12-25T12:00:00.000Z",
      skippedToday: { date: "2026-12-25", topicIds: ["t-1"] },
    });
    expect(v5Export.version).toBe(5);
    expect("skippedToday" in v5Export).toBe(false);

    const v5Val = core.validateAndMigrateBackup(v5Export);
    expect(v5Val.valid).toBe(true);
    expect(v5Val.data.sessions[0].confidence).toBe("high");
    expect(v5Val.data.sessions[0].topicId).toBe("t-1");

    const merged = core.mergeImportedBackup(currentState, v5Val);
    const byTopicId = Object.fromEntries(merged.topics.map((t) => [t.id, t]));
    expect(Object.keys(byTopicId).sort()).toEqual(["t-1", "t-2", "t-local", "t-remote"]);
    expect(byTopicId["t-1"].status).toBe("covered"); // remote newer (400 > 100)
    expect(byTopicId["t-2"].status).toBe("proficient"); // local newer (500 > 200)
    expect(byTopicId["t-local"].name).toBe("Inflation"); // local preserved
    expect(byTopicId["t-remote"].name).toBe("Modern"); // remote added

    const byWeek = Object.fromEntries(merged.weeklyReviews.map((w) => [w.weekStart, w]));
    expect(Object.keys(byWeek).sort()).toEqual(["2026-12-07", "2026-12-14", "2026-12-21"]);
    expect(byWeek["2026-12-14"].reflectionNote).toBe("Newer remote note"); // remote newer
    expect(byWeek["2026-12-21"].reflectionNote).toBe("Local wins tie"); // tie prefers local
    expect(byWeek["2026-12-07"].reflectionNote).toBe("Remote only week"); // remote added
    expect(merged.activePackId).toBe("gate-cs");
    expect(merged.activePackVersion).toBe(3);
    expect(merged.setupMode).toBe("custom");
    expect(merged.setupCompletedAt).toBe("2026-12-25T12:00:00.000Z");
    expect(merged.addedTopicsCount).toBe(1);
    expect(merged.updatedTopicsCount).toBe(1);
    expect(merged.addedWeeklyReviewsCount).toBe(1);
    expect(merged.updatedWeeklyReviewsCount).toBe(1);

    // Reject version > 5
    expect(core.validateAndMigrateBackup({ version: 6, goalMinutes: 60, labels: ["A"], sessions: [] }).valid).toBe(false);
  });

  it("renames matching subjects on topics and weeklyReviews inside renameSubjectAcrossState() while remaining backward compatible", () => {
    const withNew = core.renameSubjectAcrossState(
      {
        labels: ["Polity", "Economy"],
        topics: [
          { id: "t1", subject: "Polity", name: "Parliament" },
          { id: "t2", subject: "Economy", name: "Budget" },
        ],
        weeklyReviews: [
          {
            weekStart: "2026-12-21",
            plannedItems: [
              { id: "p1", subject: "Polity", topicId: "t1", title: "PYQs", targetMinutes: 60, status: "planned", movedToWeek: null },
              { id: "p2", subject: "Economy", topicId: "t2", title: "Notes", targetMinutes: 45, status: "done", movedToWeek: null },
            ],
            reflectionNote: "",
            completedAt: null,
            createdAt: 1,
            updatedAt: 1,
          },
        ],
      },
      "Polity",
      "Indian Polity"
    );
    expect(withNew.valid).toBe(true);
    expect(withNew.changedTopics).toBe(1);
    expect(withNew.changedWeeklyReviews).toBe(1);
    expect(withNew.topics.map((t) => t.subject)).toEqual(["Indian Polity", "Economy"]);
    expect(withNew.weeklyReviews[0].plannedItems.map((p) => p.subject)).toEqual([
      "Indian Polity",
      "Economy",
    ]);

    // Existing callers that omit topics and weeklyReviews still succeed cleanly.
    const withoutNew = core.renameSubjectAcrossState(
      { labels: ["Polity", "Economy"], sessions: [] },
      "Polity",
      "Indian Polity"
    );
    expect(withoutNew.valid).toBe(true);
    expect(withoutNew.changedTopics).toBe(0);
    expect(withoutNew.changedWeeklyReviews).toBe(0);
  });

  it("supports optional confidence on offline session create/update while keeping timed sessions immutable", () => {
    const createdRated = core.createManualSessionRecord(
      {
        label: "DBMS",
        date: "2026-12-25",
        durationMinutes: 45,
        mode: "revise",
        note: "Transactions",
        confidence: "high",
        topicId: "t-dbms-tx",
      },
      { nowMs: 1000 }
    );
    expect(createdRated.valid).toBe(true);
    expect(createdRated.session.confidence).toBe("high");
    expect(createdRated.session.topicId).toBe("t-dbms-tx");

    const createdUnrated = core.createManualSessionRecord(
      {
        label: "DBMS",
        date: "2026-12-25",
        durationMinutes: 30,
        confidence: null,
      },
      { nowMs: 2000 }
    );
    expect(createdUnrated.valid).toBe(true);
    expect("confidence" in createdUnrated.session).toBe(false);

    // Update offline confidence -> low, preserve topicId
    const updatedLow = core.updateSessionRecord(createdRated.session, { confidence: "low" });
    expect(updatedLow.valid).toBe(true);
    expect(updatedLow.session.confidence).toBe("low");
    expect(updatedLow.session.topicId).toBe("t-dbms-tx");

    // Clear offline confidence -> omitted
    const cleared = core.updateSessionRecord(updatedLow.session, { confidence: null });
    expect(cleared.valid).toBe(true);
    expect("confidence" in cleared.session).toBe(false);

    // Omit confidence from patch -> preserved
    const preserved = core.updateSessionRecord(updatedLow.session, { note: "Edited note" });
    expect(preserved.valid).toBe(true);
    expect(preserved.session.confidence).toBe("low");

    // Timed sessions stay strictly immutable (Locked Decision #3)
    const timed = {
      id: "timed-immutable-1",
      date: "2026-12-25",
      label: "DBMS",
      durationSeconds: 1800,
      createdAt: 3000,
    };
    expect(core.updateSessionRecord(timed, { confidence: "high" }).valid).toBe(false);
  });

  it("exports Unclear/Partial/Clear or empty string in CSV Clarity column", () => {
    const csv = core.sessionsToCsv([
      { id: "r1", date: "2026-12-25", label: "OS", durationSeconds: 1800, createdAt: 1, confidence: "low" },
      { id: "r2", date: "2026-12-25", label: "OS", durationSeconds: 1800, createdAt: 2, confidence: "moderate" },
      { id: "r3", date: "2026-12-25", label: "OS", durationSeconds: 1800, createdAt: 3, confidence: "high" },
      { id: "r4", date: "2026-12-25", label: "OS", durationSeconds: 1800, createdAt: 4 },
    ]);
    const lines = csv.split("\n");
    expect(lines[0]).toBe("date,start_time,end_time,subject,mode,source,duration_minutes,note,Clarity");
    expect(lines[1].endsWith(",Unclear")).toBe(true);
    expect(lines[2].endsWith(",Partial")).toBe(true);
    expect(lines[3].endsWith(",Clear")).toBe(true);
    expect(lines[4].endsWith(",,")).toBe(true);
  });

  it("updates matching topic lastConfidence, lastRevisedAt, and updatedAt via syncTopicConfidenceFromSession()", () => {
    const baseTopics = [
      core.normalizeTopic({ id: "t-1", subject: "OS", name: "Paging", updatedAt: 100 }, 100),
      core.normalizeTopic({ id: "t-2", subject: "OS", name: "Deadlocks", updatedAt: 100 }, 100),
    ];

    // No-op when confidence is null
    const noConf = core.syncTopicConfidenceFromSession(
      baseTopics,
      { topicId: "t-1", confidence: null },
      500
    );
    expect(noConf.changed).toBe(false);
    expect(noConf.updatedTopic).toBeNull();

    // No-op when topic is not found
    const missingTopic = core.syncTopicConfidenceFromSession(
      baseTopics,
      { topicId: "t-missing", confidence: "high" },
      500
    );
    expect(missingTopic.changed).toBe(false);
    expect(missingTopic.updatedTopic).toBeNull();

    // Updates only the matching topic immutably
    const synced = core.syncTopicConfidenceFromSession(
      baseTopics,
      { topicId: "t-1", confidence: "moderate" },
      900
    );
    expect(synced.changed).toBe(true);
    expect(synced.updatedTopic.lastConfidence).toBe("moderate");
    expect(synced.updatedTopic.lastRevisedAt).toBe(900);
    expect(synced.updatedTopic.updatedAt).toBe(900);
    expect(synced.topics[1].lastConfidence).toBeNull();
    expect(baseTopics[0].lastConfidence).toBeNull();
  });
});

describe("Syllabus pure helpers & Clarity label mapping", () => {
  it("maps internal confidence values to plain Clarity display labels", () => {
    expect(core.CONFIDENCE_LABELS).toEqual({
      low: "Unclear",
      moderate: "Partial",
      high: "Clear",
    });
    expect(core.formatConfidenceLabel("low")).toBe("Unclear");
    expect(core.formatConfidenceLabel("moderate")).toBe("Partial");
    expect(core.formatConfidenceLabel("high")).toBe("Clear");
    expect(core.formatConfidenceLabel(null)).toBe("");
    expect(core.formatTopicStatus("not_covered")).toBe("Not Covered");
    expect(core.formatTopicStatus("covered")).toBe("Covered");
    expect(core.formatTopicStatus("proficient")).toBe("Proficient");
  });

  it("creates topic records immutably, rejects duplicates in same subject, and enforces length/max limits", () => {
    const first = core.createTopicRecord([], { subject: "OS", name: "  Processes  ", weightage: 5 }, 100);
    expect(first.ok).toBe(true);
    expect(first.topic.name).toBe("Processes");
    expect(first.topic.status).toBe("not_covered");
    expect(first.topic.weightage).toBe(5);
    expect(first.topic.order).toBe(0);
    expect(first.topic.hidden).toBe(false);
    expect(first.topic.createdAt).toBe(100);
    expect(first.topic.updatedAt).toBe(100);

    // Case-insensitive duplicate rejected within same subject
    const dup = core.createTopicRecord(first.topics, { subject: "os", name: "processes" }, 200);
    expect(dup.ok).toBe(false);
    expect(dup.error).toMatch(/already exists/i);

    // Same name allowed in a different subject
    const otherSubject = core.createTopicRecord(first.topics, { subject: "DBMS", name: "Processes" }, 200);
    expect(otherSubject.ok).toBe(true);
    expect(otherSubject.topic.order).toBe(0);

    // Second topic in OS gets next sequential order
    const second = core.createTopicRecord(otherSubject.topics, { subject: "OS", name: "Deadlocks" }, 300);
    expect(second.ok).toBe(true);
    expect(second.topic.order).toBe(1);

    // Empty name & too-long name rejected
    expect(core.createTopicRecord([], { subject: "OS", name: "   " }).ok).toBe(false);
    expect(core.createTopicRecord([], { subject: "OS", name: "x".repeat(121) }).ok).toBe(false);

    // Max topics limit enforced
    const maxList = Array.from({ length: core.LIMITS.MAX_TOPICS }, (_, i) => ({
      id: "t-" + i,
      subject: "OS",
      name: "Topic " + i,
      status: "not_covered",
      order: i,
      hidden: false,
    }));
    expect(core.createTopicRecord(maxList, { subject: "OS", name: "One too many" }).ok).toBe(false);
  });

  it("updates status, toggles hidden, reorders within subject (with boundary no-ops), and computes coverage stats", () => {
    const a = core.createTopicRecord([], { subject: "OS", name: "Scheduling" }, 100);
    const b = core.createTopicRecord(a.topics, { subject: "OS", name: "Memory" }, 200);
    const c = core.createTopicRecord(b.topics, { subject: "DBMS", name: "Joins" }, 300);

    // Status update
    expect(core.setTopicStatus(c.topics, a.topic.id, "invalid", 400).ok).toBe(false);
    const st1 = core.setTopicStatus(c.topics, a.topic.id, "covered", 400);
    expect(st1.ok).toBe(true);
    expect(st1.topic.status).toBe("covered");
    expect(st1.topic.updatedAt).toBe(400);

    const st2 = core.setTopicStatus(st1.topics, b.topic.id, "proficient", 500);
    expect(st2.ok).toBe(true);

    // Reorder boundary no-ops
    expect(core.reorderTopicWithinSubject(st2.topics, a.topic.id, "up", 600).changed).toBe(false);
    expect(core.reorderTopicWithinSubject(st2.topics, b.topic.id, "down", 600).changed).toBe(false);

    // Move Memory up -> [Memory (0), Scheduling (1)]
    const moved = core.reorderTopicWithinSubject(st2.topics, b.topic.id, "up", 600);
    expect(moved.ok).toBe(true);
    expect(moved.changed).toBe(true);
    const osOrder = moved.topics
      .filter((t) => t.subject === "OS")
      .sort((x, y) => x.order - y.order)
      .map((t) => t.name);
    expect(osOrder).toEqual(["Memory", "Scheduling"]);

    // Hide Joins -> excluded from total, counted in hiddenCount
    const hidden = core.toggleTopicHidden(moved.topics, c.topic.id, 700);
    expect(hidden.ok).toBe(true);
    expect(hidden.topic.hidden).toBe(true);
    expect(core.getSyllabusCoverageStats(hidden.topics)).toEqual({
      total: 2,
      notCovered: 0,
      covered: 1,
      proficient: 1,
      hiddenCount: 1,
      percentCovered: 100,
    });

    // Unhide Joins -> back in total as not_covered (2/3 = 67%)
    const unhidden = core.toggleTopicHidden(hidden.topics, c.topic.id, 800);
    expect(unhidden.topic.hidden).toBe(false);
    expect(core.getSyllabusCoverageStats(unhidden.topics)).toEqual({
      total: 3,
      notCovered: 1,
      covered: 1,
      proficient: 1,
      hiddenCount: 0,
      percentCovered: 67,
    });
  });
});

describe("Exam Packs (GATE CS, CAT, UPSC Prelims) & non-destructive pack merge", () => {
  it("provides valid GATE CS, CAT, and UPSC packs with unique keys, valid subjects, weightages 1..5, and aligned targets", () => {
    const packs = examPacks.listExamPacks();
    expect(packs.map((p) => p.id)).toEqual(["gate", "cat", "upsc"]);
    expect(examPacks.getExamPackById("gate").shortName).toBe("GATE CS");
    expect(examPacks.getExamPackById("cat").shortName).toBe("CAT");
    expect(examPacks.getExamPackById("upsc").shortName).toBe("UPSC Prelims");
    expect(examPacks.getExamPackById("nonexistent")).toBeNull();

    for (const pack of packs) {
      expect(pack.version).toBe(pack.id === "upsc" ? 2 : 1);
      expect(pack.pattern.length).toBeGreaterThan(0);
      expect(pack.typicalMonth.length).toBeGreaterThan(0);
      expect("date" in pack).toBe(false);

      const preset = core.EXAM_PRESETS.find((p) => p.id === pack.id);
      expect(preset).toBeTruthy();
      expect(pack.subjects).toEqual(preset.subjects);
      expect(pack.labelTargets).toEqual(preset.labelTargets);
      expect(pack.goalMinutes).toBe(preset.goalMinutes);

      const seenKeys = new Set();
      for (const topic of pack.topics) {
        expect(topic.packTopicKey.length).toBeGreaterThan(0);
        expect(seenKeys.has(topic.packTopicKey)).toBe(false);
        seenKeys.add(topic.packTopicKey);
        expect(pack.subjects.includes(topic.subject)).toBe(true);
        expect(topic.name.trim().length).toBeGreaterThan(0);
        expect(topic.name.length).toBeLessThanOrEqual(core.LIMITS.MAX_TOPIC_NAME_LENGTH);
        expect(Number.isInteger(topic.weightage)).toBe(true);
        expect(topic.weightage).toBeGreaterThanOrEqual(1);
        expect(topic.weightage).toBeLessThanOrEqual(5);
      }
    }

    expect(examPacks.getExamPackById("gate").topics.length).toBeGreaterThanOrEqual(24);
    expect(examPacks.getExamPackById("gate").topics.length).toBeLessThanOrEqual(32);
    expect(examPacks.getExamPackById("cat").topics.length).toBeGreaterThanOrEqual(18);
    expect(examPacks.getExamPackById("cat").topics.length).toBeLessThanOrEqual(24);
    expect(examPacks.getExamPackById("upsc").topics.length).toBeGreaterThanOrEqual(40);
    expect(examPacks.getExamPackById("upsc").topics.length).toBeLessThanOrEqual(60);
  });

  it("merges exam pack topics non-destructively without duplicates and preserves custom topics and progress", () => {
    const customTopic = core.normalizeTopic(
      {
        id: "custom-1",
        subject: "Algorithms & DS",
        name: "My Custom Notes",
        status: "covered",
        weightage: 4,
        order: 0,
        packTopicKey: null,
      },
      100
    );
    const gate = examPacks.getExamPackById("gate");
    const first = core.applyExamPackTopics([customTopic], gate, 200);
    expect(first.addedCount).toBe(gate.topics.length);
    expect(first.preservedCount).toBe(0);
    expect(first.topics.length).toBe(gate.topics.length + 1);
    expect(first.topics.find((t) => t.id === "custom-1").name).toBe("My Custom Notes");

    // Mutate one GATE topic to simulate user progress
    const targetKey = gate.topics[0].packTopicKey;
    const progressed = first.topics.map((t) =>
      t.packTopicKey === targetKey
        ? {
            ...t,
            status: "proficient",
            hidden: true,
            lastConfidence: "high",
            lastRevisedAt: 350,
            order: 9,
          }
        : t
    );

    // Re-applying the same pack creates 0 duplicates and preserves progress & custom topics
    const second = core.applyExamPackTopics(progressed, gate, 500);
    expect(second.addedCount).toBe(0);
    expect(second.preservedCount).toBe(gate.topics.length);
    expect(second.topics.length).toBe(gate.topics.length + 1);

    const preservedTopic = second.topics.find((t) => t.packTopicKey === targetKey);
    expect(preservedTopic.status).toBe("proficient");
    expect(preservedTopic.hidden).toBe(true);
    expect(preservedTopic.lastConfidence).toBe("high");
    expect(preservedTopic.lastRevisedAt).toBe(350);
    expect(preservedTopic.order).toBe(9);
    expect(second.topics.find((t) => t.id === "custom-1").status).toBe("covered");

    // Applying a second pack (CAT) preserves GATE topics AND custom topics
    const cat = examPacks.getExamPackById("cat");
    const third = core.applyExamPackTopics(second.topics, cat, 700);
    expect(third.addedCount).toBe(cat.topics.length);
    expect(third.topics.length).toBe(1 + gate.topics.length + cat.topics.length);
    expect(third.topics.find((t) => t.packTopicKey === targetKey).status).toBe("proficient");
    expect(third.topics.find((t) => t.id === "custom-1").name).toBe("My Custom Notes");
  });
});

describe("Syllabus map: memory, suggestions and pace", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = new Date(2027, 0, 20, 12).getTime();
  const topicsFor = (id) => core.applyExamPackTopics([], examPacks.getExamPackById(id), now).topics;
  const studied = (topic, daysAgo, extra) => ({
    topicId: topic.id,
    createdAt: now - daysAgo * DAY,
    date: core.getLocalDateString(new Date(now - daysAgo * DAY)),
    durationSeconds: 1800,
    ...extra,
  });

  it("fades with time, and lasts longer after each separate day of study", () => {
    const topic = topicsFor("upsc")[0];
    expect(core.getTopicMemory(topic, [], now).state).toBe("new");
    expect(core.getTopicMemory(topic, [studied(topic, 1)], now).state).toBe("fresh");
    expect(core.getTopicMemory(topic, [studied(topic, 4)], now).state).toBe("fading");
    expect(core.getTopicMemory(topic, [studied(topic, 9), studied(topic, 4)], now).state).toBe("fresh");
    // Two sessions on one day count as one visit.
    expect(core.getTopicMemory(topic, [studied(topic, 4), studied(topic, 4)], now).visits).toBe(1);
  });

  it("fades faster after a session rated unclear", () => {
    const topic = topicsFor("upsc")[0];
    expect(core.getTopicMemory(topic, [studied(topic, 2)], now).state).toBe("fresh");
    expect(core.getTopicMemory(topic, [studied(topic, 2, { confidence: "low" })], now).state).toBe("fading");
  });

  it("lasts longer when clear, and dates an offline session by the day it was studied", () => {
    const topic = topicsFor("upsc")[0];
    expect(core.getTopicMemory(topic, [studied(topic, 4, { confidence: "high" })], now).state).toBe("fresh");
    const loggedLate = { ...studied(topic, 9), createdAt: now, source: "offline" };
    expect(core.getTopicMemory(topic, [loggedLate], now)).toMatchObject({ state: "fading", daysSince: 9 });
  });

  it("suggests fading topics first, then new ones from different subjects", () => {
    const topics = topicsFor("upsc");
    const map = core.buildSyllabusMap(topics, [studied(topics[0], 10)], now);
    expect(map).toMatchObject({ total: topics.length, started: 1, fading: 1, fresh: 0 });
    const picks = core.pickNextTopics(map, 3);
    expect(picks[0].topic.id).toBe(topics[0].id);
    expect(new Set(picks.map((p) => p.topic.subject)).size).toBe(3);
  });

  it("leaves hidden topics out and paces the rest around a revision window", () => {
    const topics = topicsFor("upsc").map((t, i) => (i === 0 ? { ...t, hidden: true } : t));
    expect(core.buildSyllabusMap(topics, [], now).total).toBe(topics.length - 1);
    expect(core.getSyllabusPace(406, 145)).toEqual({ perWeek: 25, revisionDays: 30 });
    expect(core.getSyllabusPace(0, 145)).toBeNull();
    expect(core.getSyllabusPace(10, null)).toBeNull();
  });

  it("covers a topic only after its hours are done, not after one short session", () => {
    const topic = topicsFor("upsc").find((item) => item.name === "Courts & Writs"); // weight 4, so 8 hours
    const one = core.getTopicMemory(topic, [studied(topic, 0, { durationSeconds: 25 * 60 })], now);
    expect(one).toMatchObject({ state: "fresh", studiedMinutes: 25, neededMinutes: 480 });
    expect(one.coverage).toBeCloseTo(25 / 480);
    const days = [0, 1, 2, 3].map((day) => studied(topic, day, { durationSeconds: 7200 }));
    expect(core.getTopicMemory(topic, days.slice(1), now).coverage).toBe(0.75);
    expect(core.getTopicMemory(topic, days.concat(studied(topic, 5)), now).coverage).toBe(1);
    // Marking it as known is the student's own word for it.
    expect(core.getTopicMemory({ ...topic, status: "covered" }, [], now).coverage).toBe(1);
  });

  it("adds up minutes from very short sessions without refreshing the topic", () => {
    const topic = topicsFor("upsc")[0];
    const short = (daysAgo) => studied(topic, daysAgo, { durationSeconds: 300 });
    expect(core.getTopicMemory(topic, [short(1)], now)).toMatchObject({ state: "new", visits: 0, studiedMinutes: 5 });
    expect(core.getTopicMemory(topic, [studied(topic, 5), short(0)], now)).toMatchObject({ daysSince: 5, visits: 1 });
    expect(core.getTopicMemory(topic, [short(0), short(0)], now).visits).toBe(1);
  });

  it("lets the student set a topic's hours, and keeps them in a backup and a pack update", () => {
    const topics = topicsFor("upsc");
    const changed = core.setTopicHours(topics, topics[0].id, "3", now);
    expect(core.getTopicMemory(changed.topic, [studied(topics[0], 0, { durationSeconds: 5400 })], now).coverage).toBe(0.5);
    const loaded = core.normalizeTopic(JSON.parse(JSON.stringify(changed.topic)), now);
    expect(loaded.targetMinutes).toBe(180);
    const updated = core.applyExamPackTopics(changed.topics, examPacks.getExamPackById("upsc"), now).topics;
    expect(updated.find((item) => item.id === topics[0].id).targetMinutes).toBe(180);
    const cleared = core.setTopicHours(changed.topics, topics[0].id, "", now).topic;
    expect(core.getTopicMemory(cleared, [], now).neededMinutes).toBe(topics[0].weightage * 120);
  });

  it("suggests carrying on with a topic before starting another new one", () => {
    const topics = topicsFor("upsc");
    const picks = core.pickNextTopics(core.buildSyllabusMap(topics, [studied(topics[0], 0)], now), 3);
    expect(picks[0].topic.id).toBe(topics[0].id);
    expect(picks.slice(1).every((pick) => pick.memory.state === "new")).toBe(true);
  });

  it("carries the topic from a running session, through pause and reload, into the saved session", () => {
    const running = core.createRunningSession("Polity", now, "learn", { topicId: "t-1" });
    const reloaded = core.normalizeActiveSession(JSON.parse(JSON.stringify(core.pauseRunningSession(running, now + 60000))));
    const outcome = core.computeFinishOutcome(reloaded, now + 90000, {});
    expect(outcome.savedSession.topicId).toBe("t-1");
  });
});

describe("Pomodoro editing", () => {
  const study = (id, minutes) => ({ id, type: "study", minutes, label: "Polity" });
  const rest = (id, minutes) => ({ id, type: "break", minutes });
  const ids = (steps) => steps.map((step) => step.id);

  it("nudges by five minutes, and by one below five", () => {
    expect([25, 37, 4, 240].map((m) => core.nudgeMinutes(m, 1))).toEqual([30, 40, 5, 240]);
    expect([25, 37, 5, 1].map((m) => core.nudgeMinutes(m, -1))).toEqual([20, 35, 4, 1]);
  });

  it("adds a round like the last one, with a matching break, up to the limit", () => {
    const steps = core.addSequenceRound([study("a", 30), rest("b", 8), study("c", 40)], "Polity");
    expect(steps.map((step) => step.minutes)).toEqual([30, 8, 40, 8, 40]);
    let many = [study("a", 25)];
    for (let i = 0; i < 40; i += 1) many = core.addSequenceRound(many, "Polity");
    expect(many.length).toBeLessThanOrEqual(24);
    expect(many[many.length - 1].type).toBe("study");
    expect(new Set(ids(many)).size).toBe(many.length);
  });

  it("removes a round together with its break, but never the last round", () => {
    const steps = [study("a", 25), rest("b", 5), study("c", 25), rest("d", 5), study("e", 25)];
    expect(ids(core.removeSequenceStep(steps, 0))).toEqual(["c", "d", "e"]);
    expect(ids(core.removeSequenceStep(steps, 4))).toEqual(["a", "b", "c"]);
    expect(ids(core.removeSequenceStep(steps, 1))).toEqual(["a", "c", "d", "e"]);
    expect(ids(core.removeSequenceStep([study("a", 25)], 0))).toEqual(["a"]);
    expect(core.findNeighbourRound(steps, 2, -1)).toBe(0);
    expect(core.findNeighbourRound(steps, 4, 1)).toBe(-1);
  });

  it("builds any sequence one block at a time", () => {
    let steps = [study("a", 50)];
    const add = (index) => {
      const result = core.addSequenceBlock(steps, index, "Polity");
      steps = result.steps;
      return result.block;
    };
    expect(add(-1)).toMatchObject({ type: "break", minutes: 10 });
    expect(add(-1)).toMatchObject({ type: "study", minutes: 50, label: "Polity" });
    // In the middle: after study with a break already behind it comes more study.
    add(0);
    expect(steps.map((step) => step.type)).toEqual(["study", "study", "break", "study"]);
    steps = core.setSequenceStepType(steps, 1, "break", "Polity");
    expect(steps.map((step) => step.type)).toEqual(["study", "break", "break", "study"]);
    expect(steps[1]).toEqual({ id: steps[1].id, type: "break", minutes: 50 });
    steps = core.setSequenceStepType(steps, 1, "study", "Polity");
    expect(steps[1]).toMatchObject({ type: "study", label: "Polity", minutes: 50 });
    expect(core.setSequenceStepType([study("a", 25)], 0, "break", "Polity")[0].type).toBe("study");
    for (let i = 0; i < 40; i += 1) add(-1);
    expect(steps).toHaveLength(24);
    expect(add(-1)).toBeNull();
  });

  it("sets the number of rounds and every break, including none", () => {
    const steps = [study("a", 50), rest("b", 10), { ...study("c", 30), label: "History" }];
    const minutes = (list) => list.map((step) => step.minutes);
    expect(minutes(core.setSequenceRounds(steps, 4, "Polity"))).toEqual([50, 10, 30, 10, 30, 10, 30]);
    expect(ids(core.setSequenceRounds(steps, 1, "Polity"))).toEqual(["a"]);
    expect(core.setSequenceRounds(steps, 12, "Polity")).toHaveLength(23);
    expect(minutes(core.setSequenceBreaks(steps, 7))).toEqual([50, 7, 30]);
    const bare = core.setSequenceBreaks(steps, 0);
    expect(minutes(bare)).toEqual([50, 30]);
    expect(minutes(core.setSequenceRounds(bare, 3, "Polity"))).toEqual([50, 30, 30]);
    expect(minutes(core.setSequenceBreaks(bare, 5))).toEqual([50, 5, 30]);
  });

  it("keeps each round's topic when a plan is saved and loaded", () => {
    const saved = core.normalizeSequenceSteps([{ ...study("a", 25), topicId: "t-1" }], ["Polity"], "Polity");
    expect(saved[0].topicId).toBe("t-1");
  });
});

describe("Coverage forecast", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = new Date(2027, 0, 20, 12).getTime();
  const topics = () => core.applyExamPackTopics([], examPacks.getExamPackById("upsc"), now).topics;
  const studyOne = (topic, daysAgo, hours = 5) => ({
    topicId: topic.id,
    createdAt: now - daysAgo * DAY,
    date: core.getLocalDateString(new Date(now - daysAgo * DAY)),
    durationSeconds: hours * 3600,
  });
  const forecast = (list, sessions, exam = "2027-05-23") => core.getCoverageForecast(list, sessions, exam, now);

  it("says what is needed before any study", () => {
    expect(forecast(topics(), [])).toMatchObject({ status: "not-started", doneMinutes: 0, finishMs: null, neededPerWeek: 28 });
    expect(forecast(topics(), [], "").status).toBe("no-date");
  });

  it("waits a week before it judges the pace", () => {
    const list = topics();
    expect(forecast(list, [studyOne(list[0], 0, 6)])).toMatchObject({ status: "early", finishMs: null, neededPerWeek: 28 });
    expect(forecast(list, [studyOne(list[0], 6, 6)]).status).toBe("early");
    expect(forecast(list, [studyOne(list[0], 7, 6)]).status).toBe("behind");
  });

  it("keeps current affairs, a daily habit, out of the hours to finish", () => {
    const list = topics();
    const news = list.find((topic) => topic.subject === "Current Affairs");
    expect(forecast(list, []).totalMinutes).toBe(368 * 60);
    expect(forecast(list, [studyOne(news, 1, 2)]).doneMinutes).toBe(0);
    const map = core.buildSyllabusMap(list, [studyOne(news, 1, 2)], now);
    expect(map.neededMinutes).toBe(368 * 60);
    expect(map.groups.find((group) => group.subject === "Current Affairs").tiles.length).toBe(5);
  });

  it("compares the hours of the last two weeks with the time before revision", () => {
    const list = topics();
    const fast = list.slice(0, 14).map((topic, i) => studyOne(topic, i));
    const onTrack = forecast(list, fast);
    expect(onTrack).toMatchObject({ status: "on-track", doneMinutes: 14 * 300, covered: 0 });
    expect(onTrack.finishMs).toBeLessThan(onTrack.revisionMs);
    const slow = [studyOne(list[0], 13), studyOne(list[1], 2)];
    expect(forecast(list, slow).status).toBe("behind");
    // Hours past what a topic needs are revision, not new coverage.
    const long = [studyOne(list[0], 3, 20), studyOne(list[0], 1, 20)];
    expect(forecast(list, long)).toMatchObject({ doneMinutes: list[0].weightage * 120, covered: 1 });
  });

  it("counts topics marked as known, but not towards the pace", () => {
    const list = topics().map((topic, i) => (i < 20 ? { ...topic, status: "covered" } : topic));
    expect(forecast(list, [])).toMatchObject({ covered: 20, perWeek: 0, status: "not-started" });
    // Hours studied before the topic was marked are not counted twice.
    const both = forecast(list, [studyOne(list[0], 1, 2)]);
    expect(both.doneMinutes).toBe(forecast(list, []).doneMinutes);
    expect(forecast(list.map((topic) => ({ ...topic, status: "covered" })), []).status).toBe("done");
  });
});

describe("What to fix first", () => {
  const now = new Date(2027, 0, 20, 18).getTime();
  const DAY = 24 * 60 * 60 * 1000;
  const topics = core.applyExamPackTopics([], examPacks.getExamPackById("upsc"), now).topics;
  const day = (daysAgo) => ({
    createdAt: now - daysAgo * DAY,
    date: core.getLocalDateString(new Date(now - daysAgo * DAY)),
  });
  const study = (topic, daysAgo) => ({ topicId: topic.id, durationSeconds: 3 * 3600, ...day(daysAgo) });
  const others = topics.filter((topic) => topic.subject !== "CSAT");
  const csat = topics.filter((topic) => topic.subject === "CSAT");
  const mapOf = (sessions, mocks = []) => core.buildSyllabusMap(topics, sessions, now, mocks);

  it("stays quiet about untouched subjects until the rest has started", () => {
    expect(core.getUntouchedSubjects(mapOf([]))).toEqual([]);
    expect(core.getUntouchedSubjects(mapOf([study(others[0], 1)]))).toEqual([]);
    const map = mapOf(others.map((topic) => study(topic, 1)));
    expect(core.getUntouchedSubjects(map).map((group) => group.subject)).toEqual(["CSAT"]);
    const opened = mapOf(topics.map((topic) => study(topic, 1)));
    expect(core.getUntouchedSubjects(opened)).toEqual([]);
  });

  it("puts mock mistakes first, then the untouched subject, then faded topics", () => {
    const sessions = others.map((topic, index) => study(topic, index < 3 ? 60 : 1));
    const list = core.getFixFirst(mapOf(sessions, [{ weakTopicIds: [others[10].id], ...day(0) }]), 3);
    expect(list.map((tile) => tile.topic.id)).toEqual([others[10].id, csat[0].id, expect.any(String)]);
    expect(list[1].untouchedMinutes).toBe(34 * 60);
    expect(others.slice(0, 3).map((topic) => topic.id)).toContain(list[2].topic.id);
  });

  it("names an untouched subject once when a mock already points at it", () => {
    const map = mapOf(others.map((topic) => study(topic, 1)), [{ weakTopicIds: [csat[1].id], ...day(0) }]);
    const ids = core.getFixFirst(map, 5).map((tile) => tile.topic.id);
    expect(ids.filter((id) => csat.some((topic) => topic.id === id))).toEqual([csat[1].id]);
  });
});

describe("The week as a grid", () => {
  const dates = ["2027-01-19", "2027-01-20"];
  const study = (label, date, hours) => ({ label, date, durationSeconds: hours * 3600 });

  it("keeps the order of the subjects and adds up per subject and per day", () => {
    const sessions = [study("Economy", dates[1], 1), study("Polity", dates[1], 3), study("Polity", dates[0], 1), study("Old", dates[0], 1), study("Polity", "2027-01-01", 9)];
    const grid = core.getWeekGrid(sessions, ["Polity", "Economy", "Art"], { Polity: 300 }, dates);
    expect(grid.rows.map((row) => row.label)).toEqual(["Polity", "Economy", "Old"]);
    expect(grid.rows[0]).toMatchObject({ seconds: [3600, 10800], total: 14400, targetSeconds: 18000 });
    expect(grid.dayTotals).toEqual([7200, 14400]);
    expect(grid.fullSeconds).toBe(10800);
  });

  it("never lets a short session fill its tile, and keeps planned subjects at zero", () => {
    const grid = core.getWeekGrid([study("Polity", dates[0], 0.5)], ["Polity", "CSAT"], { CSAT: 60 }, dates);
    expect(grid.fullSeconds).toBe(7200);
    expect(grid.rows.map((row) => row.total)).toEqual([1800, 0]);
  });
});

describe("Which paper a mock belongs to", () => {
  const input = { title: "Full mock", date: "2027-01-20", score: 70, maxScore: 200, cutoff: 90 };

  it("keeps GS and CSAT apart, and gives CSAT its fixed pass mark", () => {
    expect(core.createMockTestRecord(input).mockTest).toMatchObject({ paper: "gs", cutoff: 90 });
    const csat = core.createMockTestRecord({ ...input, paper: "csat" }).mockTest;
    expect(csat).toMatchObject({ paper: "csat", cutoff: 66 });
    expect(core.updateMockTestRecord(csat, { ...input, paper: "gs" }).mockTest).toMatchObject({ paper: "gs", cutoff: 90 });
  });

  it("reads the paper of an older mock from its name", () => {
    const old = { ...input, id: "m1", createdAt: 1 };
    expect(core.normalizeMockTestRecord(old).mockTest.paper).toBe("gs");
    expect(core.normalizeMockTestRecord({ ...old, title: "Vision CSAT 3" }).mockTest.paper).toBe("csat");
  });
});

describe("Mocks on the syllabus map", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const now = new Date(2027, 0, 20, 18).getTime();
  const topics = core.applyExamPackTopics([], examPacks.getExamPackById("upsc"), now).topics;
  const at = (daysAgo) => ({
    createdAt: now - daysAgo * DAY,
    date: core.getLocalDateString(new Date(now - daysAgo * DAY)),
  });
  const study = (topic, daysAgo) => ({ topicId: topic.id, durationSeconds: 1800, ...at(daysAgo) });
  const mock = (ids, daysAgo) => ({ weakTopicIds: ids, ...at(daysAgo) });
  const memoryOf = (topic, sessions, mocks, time = now) =>
    core
      .buildSyllabusMap(topics, sessions, time, mocks)
      .groups.flatMap((group) => group.tiles)
      .find((tile) => tile.topic.id === topic.id).memory;

  it("dims a topic answered wrong until it is studied again", () => {
    const topic = topics[0];
    const before = memoryOf(topic, [study(topic, 2)], []);
    const wrong = memoryOf(topic, [study(topic, 2)], [mock([topic.id], 1)]);
    expect(before).toMatchObject({ state: "fresh", missed: false });
    expect(wrong).toMatchObject({ state: "fading", missed: true });
    expect(wrong.strength).toBeLessThan(before.strength);
    expect(memoryOf(topic, [study(topic, 2), study(topic, 0)], [mock([topic.id], 1)])).toMatchObject({
      state: "fresh",
      missed: false,
    });
    expect(memoryOf(topics[1], [study(topics[1], 2)], [mock([topic.id], 1)]).missed).toBe(false);
  });

  it("makes a missed topic fade sooner after it is studied again", () => {
    const topic = topics[0];
    const sessions = [study(topic, 10), study(topic, 5), study(topic, 0)];
    expect(memoryOf(topic, sessions, []).freshDays).toBe(16);
    expect(memoryOf(topic, sessions, [mock([topic.id], 1)]).freshDays).toBe(7);
  });

  it("suggests wrong topics first, studied or not, and ignores later mocks", () => {
    const missedNew = topics[topics.length - 1];
    const map = core.buildSyllabusMap(topics, [study(topics[0], 1)], now, [mock([topics[0].id, missedNew.id], 0)]);
    const picks = core.pickNextTopics(map, 3).map((tile) => tile.topic.id);
    expect(picks.slice(0, 2)).toEqual([topics[0].id, missedNew.id]);
    expect(memoryOf(missedNew, [], [mock([missedNew.id], 0)]).state).toBe("new");
    expect(memoryOf(topics[0], [study(topics[0], 2)], [mock([topics[0].id], 0)], now - DAY).missed).toBe(false);
  });

  it("keeps wrong topics when a mock is saved, edited and restored", () => {
    const input = { title: "Mock", date: "2027-01-20", score: 90, maxScore: 200, weakTopicIds: ["a", "a", " b ", 4, ""] };
    const created = core.createMockTestRecord(input, { nowMs: now }).mockTest;
    expect(created.weakTopicIds).toEqual(["a", "b"]);
    expect(core.updateMockTestRecord(created, { ...input, weakTopicIds: ["c"] }).mockTest.weakTopicIds).toEqual(["c"]);
    expect(core.normalizeMockTestRecord(JSON.parse(JSON.stringify(created))).mockTest).toEqual(created);
    const { weakTopicIds, ...old } = created;
    expect(core.normalizeMockTestRecord(old).mockTest.weakTopicIds).toEqual([]);
  });
});

describe("Clock size", () => {
  it("accepts 70 to 140 percent and falls back to the normal size", () => {
    expect([70, "85", 140].map(core.normalizeClockScale)).toEqual([70, 85, 140]);
    expect([null, undefined, 50, 200, "big"].map(core.normalizeClockScale)).toEqual([100, 100, 100, 100, 100]);
  });
});

describe("Saved Pomodoro run", () => {
  const steps = core.buildSequencePreset("25-5-4", "Polity");
  const running = core.createRunningSession("Polity", 1000, "learn", {
    timerMode: "countdown",
    targetDurationMs: 25 * 60 * 1000,
  });

  it("is only restored when its current step is really on", () => {
    expect(core.matchSequenceRun({ steps, currentIndex: 0 }, running, null).currentIndex).toBe(0);
    expect(core.matchSequenceRun({ steps, currentIndex: 1 }, running, null)).toBeNull();
    expect(core.matchSequenceRun({ steps, currentIndex: 0 }, null, null)).toBeNull();
    expect(core.matchSequenceRun({ steps, currentIndex: 99 }, running, null)).toBeNull();
    expect(core.matchSequenceRun("broken", running, null)).toBeNull();
  });

  it("knows when a round ended, even if nobody was looking, and counts pauses", () => {
    const end = 1000 + 25 * 60 * 1000;
    expect(core.getCountdownEndMs(running, end + 5_000_000)).toBe(end);
    expect(core.getCountdownEndMs(running, end - 10)).toBe(end - 10);
    const resumed = core.resumePausedSession(core.pauseRunningSession(running, 61_000), 500_000);
    expect(core.getCountdownEndMs(resumed, 9e9)).toBe(500_000 + 24 * 60 * 1000);
  });

  it("gives one session the same id in every tab", () => {
    const now = running.startedAt + 60_000;
    expect(core.computeFinishOutcome(running, now).savedSession.id).toBe(
      core.computeFinishOutcome(running, now).savedSession.id
    );
  });
});

describe("Share image content", () => {
  const referenceDate = new Date(2026, 11, 29, 18, 0, 0);
  const session = (date, label, minutes, topicId) => ({ id: date + label + minutes, date, label, durationSeconds: minutes * 60, topicId, createdAt: 1 });
  const options = {
    sessions: [
      session("2026-12-29", "Polity", 50, "t1"),
      session("2026-12-29", "Polity", 40, "t1"),
      session("2026-12-29", "Economy", 100, "t2"),
      session("2026-12-23", "Polity", 60),
      session("2026-12-22", "History", 600),
    ],
    topics: [{ id: "t1", name: "Courts & Writs" }, { id: "t2", name: "Inflation & Jobs" }],
    exam: { name: "UPSC Prelims", date: "2027-05-23" },
    doneMinutes: 1900,
    neededMinutes: 24360,
    referenceDate,
  };

  it("says how long and what was studied today", () => {
    const card = core.buildShareCard({ ...options, scope: "today" });
    expect(card.totalText).toBe("3h 10m");
    expect(card.caption).toBe("studied today for UPSC Prelims");
    expect(card.dateText).toBe("29 Dec 2026");
    expect(card.rows).toEqual([
      { label: "Economy", seconds: 6000, topics: ["Inflation & Jobs"] },
      { label: "Polity", seconds: 5400, topics: ["Courts & Writs"] },
    ]);
    expect(card.days).toEqual([]);
    expect(card.footer).toBe("145 days to go, 7.7% of the syllabus covered");
  });

  it("covers exactly the last 7 days, and every day adds up", () => {
    const card = core.buildShareCard({ ...options, scope: "week" });
    expect(card.totalText).toBe("4h 10m");
    expect(card.caption).toBe("studied in 7 days for UPSC Prelims");
    expect(card.dateText).toBe("23 Dec to 29 Dec 2026");
    expect(card.days).toHaveLength(7);
    expect(card.days.reduce((sum, day) => sum + day.seconds, 0)).toBe(card.totalSeconds);
    expect(card.days[6].parts.map((part) => part.label)).toEqual(["Polity", "Economy"]);
  });

  it("works without an exam or topics, and drops an exam that has passed", () => {
    const plain = core.buildShareCard({ ...options, exam: null, topics: [], doneMinutes: 0, scope: "today" });
    expect(plain.caption).toBe("studied today");
    expect(plain.footer).toBe("");
    const passed = core.buildShareCard({ ...options, exam: { name: "UPSC Prelims", date: "2026-05-24" }, scope: "today" });
    expect(passed.caption).toBe("studied today");
  });
});

describe("Planner", () => {
  const now = new Date(2027, 0, 20, 9).getTime(); // A Wednesday
  const today = "2027-01-20";
  const topics = core.applyExamPackTopics([], examPacks.getExamPackById("upsc"), now).topics;
  const labels = [...new Set(topics.map((topic) => topic.subject))];
  const item = (extra) => ({ id: "p1", date: today, subject: "Polity", topicId: null, minutes: 60, ...extra });
  const session = (minutes, extra) => ({ label: "Polity", topicId: null, date: today, createdAt: now, durationSeconds: minutes * 60, ...extra });
  const add = (...items) => core.normalizePlanner({ items }).items;

  it("cleans saved plans and drops broken items", () => {
    const planner = core.normalizePlanner({
      items: [item(), item({ date: "2027-02-31" }), item({ subject: " " }), item({ id: "p2", minutes: 9999, time: "25:00", repeat: "hourly" }), null],
      reminder: { on: true, time: "nine" },
    });
    expect(planner.items.map((entry) => entry.id)).toEqual(["p1", "p2"]);
    expect(planner.items[1]).toMatchObject({ minutes: 60, time: "", repeat: "none", until: null });
    expect(planner.reminder).toEqual({ on: true, time: "19:00" });
    expect(core.normalizePlanner(undefined).items).toEqual([]);
  });

  it("repeats daily and weekly, and ends on the day it is removed", () => {
    const daily = add(item({ repeat: "daily" }));
    const weekly = add(item({ repeat: "weekly" }))[0];
    expect(core.isPlannedOn(daily[0], "2027-01-19")).toBe(false);
    expect(core.isPlannedOn(daily[0], "2027-03-28")).toBe(true);
    expect(core.isPlannedOn(weekly, "2027-01-27")).toBe(true);
    expect(core.isPlannedOn(weekly, "2027-01-28")).toBe(false);

    const ended = core.removePlanItem(daily, "p1", "2027-01-23");
    expect(core.isPlannedOn(ended[0], "2027-01-22")).toBe(true);
    expect(core.isPlannedOn(ended[0], "2027-01-23")).toBe(false);
    expect(core.removePlanItem(daily, "p1", today)).toEqual([]);
    expect(core.removePlanItem(add(item()), "p1", today)).toEqual([]);
  });

  it("counts study once: topic sessions go to their topic, the rest to the subject", () => {
    const items = add(item(), item({ id: "p2", topicId: "t1", minutes: 50 }), item({ id: "p3", minutes: 30 }));
    const plan = core.getDayPlan(items, today, [
      session(45, { topicId: "t1" }),
      session(70, { topicId: "other" }),
      session(500, { date: "2027-01-19" }),
    ]);
    const byId = Object.fromEntries(plan.map((entry) => [entry.id, entry]));
    expect(byId.p2).toMatchObject({ doneMinutes: 45, isDone: true });
    expect(byId.p1).toMatchObject({ doneMinutes: 60, isDone: true });
    expect(byId.p3).toMatchObject({ doneMinutes: 10, isDone: false });
  });

  it("orders a day by time and finds what was left undone", () => {
    const items = add(item(), item({ id: "p2", time: "18:00" }), item({ id: "p3", time: "07:00" }));
    expect(core.getDayPlan(items, today, []).map((entry) => entry.id)).toEqual(["p3", "p2", "p1"]);
    const past = add(item({ date: "2027-01-18" }), item({ id: "p2", date: "2027-01-01" }), item({ id: "p3", date: "2027-01-19", repeat: "daily" }));
    expect(core.getUnfinishedPlan(past, [], today).map((entry) => entry.id)).toEqual(["p1"]);
    expect(core.getUnfinishedPlan(past, [session(60, { date: "2027-01-18" })], today)).toEqual([]);
  });

  it("fills a week from the weekly hours without going over the daily goal or changing the plan", () => {
    const own = add(item({ topicId: topics[0].id, minutes: 120 }));
    const options = { items: own, topics, sessions: [], mockTests: [], labels, labelTargets: { Polity: 600, Economy: 300 }, goalMinutes: 240, nowMs: now };
    const items = core.fillPlanWeek(options);
    expect(items[0]).toEqual(own[0]);
    expect(new Set(items.map((entry) => entry.subject))).toEqual(new Set(["Polity", "Economy"]));
    const total = { Polity: 0, Economy: 0 };
    for (let day = 0; day < 7; day += 1) {
      const plan = core.getDayPlan(items, core.addLocalDays(today, day), []);
      expect(plan.reduce((sum, entry) => sum + entry.minutes, 0)).toBeLessThanOrEqual(240);
      plan.forEach((entry) => {
        total[entry.subject] += entry.minutes;
      });
    }
    expect(total.Polity).toBeLessThanOrEqual(600);
    expect(total.Economy).toBeLessThanOrEqual(300);
    expect(total.Polity + total.Economy).toBeGreaterThan(780);
    // Late in the evening nothing more is squeezed into today.
    const late = core.fillPlanWeek({ ...options, items: [], nowMs: new Date(2027, 0, 20, 22, 45).getTime() });
    expect(late.some((entry) => entry.date === today)).toBe(false);
    // With no weekly hours set, every subject gets a share.
    const even = core.fillPlanWeek({ ...options, items: [], labelTargets: {} });
    expect(new Set(even.map((entry) => entry.subject)).size).toBe(labels.length);
  });

  it("plans two or three subjects a day, all of them over the week, and days of the same length", () => {
    const pack = examPacks.getExamPackById("upsc");
    [120, 180, 240, 360, 480, 600].forEach((goalMinutes) => {
      const items = core.fillPlanWeek({
        items: [],
        topics,
        sessions: [],
        mockTests: [],
        labels: pack.subjects,
        labelTargets: core.scaleLabelTargets(pack.labelTargets, goalMinutes * 7),
        goalMinutes,
        hasNews: true,
        nowMs: new Date(2027, 0, 20, 7).getTime(),
      });
      const lengths = [];
      for (let day = 0; day < 7; day += 1) {
        const plan = core.getDayPlan(items, core.addLocalDays(today, day), []);
        const count = new Set(plan.map((entry) => entry.subject)).size;
        expect(count).toBeGreaterThanOrEqual(2);
        expect(count).toBeLessThanOrEqual(goalMinutes === 120 ? 2 : 3);
        lengths.push(plan.reduce((sum, entry) => sum + entry.minutes, 0));
      }
      expect(Math.max(...lengths)).toBeLessThanOrEqual(goalMinutes);
      expect(Math.min(...lengths)).toBeGreaterThanOrEqual(goalMinutes / 2);
      expect(new Set(items.map((entry) => entry.subject)).size).toBe(pack.subjects.length - 1);
    });
  });

  it("scales the weekly hours to the daily goal and keeps their proportions", () => {
    const pack = examPacks.getExamPackById("upsc");
    const sum = (targets) => Object.values(targets).reduce((total, minutes) => total + minutes, 0);
    [120, 180, 360, 480, 600].forEach((goal) => {
      const scaled = core.scaleLabelTargets(pack.labelTargets, goal * 7);
      expect(sum(scaled)).toBe(goal * 7);
      expect(scaled.Polity).toBeGreaterThan(scaled.CSAT);
    });
    expect(core.scaleLabelTargets({}, 840)).toEqual({});
  });

  it("remembers newspaper days once each and joins them from a backup", () => {
    const news = core.toggleNewsDay({ on: true, days: [] }, today);
    expect(news.days).toEqual([today]);
    expect(core.toggleNewsDay(news, today).days).toEqual([]);
    const planner = core.normalizePlanner({ news: { on: false, days: [today, today, "soon"] }, isGoalSet: true });
    expect(planner).toMatchObject({ news: { on: false, days: [today] }, isGoalSet: true, backupAskedAt: 0 });
    expect(core.normalizePlanner(null)).toMatchObject({ news: { on: true, days: [] }, isGoalSet: false });
  });

  it("asks for a backup after a week of study, and again a week after the last one", () => {
    const DAY = 24 * 60 * 60 * 1000;
    const due = (daysAgo, extra) => core.isBackupDue({ sessions: [{ createdAt: now - daysAgo * DAY }], nowMs: now, ...extra });
    expect(core.isBackupDue({ sessions: [], nowMs: now })).toBe(false);
    expect(due(6)).toBe(false);
    expect(due(7)).toBe(true);
    expect(due(30, { lastBackupAt: new Date(now - 2 * DAY).toISOString() })).toBe(false);
    expect(due(30, { lastBackupAt: new Date(now - 8 * DAY).toISOString() })).toBe(true);
    expect(due(30, { askedAt: now - DAY })).toBe(false);
  });

  it("offers planned work first and keeps up to half the places for revision", () => {
    expect(core.getUpNext(["a", "b", "c", "d"], ["x", "y", "z"], 4)).toEqual(["a", "b", "x", "y"]);
    expect(core.getUpNext(["a", "b", "c", "d", "e"], ["x"], 4)).toEqual(["a", "b", "c", "x"]);
    expect(core.getUpNext(["a"], ["x", "y", "z"], 4)).toEqual(["a", "x", "y", "z"]);
    expect(core.getUpNext(["a", "b"], ["x"], 2)).toEqual(["a", "x"]);
    expect(core.getUpNext([], [], 2)).toEqual([]);
  });

  it("reminds once, at the right time, and not hours later", () => {
    const planner = core.normalizePlanner({ items: [item({ time: "10:00" })], reminder: { on: true, time: "19:00" } });
    const at = (hour, minute, extra) =>
      core.getDueReminder({
        planner: { ...planner, ...extra },
        sessions: [],
        revisionNames: [],
        getName: (entry) => entry.subject,
        nowMs: new Date(2027, 0, 20, hour, minute).getTime(),
      });
    expect(at(9, 59)).toBe(null);
    expect(at(10, 1).text).toBe("Planned for now: Polity");
    expect(at(10, 2, { remindedAt: new Date(2027, 0, 20, 10, 1).getTime() })).toBe(null);
    expect(at(14, 0)).toBe(null);
    expect(at(19, 0).text).toBe("Still planned for today: Polity");
    expect(at(19, 0, { reminder: { on: false, time: "19:00" } })).toBe(null);
  });

  it("survives a backup, and an import keeps the plan already here", () => {
    const base = { goalMinutes: 60, labels: ["Polity"], sessions: [] };
    const backup = core.buildBackupPayload({ ...base, planner: { items: [item()] } });
    const checked = core.validateAndMigrateBackup(JSON.parse(JSON.stringify(backup)));
    expect(checked.data.planner.items).toHaveLength(1);
    const mine = { items: [item({ minutes: 90 }), item({ id: "p9" })], reminder: { on: true, time: "06:00" } };
    const merged = core.mergeImportedBackup({ ...base, planner: mine }, checked).planner;
    expect(merged.items.map((entry) => entry.id)).toEqual(["p1", "p9"]);
    expect(merged.items[0].minutes).toBe(90);
    expect(merged.reminder).toEqual({ on: true, time: "06:00" });
    // A backup from before the planner changes nothing.
    delete backup.planner;
    const old = core.validateAndMigrateBackup(JSON.parse(JSON.stringify(backup)));
    expect(core.mergeImportedBackup({ ...base, planner: mine }, old).planner.items).toHaveLength(2);
  });

  it("drops the unused starter subject when a backup is restored on a new install", () => {
    const backup = core.validateAndMigrateBackup(
      core.buildBackupPayload({ goalMinutes: 60, labels: ["Polity", "Economy"], sessions: [] })
    );
    const fresh = { labels: ["General"], sessions: [], topics: [], revisionQueue: [], labelTargets: {} };
    const labelsAfter = (extra) => core.mergeImportedBackup({ ...fresh, ...extra }, backup).labels;
    expect(labelsAfter()).toEqual(["Polity", "Economy"]);
    // Anything already using it keeps it.
    const kept = ["General", "Polity", "Economy"];
    expect(labelsAfter({ sessions: [session(20, { id: "s1", label: "General" })] })).toEqual(kept);
    expect(labelsAfter({ activeSession: { label: "General" } })).toEqual(kept);
    expect(labelsAfter({ labelTargets: { General: 60 } })).toEqual(kept);
    expect(labelsAfter({ planner: { items: [item({ subject: "General" })] } })).toEqual(kept);
    expect(labelsAfter({ labels: ["History"] })).toEqual(["History", "Polity", "Economy"]);
  });

  it("restores onto a map that was already started without doubling any topic", () => {
    const pack = examPacks.getExamPackById("upsc");
    const start = (at) => core.applyExamPackTopics([], pack, at).topics;
    const old = start(now - 9e8).map((topic, index) =>
      index === 1 ? { ...topic, status: "covered", updatedAt: now - 8e8 } : topic
    );
    old.push(core.normalizeTopic({ id: "own", subject: "Polity", name: "Local laws" }, now - 8e8));
    const idOf = (list, index) => list[index].id;
    const checked = core.validateAndMigrateBackup(
      JSON.parse(
        JSON.stringify(
          core.buildBackupPayload({
            goalMinutes: 60,
            labels,
            sessions: [session(60, { id: "old-1", topicId: idOf(old, 0) })],
            topics: old,
            planner: { items: [item({ topicId: idOf(old, 2) })] },
            mockTests: [{ id: "m1", date: today, title: "Test", score: 80, maxScore: 200, weakTopicIds: [idOf(old, 0)] }],
          })
        )
      )
    );
    expect(checked.valid).toBe(true);

    // Only started: the backup takes over as it is.
    const fresh = { labels, sessions: [], topics: start(now), labelTargets: { Polity: 60 } };
    const taken = core.mergeImportedBackup(fresh, checked);
    expect(taken.topics.map((topic) => topic.id)).toEqual(old.map((topic) => topic.id));

    // Already studied here: topics are joined, and both histories stay.
    const here = start(now);
    here[3] = { ...here[3], status: "proficient", updatedAt: now };
    const used = {
      labels,
      topics: here,
      sessions: [session(30, { id: "new-1", topicId: idOf(here, 0) })],
      planner: { items: [item({ id: "p2", topicId: idOf(here, 2) })] },
    };
    const merged = core.mergeImportedBackup(used, checked);
    expect(merged.topics).toHaveLength(pack.topics.length + 1);
    expect(new Set(merged.topics.map((topic) => topic.id)).size).toBe(merged.topics.length);
    expect(merged.sessions.map((entry) => entry.topicId)).toEqual([idOf(here, 0), idOf(here, 0)]);
    expect(core.getTopicMemory(merged.topics[0], merged.sessions, now).studiedMinutes).toBe(90);
    expect(merged.planner.items.map((entry) => entry.topicId)).toEqual([idOf(here, 2), idOf(here, 2)]);
    expect(merged.mockTests[0].weakTopicIds).toEqual([idOf(here, 0)]);
    expect(merged.topics[1]).toMatchObject({ id: idOf(here, 1), status: "covered" });
    expect(merged.topics[3].status).toBe("proficient");

    // Restoring the same file again changes nothing, and the backup itself is not altered.
    const again = core.mergeImportedBackup(merged, checked);
    expect(again.topics).toEqual(merged.topics);
    expect(again.sessions).toEqual(merged.sessions);
    expect(checked.data.sessions[0].topicId).toBe(idOf(old, 0));
  });

  it("shows subjects without topics on the map, in the student's order", () => {
    const map = core.buildSyllabusMap(topics, [], now, [], ["Sociology", "Economy", "Polity"]);
    expect(map.groups.slice(0, 3).map((group) => group.subject)).toEqual(["Sociology", "Economy", "Polity"]);
    expect(map.groups[0].tiles).toEqual([]);
    expect(map.total).toBe(topics.length);
  });
});
