import { describe, expect, it } from "vitest";
import type { FinancialTransaction } from "./domain";
import { frequentDescriptions, readMovementMemory } from "./movementMemory";

const tx = (
  description: string,
  date: string,
  extra: Partial<FinancialTransaction> = {},
) =>
  ({
    id: `${description}-${date}`,
    type: "expense",
    amountMinor: 100,
    currency: "ARS",
    date,
    description,
    createdAt: `${date}T10:00:00Z`,
    ...extra,
  }) as FinancialTransaction;

describe("descripciones frecuentes", () => {
  it("ordena por uso y agrupa sin distinguir mayúsculas", () => {
    const result = frequentDescriptions(
      [
        tx("Café", "2026-08-01"),
        tx("café", "2026-08-02"),
        tx("Super", "2026-08-03"),
        tx("Sueldo", "2026-08-01", { type: "income" }),
      ],
      "expense",
    );
    expect(result.map((item) => [item.description, item.count])).toEqual([
      ["café", 2],
      ["Super", 1],
    ]);
  });

  it("recuerda la clasificación y el tipo de dinero del uso más reciente", () => {
    const [coffee] = frequentDescriptions(
      [
        tx("Café", "2026-08-01", { classification: "variable", moneyKind: "cash" }),
        tx("Café", "2026-08-05", { classification: "smallExpense", moneyKind: "digital" }),
      ],
      "expense",
    );
    expect(coffee).toMatchObject({ classification: "smallExpense", moneyKind: "digital" });
  });

  it("ignora descripciones vacías y respeta el límite", () => {
    const items = ["a", "b", "c", "", "  "].map((d, i) => tx(d, `2026-08-0${i + 1}`));
    expect(frequentDescriptions(items, "expense", 2)).toHaveLength(2);
  });
});

describe("memoria del último movimiento", () => {
  it("retoma sólo el tipo de dinero, nunca la clasificación", () => {
    const store = new Map<string, string>();
    const previous = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
      },
    });
    try {
      store.set(
        "productivity:last-movement",
        JSON.stringify({ expense: { moneyKind: "cash", classification: "fixed" } }),
      );
      expect(readMovementMemory("expense")).toEqual({ moneyKind: "cash" });
      expect(readMovementMemory("income")).toEqual({});
    } finally {
      Object.defineProperty(globalThis, "localStorage", { configurable: true, value: previous });
    }
  });
});
