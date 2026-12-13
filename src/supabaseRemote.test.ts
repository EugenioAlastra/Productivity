import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { RemoteRow } from "./syncEngine";
import {
  createSupabaseRemoteStore,
  CURSOR_OVERLAP_MS,
  PAGE_SIZE,
} from "./supabaseRemote";

interface Query {
  filters: [string, string, unknown][];
  orders: string[];
  range?: [number, number];
}
type Responder = (query: Query) => { data: RemoteRow[] | null; error: { code?: string; message: string } | null };

/** Minimal stand-in for the PostgREST query builder used by the adapter. */
function fakeClient(respond: Responder) {
  const queries: Query[] = [];
  const upserts: unknown[][] = [];
  const client = {
    from() {
      const query: Query = { filters: [], orders: [] };
      const builder = {
        select: () => builder,
        eq: (column: string, value: unknown) => (query.filters.push(["eq", column, value]), builder),
        gte: (column: string, value: unknown) => (query.filters.push(["gte", column, value]), builder),
        order: (column: string) => (query.orders.push(column), builder),
        range: (from: number, to: number) => {
          query.range = [from, to];
          queries.push(query);
          return Promise.resolve(respond(query));
        },
        upsert: (rows: unknown[]) => {
          upserts.push(rows);
          return Promise.resolve({ error: null });
        },
      };
      return builder;
    },
  };
  return { client: client as unknown as SupabaseClient, queries, upserts };
}

function rows(count: number, start = 0, serverTime = "2026-12-01T10:00:00.000Z"): RemoteRow[] {
  return Array.from({ length: count }, (_, index) => ({
    owner_id: "owner",
    entity_type: "habitLogs",
    id: `r${start + index}`,
    payload: { id: `l${start + index}` },
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    deleted_at: null,
    server_updated_at: serverTime,
  }));
}

describe("Supabase remote adapter", () => {
  it("reads every page instead of stopping at the server row cap", async () => {
    const { client, queries } = fakeClient(({ range }) => {
      const [from] = range!;
      const total = PAGE_SIZE * 2 + 5;
      return { data: rows(Math.max(0, Math.min(PAGE_SIZE, total - from)), from), error: null };
    });
    const result = await createSupabaseRemoteStore(client).fetchChanges("owner");
    expect(result.rows).toHaveLength(PAGE_SIZE * 2 + 5);
    expect(queries.map((query) => query.range)).toEqual([
      [0, PAGE_SIZE - 1],
      [PAGE_SIZE, PAGE_SIZE * 2 - 1],
      [PAGE_SIZE * 2, PAGE_SIZE * 3 - 1],
    ]);
    expect(queries[0].filters).toContainEqual(["eq", "owner_id", "owner"]);
  });

  it("asks only for changes since the cursor, with a safety overlap", async () => {
    const { client, queries } = fakeClient(() => ({
      data: [
        ...rows(1, 0, "2026-12-02T10:00:00.000Z"),
        ...rows(1, 1, "2026-12-02T11:00:00.000Z"),
      ],
      error: null,
    }));
    const since = "2026-12-02T09:00:00.000Z";
    const result = await createSupabaseRemoteStore(client).fetchChanges("owner", since);
    const expectedFrom = new Date(Date.parse(since) - CURSOR_OVERLAP_MS).toISOString();
    expect(queries[0].filters).toContainEqual(["gte", "server_updated_at", expectedFrom]);
    expect(queries[0].orders[0]).toBe("server_updated_at");
    expect(result.cursor).toBe("2026-12-02T11:00:00.000Z");
  });

  it("keeps the previous cursor when nothing changed", async () => {
    const { client } = fakeClient(() => ({ data: [], error: null }));
    const result = await createSupabaseRemoteStore(client).fetchChanges(
      "owner",
      "2026-12-02T09:00:00.000Z",
    );
    expect(result).toEqual({ rows: [], cursor: "2026-12-02T09:00:00.000Z" });
  });

  it("falls back to a full read when the cursor column is not installed", async () => {
    const { client, queries } = fakeClient((query) =>
      query.orders.includes("server_updated_at")
        ? { data: null, error: { code: "42703", message: "column server_updated_at does not exist" } }
        : { data: rows(2), error: null },
    );
    const store = createSupabaseRemoteStore(client);
    const first = await store.fetchChanges("owner", "2026-12-02T09:00:00.000Z");
    expect(first.rows).toHaveLength(2);
    expect(first.cursor).toBeUndefined();
    await store.fetchChanges("owner");
    // After detecting the missing column it no longer tries the incremental query.
    expect(queries.filter((query) => query.orders.includes("server_updated_at"))).toHaveLength(1);
  });

  it("surfaces other server errors", async () => {
    const { client } = fakeClient(() => ({ data: null, error: { code: "42501", message: "permission denied" } }));
    await expect(createSupabaseRemoteStore(client).fetchChanges("owner")).rejects.toMatchObject({
      message: "permission denied",
    });
  });
});
