import {
  isLocallyDirty,
  SYNC_ENTITY_TABLES,
  withoutSyncHooks,
  type ProductivityDatabase,
} from "./db";
import {
  remoteRecordId,
  resolveLastWriteWins,
  type LocalSyncRecord,
  type SyncRecord,
} from "./sync";

/** Row shape of `public.productivity_records`. */
export interface RemoteRow {
  owner_id: string;
  entity_type: string;
  id: string;
  payload: { id?: unknown } & Record<string, unknown>;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  server_updated_at?: string | null;
}

export interface RemoteChanges {
  rows: RemoteRow[];
  /** Server-side cursor for the next incremental pull, if supported. */
  cursor?: string;
}

/** Adapter over the remote store so the engine can be tested without Supabase. */
export interface RemoteStore {
  upsert(rows: RemoteRow[]): Promise<void>;
  fetchChanges(ownerId: string, since?: string): Promise<RemoteChanges>;
}

export const PUSH_BATCH_SIZE = 500;
/** Goal photos are heavy: a request also stops at about 2 MB of payload. */
export const PUSH_BATCH_CHARS = 2_000_000;

/** Splits the records by count and by size, keeping their order. */
export function pushBatches(records: LocalSyncRecord[]) {
  const batches: LocalSyncRecord[][] = [];
  let size = 0;
  for (const record of records) {
    const chars = JSON.stringify(record.payload)?.length ?? 0;
    const current = batches[batches.length - 1];
    if (
      !current ||
      current.length >= PUSH_BATCH_SIZE ||
      size + chars > PUSH_BATCH_CHARS
    ) {
      batches.push([record]);
      size = chars;
    } else {
      current.push(record);
      size += chars;
    }
  }
  return batches;
}

export function pullCursorKey(ownerId: string) {
  return `pull-cursor:${ownerId}`;
}

/**
 * Entity types known when the cursor was saved. An older version of the app
 * skips the types it doesn't know, so after updating it must read everything
 * once more instead of trusting its cursor.
 */
export function pullEntitiesKey(ownerId: string) {
  return `pull-entities:${ownerId}`;
}

/** Two snapshots describe the same local version of a record. */
export function sameVersion(a: SyncRecord, b: SyncRecord) {
  return (
    a.updatedAt === b.updatedAt &&
    (a.deletedAt ?? null) === (b.deletedAt ?? null) &&
    JSON.stringify(a.payload) === JSON.stringify(b.payload)
  );
}

/**
 * Decides whether a remote row replaces the local copy.
 *
 * - Without local changes the server is the source of truth, whatever the
 *   device clocks say (a device whose clock runs behind can no longer be
 *   ignored by the others).
 * - With unsent local changes there is a real conflict and the most recent
 *   edit wins (last-write-wins, deletions win ties).
 */
export function shouldApplyRemote(
  local: SyncRecord | undefined,
  remote: SyncRecord,
  locallyDirty = false,
) {
  if (locallyDirty) return false;
  if (!local) return true;
  if (local.syncStatus === "pending")
    return resolveLastWriteWins(local, remote) === remote;
  return !sameVersion(local, remote);
}

export function remoteRowToLocal(row: RemoteRow): LocalSyncRecord {
  const id = String(row.payload?.id ?? row.id);
  return {
    key: `${row.entity_type}:${id}`,
    entityType: row.entity_type,
    id,
    ownerId: row.owner_id,
    payload: row.payload,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? undefined,
    syncStatus: "synced",
  };
}

export async function countPending(database: ProductivityDatabase) {
  return database.syncRecords.where("syncStatus").equals("pending").count();
}

/**
 * Uploads pending records. Only the records that did not change while the
 * upload was in flight are marked as synced; a newer local edit stays
 * pending and is sent on the next run instead of being silently dropped.
 */
export async function pushPending(
  database: ProductivityDatabase,
  remote: RemoteStore,
  ownerId: string,
) {
  const pending = await database.syncRecords
    .where("syncStatus")
    .equals("pending")
    .filter((record) => !record.ownerId || record.ownerId === ownerId)
    .toArray();
  if (!pending.length) return 0;
  for (const batch of pushBatches(pending)) {
    await remote.upsert(
      batch.map((record) => ({
        owner_id: ownerId,
        entity_type: record.entityType,
        id: remoteRecordId(record.entityType, record.id),
        payload: record.payload as RemoteRow["payload"],
        created_at: record.createdAt,
        updated_at: record.updatedAt,
        deleted_at: record.deletedAt ?? null,
      })),
    );
    await database.transaction("rw", database.syncRecords, async () => {
      const current = await database.syncRecords.bulkGet(
        batch.map((record) => record.key),
      );
      const updates: LocalSyncRecord[] = [];
      batch.forEach((sent, index) => {
        const now = current[index];
        if (!now) return;
        const unchanged = now.syncStatus === "pending" && sameVersion(now, sent);
        updates.push({
          ...now,
          ownerId,
          syncStatus: unchanged ? "synced" : now.syncStatus,
        });
      });
      await database.syncRecords.bulkPut(updates);
    });
  }
  return pending.length;
}

/**
 * Downloads remote changes (incrementally when the server exposes a cursor)
 * and applies them in a single transaction.
 */
export async function pullRemote(
  database: ProductivityDatabase,
  remote: RemoteStore,
  ownerId: string,
) {
  const cursorKey = pullCursorKey(ownerId);
  const entitiesKey = pullEntitiesKey(ownerId);
  const entities = SYNC_ENTITY_TABLES.join(",");
  const sameEntities =
    (await database.syncMeta.get(entitiesKey))?.value === entities;
  const since = sameEntities
    ? (await database.syncMeta.get(cursorKey))?.value
    : undefined;
  const { rows, cursor } = await remote.fetchChanges(ownerId, since);

  const latest = new Map<string, LocalSyncRecord>();
  for (const row of rows) {
    if (!SYNC_ENTITY_TABLES.includes(row.entity_type as never)) continue;
    const record = remoteRowToLocal(row);
    const previous = latest.get(record.key);
    if (!previous || Date.parse(record.updatedAt) >= Date.parse(previous.updatedAt))
      latest.set(record.key, record);
  }
  const incoming = [...latest.values()];

  let applied = 0;
  await withoutSyncHooks(async () => {
    const locals = await database.syncRecords.bulkGet(
      incoming.map((record) => record.key),
    );
    const puts = new Map<string, unknown[]>();
    const deletes = new Map<string, string[]>();
    const records: LocalSyncRecord[] = [];
    incoming.forEach((record, index) => {
      if (!shouldApplyRemote(locals[index], record, isLocallyDirty(record.key)))
        return;
      if (record.deletedAt) {
        const list = deletes.get(record.entityType) ?? [];
        list.push(record.id);
        deletes.set(record.entityType, list);
      } else {
        const list = puts.get(record.entityType) ?? [];
        list.push(record.payload);
        puts.set(record.entityType, list);
      }
      records.push(record);
    });
    for (const [entityType, ids] of deletes)
      await database.table(entityType).bulkDelete(ids);
    for (const [entityType, payloads] of puts)
      await database.table(entityType).bulkPut(payloads);
    await database.syncRecords.bulkPut(records);
    if (cursor)
      await database.syncMeta.bulkPut([
        { key: cursorKey, value: cursor },
        { key: entitiesKey, value: entities },
      ]);
    applied = records.length;
  }, database);
  return applied;
}
