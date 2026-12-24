import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isLocallyDirty, ProductivityDatabase, syncQueueIdle } from "./db";
import { remoteRecordId, type SyncRecord } from "./sync";
import {
  PUSH_BATCH_CHARS,
  pullCursorKey,
  pullEntitiesKey,
  pullRemote,
  pushBatches,
  pushPending,
  shouldApplyRemote,
  type RemoteRow,
  type RemoteStore,
} from "./syncEngine";

const OWNER = "owner-a";

/** In-memory stand-in for `productivity_records` with a server clock. */
class FakeRemote implements RemoteStore {
  rows = new Map<string, RemoteRow>();
  clock = Date.parse("2026-12-01T00:00:00Z");
  upserts = 0;
  beforeUpsertResolves?: () => Promise<void>;
  supportsCursor = true;

  async upsert(rows: RemoteRow[]) {
    this.upserts += 1;
    for (const row of rows) this.write(row);
    await this.beforeUpsertResolves?.();
  }

  write(row: RemoteRow) {
    this.clock += 1000;
    this.rows.set(`${row.owner_id}:${row.entity_type}:${row.id}`, {
      ...row,
      server_updated_at: new Date(this.clock).toISOString(),
    });
  }

  async fetchChanges(ownerId: string, since?: string) {
    const rows = [...this.rows.values()].filter(
      (row) =>
        row.owner_id === ownerId &&
        (!this.supportsCursor ||
          !since ||
          Date.parse(row.server_updated_at!) >= Date.parse(since)),
    );
    if (!this.supportsCursor) return { rows };
    const cursor = rows.reduce<string | undefined>(
      (latest, row) =>
        !latest || row.server_updated_at! > latest ? row.server_updated_at! : latest,
      since,
    );
    return { rows, cursor };
  }

  /** Simulates another device editing a record. */
  remoteEdit(entityType: string, payload: { id: string } & Record<string, unknown>, updatedAt: string, deletedAt?: string) {
    this.write({
      owner_id: OWNER,
      entity_type: entityType,
      id: remoteRecordId(entityType, payload.id),
      payload,
      created_at: updatedAt,
      updated_at: updatedAt,
      deleted_at: deletedAt ?? null,
    });
  }
}

let database: ProductivityDatabase;
let counter = 0;

async function settleQueue() {
  // queueSyncRecord is deferred with setTimeout(0).
  await new Promise((resolve) => setTimeout(resolve, 0));
  await syncQueueIdle();
}

beforeEach(async () => {
  counter += 1;
  database = new ProductivityDatabase(`sync-engine-test-${counter}`);
  await database.open();
});

afterEach(async () => {
  database.close();
  await database.delete();
  vi.useRealTimers();
});

describe("shouldApplyRemote", () => {
  const base: SyncRecord = {
    id: "x",
    ownerId: OWNER,
    entityType: "habits",
    payload: { id: "x", name: "A" },
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
    syncStatus: "synced",
  };

  it("applies a remote change over a synced copy even if its clock is behind", () => {
    const remote = { ...base, payload: { id: "x", name: "B" }, updatedAt: "2026-12-01T09:00:00.000Z" };
    expect(shouldApplyRemote(base, remote)).toBe(true);
  });

  it("skips identical versions", () => {
    expect(shouldApplyRemote(base, { ...base })).toBe(false);
  });

  it("resolves real conflicts with last-write-wins", () => {
    const local = { ...base, syncStatus: "pending" as const, updatedAt: "2026-12-01T11:00:00.000Z" };
    const older = { ...base, payload: { id: "x", name: "B" }, updatedAt: "2026-12-01T10:30:00.000Z" };
    const newer = { ...base, payload: { id: "x", name: "C" }, updatedAt: "2026-12-01T12:00:00.000Z" };
    expect(shouldApplyRemote(local, older)).toBe(false);
    expect(shouldApplyRemote(local, newer)).toBe(true);
  });

  it("never overwrites an edit that is still being queued", () => {
    const newer = { ...base, updatedAt: "2026-12-02T00:00:00.000Z" };
    expect(shouldApplyRemote(undefined, newer, true)).toBe(false);
    expect(shouldApplyRemote(base, newer, true)).toBe(false);
  });
});

