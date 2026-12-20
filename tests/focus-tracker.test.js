import { describe, it, expect, beforeEach } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import core from "../core.js";
import storage from "../storage.js";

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
      elapsedBeforePauseMs: 0,
    });

    expect(core.getElapsedMilliseconds(running, startMs + 12_500)).toBe(12_500);
    // Negative clock skew clamps to 0 for the current run.
    expect(core.getElapsedMilliseconds(running, startMs - 5_000)).toBe(0);

    const paused = core.pauseRunningSession(running, startMs + 15_200);
    expect(paused).toEqual({
      label: "Coding",
      status: "paused",
      startedAt: null,
      elapsedBeforePauseMs: 15_200,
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
    expect(tenSeconds.savedSession.id).toMatch(UUID_V4_PATTERN);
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
    expect(firstInit.data.activeSession).toEqual(legacyActive);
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
  it("exports version 2 JSON preserving existing schema shape and UUIDs", () => {
    const payload = core.buildBackupPayload({
      goalMinutes: 75,
      labels: ["Coding", "Study"],
      sessions: [
        { date: "2026-12-20", label: "Coding", durationSeconds: 1800, createdAt: 1700000000000 },
      ],
      exportedAt: "2026-12-20T14:00:00.000Z",
    });

    expect(Object.keys(payload)).toEqual([
      "version",
      "exportedAt",
      "goalMinutes",
      "labels",
      "sessions",
    ]);
    expect(payload.version).toBe(2);
    expect(payload.exportedAt).toBe("2026-12-20T14:00:00.000Z");
    expect(payload.goalMinutes).toBe(75);
    expect(payload.labels).toEqual(["Coding", "Study"]);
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
