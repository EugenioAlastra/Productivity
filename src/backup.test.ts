import { describe, expect, it } from "vitest";
import { BackupError, buildBackup, parseBackup, planImport } from "./backup";

describe("respaldo", () => {
  it("lee el formato actual con todas las tablas", () => {
    const file = buildBackup(
      { habits: [{ id: "h", name: "Leer" }], restPeriods: [{ id: "r" }] },
      "2026-08-01T00:00:00Z",
    );
    const parsed = parseBackup(JSON.stringify(file));
    expect(parsed.exportedAt).toBe("2026-08-01T00:00:00Z");
    expect(parsed.data.habits).toEqual([{ id: "h", name: "Leer" }]);
    expect(parsed.data.restPeriods).toHaveLength(1);
  });

  it("acepta el formato anterior y descarta filas inválidas y claves desconocidas", () => {
    const parsed = parseBackup(
      JSON.stringify({
        goals: [{ id: "g" }, { name: "sin id" }, null],
        finances: [{ id: "f" }],
        progressSnapshots: [{ id: "s" }],
        profiles: [{ id: "p" }],
        whatever: [{ id: "x" }],
      }),
    );
    expect(Object.keys(parsed.data).sort()).toEqual([
      "areaProgressSnapshots",
      "financialTransactions",
      "projects",
    ]);
    expect(parsed.skipped).toBe(2);
  });

  it("rechaza archivos que no son respaldos", () => {
    expect(() => parseBackup("no json")).toThrow(BackupError);
    expect(() => parseBackup("[1,2]")).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ areas: [] }))).toThrow(BackupError);
  });

  it("propone cuántos registros son nuevos y cuántos se reemplazan", () => {
    expect(
      planImport(
        { areas: [{ id: "a" }, { id: "b" }], habits: [{ id: "h" }] },
        { areas: new Set(["a"]) },
      ),
    ).toEqual([
      { table: "areas", added: 1, updated: 1 },
      { table: "habits", added: 1, updated: 0 },
    ]);
  });
});
