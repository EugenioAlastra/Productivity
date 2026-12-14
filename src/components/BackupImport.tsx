import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { db } from "../db";
import {
  BACKUP_TABLES,
  BackupError,
  type BackupData,
  type BackupTable,
  type ImportPlanRow,
  parseBackup,
  planImport,
} from "../backup";
import { formatDate } from "../app/format";
import type { Locale } from "../app/shared";
import { runWithUndo } from "../app/undo";
import { Modal } from "./ui";
import { showToast } from "./toast";
import { type CopyKey, tx, txf } from "../i18n/copy";

interface Proposal {
  data: BackupData;
  plan: ImportPlanRow[];
  exportedAt?: string;
  skipped: number;
}

async function applyImport(data: BackupData) {
  const tables = BACKUP_TABLES.filter((table) => data[table]?.length);
  const previous = new Map<BackupTable, { ids: string[]; rows: unknown[] }>();
  await db.transaction("rw", tables.map((table) => db.table(table)), async () => {
    for (const table of tables) {
      const rows = data[table] ?? [];
      const ids = rows.map((row) => row.id);
      const existing = (await db.table(table).bulkGet(ids)).filter(Boolean);
      previous.set(table, { ids, rows: existing });
      await db.table(table).bulkPut(rows);
    }
  });
  // Undo: remove what was added and put back what was replaced.
  return () =>
    db.transaction("rw", tables.map((table) => db.table(table)), async () => {
      for (const [table, { ids, rows }] of previous) {
        await db.table(table).bulkDelete(ids);
        if (rows.length) await db.table(table).bulkPut(rows);
      }
    });
}

/** Import from a backup file: shows a proposal first and changes nothing until confirmed. */
export function BackupImport({ locale }: { locale: Locale }) {
  const input = useRef<HTMLInputElement>(null);
  const [proposal, setProposal] = useState<Proposal>();
  const [error, setError] = useState<string>();
  const read = async (file: File) => {
    setError(undefined);
    try {
      const parsed = parseBackup(await file.text());
      const existing = Object.fromEntries(
        await Promise.all(
          BACKUP_TABLES.filter((table) => parsed.data[table]?.length).map(async (table) => [
            table,
            new Set((await db.table(table).toCollection().primaryKeys()).map(String)),
          ]),
        ),
      );
      setProposal({ ...parsed, plan: planImport(parsed.data, existing) });
    } catch (reason) {
      setError(
        tx(locale, reason instanceof BackupError && reason.message === "empty" ? "backupEmpty" : "backupInvalid"),
      );
    } finally {
      if (input.current) input.current.value = "";
    }
  };
  return (
    <>
      <button className="ghost" onClick={() => input.current?.click()}>
        <Upload />
        {tx(locale, "importBackup")}
      </button>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label={tx(locale, "importBackup")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void read(file);
        }}
      />
      {error && <small role="alert" className="form-error">{error}</small>}
      {proposal && (
        <Modal onClose={() => setProposal(undefined)}>
          <div className="import-proposal">
            <h2>{tx(locale, "importProposal")}</h2>
            <p className="dialog-help">
              {proposal.exportedAt
                ? txf(locale, "backupFrom", { date: formatDate(proposal.exportedAt.slice(0, 10), locale) })
                : tx(locale, "backupLegacy")}{" "}
              {tx(locale, "importMergeHelp")}
            </p>
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">{tx(locale, "dataType")}</th>
                  <th scope="col">{tx(locale, "newRecords")}</th>
                  <th scope="col">{tx(locale, "replacedRecords")}</th>
                </tr>
              </thead>
              <tbody>
                {proposal.plan.map((row) => (
                  <tr key={row.table}>
                    <th scope="row">{tx(locale, `table_${row.table}` as CopyKey)}</th>
                    <td>{row.added}</td>
                    <td>{row.updated}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {proposal.skipped > 0 && (
              <small>{txf(locale, "backupSkipped", { count: String(proposal.skipped) })}</small>
            )}
            <footer>
              <button type="button" className="ghost" autoFocus onClick={() => setProposal(undefined)}>
                {tx(locale, "cancel")}
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  const data = proposal.data;
                  setProposal(undefined);
                  void runWithUndo(locale, tx(locale, "backupImported"), () => applyImport(data)).catch(
                    () => showToast({ message: tx(locale, "backupInvalid") }),
                  );
                }}
              >
                {tx(locale, "importConfirm")}
              </button>
            </footer>
          </div>
        </Modal>
      )}
    </>
  );
}