describe("pushPending", () => {
  it("uploads pending records and marks them synced", async () => {
    const remote = new FakeRemote();
    await database.habits.put({ id: "h1", name: "Leer" } as never);
    await settleQueue();
    expect(await pushPending(database, remote, OWNER)).toBe(1);
    const record = await database.syncRecords.get("habits:h1");
    expect(record?.syncStatus).toBe("synced");
    expect(record?.ownerId).toBe(OWNER);
    expect(remote.rows.size).toBe(1);
  });

  it("keeps an edit made during the upload pending instead of losing it", async () => {
    const remote = new FakeRemote();
    await database.habits.put({ id: "h1", name: "Leer" } as never);
    await settleQueue();
    remote.beforeUpsertResolves = async () => {
      remote.beforeUpsertResolves = undefined;
      await database.habits.put({ id: "h1", name: "Leer 30 minutos" } as never);
      await settleQueue();
    };
    await pushPending(database, remote, OWNER);
    const record = await database.syncRecords.get("habits:h1");
    expect(record?.syncStatus).toBe("pending");
    expect((record?.payload as { name: string }).name).toBe("Leer 30 minutos");

    await pushPending(database, remote, OWNER);
    const [row] = [...remote.rows.values()];
    expect(row.payload.name).toBe("Leer 30 minutos");
    expect((await database.syncRecords.get("habits:h1"))?.syncStatus).toBe("synced");
  });

  it("does not push records that belong to another account", async () => {
    const remote = new FakeRemote();
    await database.syncRecords.put({
      key: "habits:foreign",
      id: "foreign",
      entityType: "habits",
      ownerId: "owner-b",
      payload: { id: "foreign" },
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-01T00:00:00Z",
      syncStatus: "pending",
    });
    expect(await pushPending(database, remote, OWNER)).toBe(0);
    expect(remote.upserts).toBe(0);
  });

  it("uploads large queues in batches", async () => {
    const remote = new FakeRemote();
    await database.syncRecords.bulkPut(
      Array.from({ length: 1205 }, (_, index) => ({
        key: `habitLogs:l${index}`,
        id: `l${index}`,
        entityType: "habitLogs",
        ownerId: "",
        payload: { id: `l${index}` },
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
        syncStatus: "pending" as const,
      })),
    );
    expect(await pushPending(database, remote, OWNER)).toBe(1205);
    expect(remote.upserts).toBe(3);
    expect(await database.syncRecords.where("syncStatus").equals("pending").count()).toBe(0);
  });
});

