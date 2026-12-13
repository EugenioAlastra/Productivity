import { describe, expect, it } from "vitest";
import {
  migrationKey,
  pendingRecord,
  remoteRecordId,
  resolveLastWriteWins,
  tombstone,
} from "./sync";
import { localDatabaseName } from "./db";

describe("sincronización local-first", () => {
  const older = new Date("2026-07-29T10:00:00Z");
  const newer = new Date("2026-07-29T11:00:00Z");

  it("isolates local storage for each authenticated account", () => {
    expect(localDatabaseName("account-a")).toBe("productivity-local-account-a");
    expect(localDatabaseName("account-b")).toBe("productivity-local-account-b");
    expect(localDatabaseName()).toBe("productivity-signed-out");
  });

  it("usa IDs globales y conserva dos movimientos del mismo importe", () => {
    const first = pendingRecord("financialTransaction", "owner", { id: "a", amount: 10 }, older);
    const second = pendingRecord("financialTransaction", "owner", { id: "b", amount: 10 }, older);
    expect(first.id).not.toBe(second.id);
  });

  it("resuelve por última edición válida", () => {
    const local = pendingRecord("goal", "owner", { id: "goal", title: "A" }, older);
    const remote = pendingRecord("goal", "owner", { id: "goal", title: "B" }, newer);
    expect(resolveLastWriteWins(local, remote).payload).toMatchObject({ title: "B" });
  });

  it("un tombstone posterior impide recrear un elemento eliminado", () => {
    const local = pendingRecord("habit", "owner", { id: "habit", title: "A" }, older);
    expect(resolveLastWriteWins(local, tombstone(local, newer)).deletedAt).toBeTruthy();
  });

  it("genera una clave de migración idempotente", () => {
    expect(migrationKey("owner", 6)).toBe("owner:dexie-v6");
  });

  it("convierte IDs locales históricos en UUID remotos deterministas", () => {
    const first = remoteRecordId("profiles", "local-user");
    expect(first).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-a[0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(remoteRecordId("profiles", "local-user")).toBe(first);
    expect(remoteRecordId("areas", "local-user")).not.toBe(first);
  });
});
