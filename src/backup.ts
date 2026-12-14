import { SYNC_ENTITY_TABLES } from "./db";

export type BackupTable = Exclude<(typeof SYNC_ENTITY_TABLES)[number], "profiles">;
export const BACKUP_TABLES = SYNC_ENTITY_TABLES.filter(
  (table): table is BackupTable => table !== "profiles",
);
export const BACKUP_VERSION = 2;

type Row = Record<string, unknown> & { id: string };
export type BackupData = Partial<Record<BackupTable, Row[]>>;

export interface BackupFile {
  app: "productivity";
  version: number;
  exportedAt: string;
  data: BackupData;
}

/** Keys used by the first export format (before v2). */
const LEGACY_KEYS: Record<string, BackupTable> = {
  goals: "projects",
  finances: "financialTransactions",
  progressSnapshots: "areaProgressSnapshots",
};

export function buildBackup(data: BackupData, exportedAt = new Date().toISOString()): BackupFile {
  return { app: "productivity", version: BACKUP_VERSION, exportedAt, data };
}

function validRows(value: unknown): Row[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (row): row is Row =>
      typeof row === "object" &&
      row !== null &&
      !Array.isArray(row) &&
      typeof (row as { id?: unknown }).id === "string" &&
      Boolean((row as { id: string }).id),
  );
}

export class BackupError extends Error {}

/** Reads a backup (current or first format). Unknown keys and malformed rows are ignored. */
export function parseBackup(text: string): { data: BackupData; exportedAt?: string; skipped: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError("invalid-json");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    throw new BackupError("invalid-format");
  const root = parsed as Record<string, unknown>;
  const source =
    root.app === "productivity" && typeof root.data === "object" && root.data !== null
      ? (root.data as Record<string, unknown>)
      : root;
  const data: BackupData = {};
  let skipped = 0;
  for (const [key, value] of Object.entries(source)) {
    const table = (BACKUP_TABLES as string[]).includes(key)
      ? (key as BackupTable)
      : LEGACY_KEYS[key];
    if (!table || !Array.isArray(value)) continue;
    const rows = validRows(value);
    skipped += value.length - rows.length;
    data[table] = [...(data[table] ?? []), ...rows];
  }
  if (!Object.values(data).some((rows) => rows?.length))
    throw new BackupError("empty");
  return {
    data,
    exportedAt: typeof root.exportedAt === "string" ? root.exportedAt : undefined,
    skipped,
  };
}

export interface ImportPlanRow {
  table: BackupTable;
  added: number;
  updated: number;
}

/** Proposal shown before importing: how many records are new and how many replace existing ones. */
export function planImport(
  data: BackupData,
  existingIds: Partial<Record<BackupTable, Set<string>>>,
): ImportPlanRow[] {
  return BACKUP_TABLES.flatMap((table) => {
    const rows = data[table];
    if (!rows?.length) return [];
    const existing = existingIds[table] ?? new Set<string>();
    const ids = new Set(rows.map((row) => row.id));
    const updated = [...ids].filter((id) => existing.has(id)).length;
    return [{ table, added: ids.size - updated, updated }];
  });
}