describe("pullRemote", () => {
  it("applies remote records without queueing them again", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("habits", { id: "h1", name: "Correr" }, "2026-12-01T10:00:00.000Z");
    expect(await pullRemote(database, remote, OWNER)).toBe(1);
    await settleQueue();
    expect((await database.habits.get("h1"))?.name).toBe("Correr");
    expect((await database.syncRecords.get("habits:h1"))?.syncStatus).toBe("synced");
  });

  it("applies deletions", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("habits", { id: "h1", name: "Correr" }, "2026-12-01T10:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    remote.remoteEdit("habits", { id: "h1", name: "Correr" }, "2026-12-01T11:00:00.000Z", "2026-12-01T11:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    expect(await database.habits.get("h1")).toBeUndefined();
  });

  it("accepts edits from a device whose clock runs behind", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("habits", { id: "h1", name: "A" }, "2026-12-01T10:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    remote.remoteEdit("habits", { id: "h1", name: "B" }, "2026-12-01T09:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    expect((await database.habits.get("h1"))?.name).toBe("B");
  });

  it("keeps a newer pending local edit over an older remote one", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("habits", { id: "h1", name: "A" }, "2026-12-01T10:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-01T12:00:00.000Z"));
    await database.habits.put({ id: "h1", name: "Local" } as never);
    vi.useRealTimers();
    await settleQueue();
    remote.remoteEdit("habits", { id: "h1", name: "Remote" }, "2026-12-01T11:00:00.000Z");
    await pullRemote(database, remote, OWNER);
    expect((await database.habits.get("h1"))?.name).toBe("Local");
    expect((await database.syncRecords.get("habits:h1"))?.syncStatus).toBe("pending");
  });

  it("does not overwrite an edit whose sync entry is still queued", async () => {
    const remote = new FakeRemote();
    // Older than the local edit: whether the pull sees the edit as "dirty" or
    // already queued as pending, the local value must survive.
    remote.remoteEdit("habits", { id: "h1", name: "Remote" }, "2020-01-01T00:00:00.000Z");
    await database.habits.put({ id: "h1", name: "Local" } as never);
    expect(isLocallyDirty("habits:h1")).toBe(true);
    await pullRemote(database, remote, OWNER);
    expect((await database.habits.get("h1"))?.name).toBe("Local");
    await settleQueue();
    expect(isLocallyDirty("habits:h1")).toBe(false);
  });

  it("downloads only changes after the stored cursor", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("habits", { id: "h1", name: "A" }, "2026-12-01T10:00:00.000Z");
    remote.remoteEdit("habits", { id: "h2", name: "B" }, "2026-12-01T10:00:00.000Z");
    expect(await pullRemote(database, remote, OWNER)).toBe(2);
    const cursor = await database.syncMeta.get(pullCursorKey(OWNER));
    expect(cursor?.value).toBeDefined();
    const spy = vi.spyOn(remote, "fetchChanges");
    remote.remoteEdit("habits", { id: "h2", name: "B2" }, "2026-12-01T11:00:00.000Z");
    expect(await pullRemote(database, remote, OWNER)).toBe(1);
    expect(spy).toHaveBeenCalledWith(OWNER, cursor?.value);
    expect((await database.habits.get("h2"))?.name).toBe("B2");
  });

  it("reads everything again when the app learns new entity types", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("goalTasks", { id: "t1", name: "Paso" }, "2026-12-01T10:00:00.000Z");
    remote.remoteEdit("habits", { id: "h1", name: "A" }, "2026-12-01T10:00:00.000Z");
    // An older version skipped goalTasks but already moved its cursor forward.
    await database.syncMeta.put({ key: pullCursorKey(OWNER), value: "2026-12-02T00:00:00.000Z" });
    await database.syncMeta.put({ key: pullEntitiesKey(OWNER), value: "habits" });
    expect(await pullRemote(database, remote, OWNER)).toBe(2);
    expect((await database.goalTasks.get("t1"))?.name).toBe("Paso");
  });

  it("splits heavy uploads by size", () => {
    const record = (id: string) =>
      ({ id, payload: { dataUrl: "x".repeat(PUSH_BATCH_CHARS * 0.6) } }) as never;
    expect(pushBatches([record("1"), record("2"), record("3")])).toHaveLength(3);
    expect(pushBatches([{ id: "1", payload: {} }, { id: "2", payload: {} }] as never)).toHaveLength(1);
  });

  it("works without a server cursor (full read)", async () => {
    const remote = new FakeRemote();
    remote.supportsCursor = false;
    remote.remoteEdit("habits", { id: "h1", name: "A" }, "2026-12-01T10:00:00.000Z");
    expect(await pullRemote(database, remote, OWNER)).toBe(1);
    expect(await pullRemote(database, remote, OWNER)).toBe(0);
    expect(await database.syncMeta.get(pullCursorKey(OWNER))).toBeUndefined();
  });

  it("ignores entity types the app does not know", async () => {
    const remote = new FakeRemote();
    remote.remoteEdit("tasks", { id: "t1" }, "2026-12-01T10:00:00.000Z");
    expect(await pullRemote(database, remote, OWNER)).toBe(0);
  });
});
