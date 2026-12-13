import { createClient, type Session } from "@supabase/supabase-js";
import {
  db,
  isLocallyDirty,
  switchLocalDatabase,
  SYNC_ENTITY_TABLES,
  withoutSyncHooks,
} from "./db";
import { migrationKey, type SyncStatus } from "./sync";
import {
  countPending,
  pullRemote,
  pushPending,
  type RemoteRow,
  type RemoteStore,
} from "./syncEngine";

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
  storageScope: db.name,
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
    // Local-only mode is valid: keep data in the signed-out base, no error.
    const storageScope = await switchLocalDatabase(undefined);
    publish({
      status: navigator.onLine ? "synced" : "offline",
      initialized: true,
      hydrated: true,
      storageScope,
    });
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
  const ownerId = state.session.user.id;
  const remote = remoteStore();
  try {
    const joiningExistingRemote = await migrateLocalOnce(ownerId, remote);
    await pullRemote(db, remote, ownerId);
    if (joiningExistingRemote) await removeUntrackedLocalRecords();
    await pushPending(db, remote, ownerId);
    await pullRemote(db, remote, ownerId);
    const pending = await countPending(db);
    publish({ status: pending ? "pending" : "synced", pending, hydrated: true });
  } catch (error) {
    const pending = await countPending(db);
    publish({
      status: "error",
      pending,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

const PAGE_SIZE = 1000;
/** Re-read a short window before the cursor: commits can land out of order. */
const CURSOR_OVERLAP_MS = 2 * 60_000;
let incrementalPullSupported = true;

function isMissingColumn(error: { code?: string; message?: string }) {
  return error.code === "42703" || /server_updated_at/.test(error.message ?? "");
}

/**
 * Supabase adapter. Pulls are paginated (PostgREST caps responses, usually at
 * 1000 rows) and incremental through `server_updated_at` when the column from
 * `docs/backend/supabase-v3-server-cursor.sql` exists; otherwise it falls back
 * to a paginated full read.
 */
function remoteStore(): RemoteStore {
  const client = supabase!;
  return {
    async upsert(rows) {
      const { error } = await client
        .from("productivity_records")
        .upsert(rows, { onConflict: "owner_id,entity_type,id" });
      if (error) throw error;
    },
    async fetchChanges(ownerId, since) {
      if (incrementalPullSupported) {
        const from = since
          ? new Date(Date.parse(since) - CURSOR_OVERLAP_MS).toISOString()
          : undefined;
        const rows: RemoteRow[] = [];
        let failed = false;
        for (let offset = 0; ; offset += PAGE_SIZE) {
          let query = client
            .from("productivity_records")
            .select("*")
            .eq("owner_id", ownerId);
          if (from) query = query.gte("server_updated_at", from);
          const { data, error } = await query
            .order("server_updated_at", { ascending: true })
            .order("entity_type", { ascending: true })
            .order("id", { ascending: true })
            .range(offset, offset + PAGE_SIZE - 1);
          if (error) {
            if (!isMissingColumn(error)) throw error;
            incrementalPullSupported = false;
            failed = true;
            break;
          }
          rows.push(...((data ?? []) as RemoteRow[]));
          if (!data || data.length < PAGE_SIZE) break;
        }
        if (!failed) {
          const cursor = rows.reduce<string | undefined>(
            (latest, row) =>
              row.server_updated_at &&
              (!latest || Date.parse(row.server_updated_at) > Date.parse(latest))
                ? row.server_updated_at
                : latest,
            since,
          );
          return { rows, cursor };
        }
      }
      const rows: RemoteRow[] = [];
      for (let offset = 0; ; offset += PAGE_SIZE) {
        const { data, error } = await client
          .from("productivity_records")
          .select("*")
          .eq("owner_id", ownerId)
          .order("entity_type", { ascending: true })
          .order("id", { ascending: true })
          .range(offset, offset + PAGE_SIZE - 1);
        if (error) throw error;
        rows.push(...((data ?? []) as RemoteRow[]));
        if (!data || data.length < PAGE_SIZE) break;
      }
      return { rows };
    },
  };
}

async function migrateLocalOnce(ownerId: string, remote: RemoteStore) {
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
  await pushPending(db, remote, ownerId);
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
        // A record whose sync entry is still being queued is a fresh local edit.
        if (!isLocallyDirty(key) && !(await db.syncRecords.get(key)))
          await table.delete(record.id);
      }
    }
  });
}

function subscribeRealtime() {
  realtimeCleanup?.();
  if (!supabase || !state.session) return;
  const channel = supabase
    .channel("productivity-private-sync")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "productivity_records",
        filter: `owner_id=eq.${state.session.user.id}`,
      },
      () => void synchronize(),
    )
    .subscribe();
  realtimeCleanup = () => {
    void supabase.removeChannel(channel);
  };
}
