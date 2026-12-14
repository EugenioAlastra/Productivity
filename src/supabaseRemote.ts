import type { SupabaseClient } from "@supabase/supabase-js";
import type { RemoteRow, RemoteStore } from "./syncEngine";

export const PAGE_SIZE = 1000;
/** Re-read a short window before the cursor: commits can land out of order. */
export const CURSOR_OVERLAP_MS = 2 * 60_000;

function isMissingColumn(error: { code?: string; message?: string }) {
  return error.code === "42703" || /server_updated_at/.test(error.message ?? "");
}

/**
 * Supabase adapter. Pulls are paginated (PostgREST caps responses, usually at
 * 1000 rows) and incremental through `server_updated_at` when the column from
 * `docs/backend/supabase-v3-server-cursor.sql` exists; otherwise it falls back
 * to a paginated full read.
 */
export function createSupabaseRemoteStore(client: SupabaseClient): RemoteStore {
  let incrementalPullSupported = true;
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

