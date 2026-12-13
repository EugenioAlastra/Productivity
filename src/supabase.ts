import { createClient, type Session } from "@supabase/supabase-js";
import { db, switchLocalDatabase, SYNC_ENTITY_TABLES, withoutSyncHooks } from "./db";
import {
  migrationKey,
  remoteRecordId,
  resolveLastWriteWins,
  type LocalSyncRecord,
  type SyncRecord,
  type SyncStatus,
} from "./sync";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);
export const supabase = supabaseConfigured ? createClient(url!, key!) : undefined;

export interface SyncViewState {
  status: SyncStatus | "offline";
  pending: number;
  message?: string;
  session: Session | null;
  initialized: boolean;
  hydrated: boolean;
  storageScope: string;
}

let state: SyncViewState = {
  status: navigator.onLine ? "synced" : "offline",
  pending: 0,
  session: null,
  initialized: false,
  hydrated: false,
  storageScope: "signed-out",
};
let running: Promise<void> | undefined;
let periodic: ReturnType<typeof setInterval> | undefined;
let realtimeCleanup: (() => void) | undefined;
let initializedOnce = false;

export function currentSyncState() {
  return state;
}

function publish(patch: Partial<SyncViewState>) {
  state = { ...state, ...patch };
  window.dispatchEvent(new CustomEvent("productivity:sync-state", { detail: state }));
}

export async function initializeSync() {
  if (initializedOnce) return;
  initializedOnce = true;
  if (!supabase) {
    publish({ status: "error", message: "Supabase no está configurado." });
    return;
  }
  const { data } = await supabase.auth.getSession();
  const initialScope = await switchLocalDatabase(data.session?.user.id);
  publish({ session: data.session, initialized: true, storageScope: initialScope });
  supabase.auth.onAuthStateChange(async (_event, session) => {
    if (running) await running.catch(() => undefined);
    const storageScope = await switchLocalDatabase(session?.user.id);
    publish({
      session,
      hydrated: session ? false : true,
      storageScope,
      pending: 0,
    });
    if (session) {
      subscribeRealtime();
      void synchronize();
    } else realtimeCleanup?.();
  });
  const trigger = () => void synchronize();
  window.addEventListener("productivity:sync-request", trigger);
  window.addEventListener("online", trigger);
  window.addEventListener("offline", () => publish({ status: "offline" }));
  window.addEventListener("focus", trigger);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") trigger();
  });
  periodic ??= setInterval(trigger, 30_000);
  if (data.session) {
    subscribeRealtime();
    await synchronize();
  }
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error("Supabase no está configurado");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = (await supabase?.auth.signOut()) ?? {};
  if (error) throw error;
}

export function synchronize() {
  if (running) return running;
  running = synchronizeNow().finally(() => {
    running = undefined;
  });
  return running;
}

async function synchronizeNow() {
  if (!navigator.onLine) {
    publish({ status: "offline" });
    return;
  }
  if (!supabase || !state.session) return;
  publish({ status: "syncing", message: undefined });
  try {
    const joiningExistingRemote = await migrateLocalOnce(state.session.user.id);
    await pullRemote(state.session.user.id);
    if (joiningExistingRemote) await removeUntrackedLocalRecords();
    await pushPending(state.session.user.id);
    await pullRemote(state.session.user.id);
    const pending = await db.syncRecords.where("syncStatus").equals("pending").count();
    publish({ status: pending ? "pending" : "synced", pending, hydrated: true });
  } catch (error) {
    const pending = await db.syncRecords.where("syncStatus").equals("pending").count();
    publish({
      status: "error",
      pending,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

async function migrateLocalOnce(ownerId: string) {
  const key = migrationKey(ownerId, 8);
  const { data, error } = await supabase!
    .from("productivity_migrations")
    .select("migration_key")
    .eq("owner_id", ownerId)
    .eq("migration_key", key)
    .maybeSingle();
  if (error) throw error;
  if (data) return true;
  const timestamp = new Date().toISOString();
  for (const entityType of SYNC_ENTITY_TABLES) {
    const records = await db.table(entityType).toArray();
    for (const payload of records) {
      const recordKey = `${entityType}:${String(payload.id)}`;
      if (!(await db.syncRecords.get(recordKey)))
        await db.syncRecords.put({
          key: recordKey,
          entityType,
          id: String(payload.id),
          ownerId,
          payload,
          createdAt: payload.createdAt ?? timestamp,
          updatedAt: payload.updatedAt ?? payload.createdAt ?? timestamp,
          syncStatus: "pending",
        });
    }
  }
  await pushPending(ownerId);
  const { error: migrationError } = await supabase!
    .from("productivity_migrations")
    .insert({ owner_id: ownerId, migration_key: key });
  if (migrationError && migrationError.code !== "23505") throw migrationError;
  return false;
}

async function removeUntrackedLocalRecords() {
  await withoutSyncHooks(async () => {
    for (const entityType of SYNC_ENTITY_TABLES) {
      const table = db.table(entityType);
      const records = await table.toArray();
      for (const record of records) {
        const key = `${entityType}:${String(record.id)}`;
        if (!(await db.syncRecords.get(key))) await table.delete(record.id);
      }
    }
  });
}

async function pushPending(ownerId: string) {
  const pending = await db.syncRecords
    .where("syncStatus")
    .equals("pending")
    .filter((record) => !record.ownerId || record.ownerId === ownerId)
    .toArray();
  if (!pending.length) return;
  const rows = pending.map((record) => ({
    owner_id: ownerId,
    entity_type: record.entityType,
    id: remoteRecordId(record.entityType, record.id),
    payload: record.payload,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
    deleted_at: record.deletedAt ?? null,
  }));
  const { error } = await supabase!
    .from("productivity_records")
    .upsert(rows, { onConflict: "owner_id,entity_type,id" });
  if (error) throw error;
  await db.syncRecords.bulkPut(
    pending.map((record) => ({
      ...record,
      ownerId,
      syncStatus: "synced" as const,
    })),
  );
}

async function pullRemote(ownerId: string) {
  const { data, error } = await supabase!
    .from("productivity_records")
    .select("*")
    .eq("owner_id", ownerId);
  if (error) throw error;
  for (const row of data ?? []) {
    const remote: LocalSyncRecord = {
      key: `${row.entity_type}:${String(row.payload?.id ?? row.id)}`,
      entityType: row.entity_type,
      id: String(row.payload?.id ?? row.id),
      ownerId: row.owner_id,
      payload: row.payload,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      deletedAt: row.deleted_at ?? undefined,
      syncStatus: "synced",
    };
    const local = await db.syncRecords.get(remote.key);
    const winner = local
      ? resolveLastWriteWins(
          local as SyncRecord,
          remote as SyncRecord,
        )
      : remote;
    if (winner !== remote && local) continue;
    await applyRemote(remote);
  }
}

async function applyRemote(record: LocalSyncRecord) {
  if (!SYNC_ENTITY_TABLES.includes(record.entityType as never)) return;
  await withoutSyncHooks(async () => {
    const table = db.table(record.entityType);
    if (record.deletedAt) await table.delete(record.id);
    else await table.put(record.payload);
  });
  await db.syncRecords.put(record);
}

function subscribeRealtime() {
  realtimeCleanup?.();
  if (!supabase || !state.session) return;
  const channel = supabase
    .channel("productivity-private-sync")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "productivity_records" },
      () => void synchronize(),
    )
    .subscribe();
  realtimeCleanup = () => {
    void supabase.removeChannel(channel);
  };
}
