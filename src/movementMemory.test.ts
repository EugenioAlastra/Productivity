import { describe, expect, it } from "vitest";
import type { FinancialTransaction } from "./domain";
import { frequentDescriptions } from "./movementMemory";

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

describe("descripciones que más se eligen ahora", () => {
  it("una descripción que se deja de usar cede su lugar a la nueva", () => {
    const old = Array.from({ length: 8 }, (_, i) =>
      tx("Comida", `2026-03-${String(i + 1).padStart(2, "0")}`),
    );
    const recent = Array.from({ length: 4 }, (_, i) =>
      tx("Nafta", `2026-08-${String(i + 1).padStart(2, "0")}`),
    );
    const result = frequentDescriptions([...old, ...recent], "expense", 6, "2026-08-10");
    expect(result.map((item) => item.description)).toEqual(["Nafta", "Comida"]);
  });

  it("con el mismo período gana la que se elige más veces", () => {
    const result = frequentDescriptions(
      [
        tx("Juntada", "2026-08-05"),
        tx("Comida", "2026-08-05"),
        tx("Comida", "2026-08-06"),
      ],
      "expense",
      6,
      "2026-08-06",
    );
    expect(result[0].description).toBe("Comida");
  });

  it("muestra seis por defecto y separa ingresos de gastos", () => {
    const items = ["a", "b", "c", "d", "e", "f", "g"].map((d) => tx(d, "2026-08-01"));
    expect(frequentDescriptions(items, "expense")).toHaveLength(6);
    expect(frequentDescriptions(items, "income")).toHaveLength(0);
  });
});
